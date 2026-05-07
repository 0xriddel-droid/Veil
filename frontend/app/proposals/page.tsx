"use client";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useWallet, useConnection, useAnchorWallet } from "@solana/wallet-adapter-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import * as anchor from "@coral-xyz/anchor";
import { Program, AnchorProvider } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import idl from "../idl.json";
import {
  awaitComputationFinalization,
  getCompDefAccOffset,
  RescueCipher,
  deserializeLE,
  getMXEPublicKey,
  getMXEAccAddress,
  getMempoolAccAddress,
  getCompDefAccAddress,
  getExecutingPoolAccAddress,
  getComputationAccAddress,
  getClusterAccAddress,
  x25519,
} from "@arcium-hq/client";

const PROGRAM_ID = new PublicKey("4BSaGxojhshWU6bPVKSmPQCNvBQDFuHry8yARXxCtHXi");
const CLUSTER_OFFSET = 456;

const castVoteOffset = Buffer.from(getCompDefAccOffset("cast_vote_v2")).readUInt32LE();
const revealResultsOffset = Buffer.from(getCompDefAccOffset("reveal_results")).readUInt32LE();
const initTallyOffset = Buffer.from(getCompDefAccOffset("init_tally_v3")).readUInt32LE();

const castVoteCompDefAccount = getCompDefAccAddress(PROGRAM_ID, castVoteOffset);
const revealResultsCompDefAccount = getCompDefAccAddress(PROGRAM_ID, revealResultsOffset);
const initTallyCompDefAccount = getCompDefAccAddress(PROGRAM_ID, initTallyOffset);

const mxeAccount = getMXEAccAddress(PROGRAM_ID);
const clusterAccount = getClusterAccAddress(CLUSTER_OFFSET);
const mempoolAccount = getMempoolAccAddress(CLUSTER_OFFSET);
const executingPool = getExecutingPoolAccAddress(CLUSTER_OFFSET);

function randomBN(byteLen = 8): anchor.BN {
  const buf = new Uint8Array(byteLen);
  globalThis.crypto.getRandomValues(buf);
  return new anchor.BN(Buffer.from(buf).toString("hex"), "hex");
}

type Proposal = {
  title: string;
  yes: number;
  no: number;
  closed: boolean;
  publicKey: string;
  author: string;
};

export default function ProposalsPage() {
  const { publicKey } = useWallet();
  const { connection } = useConnection();
  const wallet = useAnchorWallet();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [mxePublicKey, setMxePublicKey] = useState<Uint8Array | null>(null);

  const mono = { fontFamily: "'JetBrains Mono', monospace" };
  const sans = { fontFamily: "'Inter', sans-serif" };

  function getProvider() {
    if (!wallet) return null;
    return new AnchorProvider(connection, wallet, { commitment: "confirmed" });
  }

  function getProgram() {
    const provider = getProvider();
    if (!provider) return null;
    return new Program(idl as any, provider);
  }

  async function loadProposals() {
    const program = getProgram();
    if (!program) return;
    try {
      const all = await (program.account as any).proposal.all();
      const formatted = all.map((p: any) => ({
        title: p.account.title,
        yes: Number(p.account.yesVotes),
        no: Number(p.account.noVotes),
        closed: p.account.isClosed,
        publicKey: p.publicKey.toBase58(),
        author: p.account.author ? p.account.author.toBase58() : "",
      }));
      setProposals(formatted);
    } catch (e) {
      console.error("Load error:", e);
    }
  }

  useEffect(() => {
    if (!wallet) return;
    loadProposals();
    const provider = new AnchorProvider(connection, wallet, { commitment: "confirmed" });
    getMXEPublicKey(provider, PROGRAM_ID).then(setMxePublicKey).catch(console.error);
  }, [wallet]);

  async function createProposal() {
    if (!publicKey || !wallet || title.trim() === "") return;
    const program = getProgram();
    const provider = getProvider();
    if (!program || !provider) return;
    setLoading(true);
    try {
      // TX 1: create the on-chain proposal account
      await program.methods
        .createProposal(title)
        .accounts({ author: publicKey })
        .rpc({ commitment: "confirmed" });

      // Derive PDA to pass to init_proposal_tally
      const [proposalPDA] = PublicKey.findProgramAddressSync(
        [Buffer.from("proposal"), publicKey.toBuffer(), Buffer.from(title)],
        PROGRAM_ID
      );

      // TX 2: initialize encrypted tally via Arcium MPC
      const initOffset = randomBN();
      await program.methods
        .initProposalTally(initOffset)
        .accountsPartial({
          payer: publicKey,
          proposal: proposalPDA,
          computationAccount: getComputationAccAddress(CLUSTER_OFFSET, initOffset),
          clusterAccount,
          mxeAccount,
          mempoolAccount,
          executingPool,
          compDefAccount: initTallyCompDefAccount,
        })
        .rpc({ skipPreflight: true, commitment: "confirmed" });

      await awaitComputationFinalization(provider, initOffset, PROGRAM_ID, "confirmed");

      setTitle("");
      setShowForm(false);
      await loadProposals();
    } catch (e) {
      console.error("Create error:", e);
      alert("Failed to create proposal. Check console.");
    }
    setLoading(false);
  }

  async function vote(proposalKey: string, voteYes: boolean) {
    const program = getProgram();
    const provider = getProvider();
    if (!program || !provider || !publicKey || !mxePublicKey) return;
    setLoading(true);
    try {
      const computationOffset = randomBN();

      // ECDH: voter ephemeral keypair + MXE x25519 pubkey → shared secret
      const privateKey = x25519.utils.randomSecretKey();
      const pubKey = x25519.getPublicKey(privateKey);
      const sharedSecret = x25519.getSharedSecret(privateKey, mxePublicKey);
      const cipher = new RescueCipher(sharedSecret);

      const nonce = new Uint8Array(16);
      globalThis.crypto.getRandomValues(nonce);
      const ciphertext = cipher.encrypt([BigInt(voteYes ? 1 : 0)], nonce);

      await program.methods
        .castVote(
          computationOffset,
          Array.from(ciphertext[0]),
          Array.from(pubKey),
          new anchor.BN(deserializeLE(nonce).toString()),
        )
        .accountsPartial({
          payer: publicKey,
          proposal: new PublicKey(proposalKey),
          computationAccount: getComputationAccAddress(CLUSTER_OFFSET, computationOffset),
          clusterAccount,
          mxeAccount,
          mempoolAccount,
          executingPool,
          compDefAccount: castVoteCompDefAccount,
        })
        .rpc({ skipPreflight: true, commitment: "confirmed" });

      await awaitComputationFinalization(provider, computationOffset, PROGRAM_ID, "confirmed");
      await loadProposals();
    } catch (e) {
      console.error("Vote error:", e);
      alert("Failed to vote. Check console.");
    }
    setLoading(false);
  }

  async function closeVoting(proposalKey: string) {
    const program = getProgram();
    const provider = getProvider();
    if (!program || !provider || !publicKey) return;
    setLoading(true);
    try {
      const computationOffset = randomBN();
      await program.methods
        .closeAndReveal(computationOffset)
        .accountsPartial({
          payer: publicKey,
          author: publicKey,
          proposal: new PublicKey(proposalKey),
          computationAccount: getComputationAccAddress(CLUSTER_OFFSET, computationOffset),
          clusterAccount,
          mxeAccount,
          mempoolAccount,
          executingPool,
          compDefAccount: revealResultsCompDefAccount,
        })
        .rpc({ skipPreflight: true, commitment: "confirmed" });

      await awaitComputationFinalization(provider, computationOffset, PROGRAM_ID, "confirmed");
      await loadProposals();
    } catch (e) {
      console.error("Close error:", e);
      alert("Failed to close. Check console.");
    }
    setLoading(false);
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#0B0B0B", color: "#FFFFFF" }}>

      <nav style={{ position: "sticky", top: 0, zIndex: 50, backgroundColor: "rgba(11, 11, 11, 0.8)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px 32px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div onClick={() => router.push("/")} style={{ ...mono, fontSize: "16px", fontWeight: 500, letterSpacing: "0.3em", cursor: "pointer" }}>VEIL</div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button onClick={() => router.push("/proposals")} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#FFFFFF", background: "transparent", border: "none", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase" }}>Proposals</button>
            <button onClick={() => router.push("/explore")} onMouseEnter={(e) => (e.currentTarget.style.color = "#FFFFFF")} onMouseLeave={(e) => (e.currentTarget.style.color = "#858585")} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#858585", background: "transparent", border: "none", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase", transition: "color 0.2s" }}>Explore</button>
            <button onClick={() => router.push("/profile")} onMouseEnter={(e) => (e.currentTarget.style.color = "#FFFFFF")} onMouseLeave={(e) => (e.currentTarget.style.color = "#858585")} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#858585", background: "transparent", border: "none", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase", transition: "color 0.2s" }}>Profile</button>
            <div style={{ marginLeft: "16px" }}><WalletMultiButton /></div>
          </div>
        </div>
      </nav>

      {!publicKey && (
        <section style={{ maxWidth: "560px", margin: "0 auto", padding: "160px 32px", textAlign: "center" }}>
          <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase", marginBottom: "24px" }}>Wallet Required</div>
          <h1 style={{ ...sans, fontSize: "40px", fontWeight: 600, letterSpacing: "-0.03em", margin: "0 0 16px 0" }}>Connect to vote</h1>
          <p style={{ ...sans, fontSize: "15px", color: "#858585", lineHeight: "1.6", margin: "0 0 40px 0" }}>You need to connect your Solana wallet to view and vote on proposals.</p>
          <WalletMultiButton />
        </section>
      )}

      {publicKey && (
        <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "80px 32px" }}>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "24px", marginBottom: "60px" }}>
            <div>
              <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase", marginBottom: "16px" }}>Active Decisions</div>
              <h1 style={{ ...sans, fontSize: "56px", fontWeight: 600, letterSpacing: "-0.03em", lineHeight: "1", margin: 0 }}>Proposals</h1>
              <p style={{ ...sans, fontSize: "15px", color: "#858585", marginTop: "16px", maxWidth: "480px", lineHeight: "1.5" }}>Vote privately. Results revealed when voting closes.</p>
            </div>
            <button onClick={() => setShowForm(!showForm)} onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#E5E5E5")} onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#FFFFFF")} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#0B0B0B", backgroundColor: "#FFFFFF", border: "none", borderRadius: "999px", padding: "12px 24px", cursor: "pointer", textTransform: "uppercase", fontWeight: 500, transition: "background-color 0.2s" }}>
              {showForm ? "Cancel" : "New Proposal"}
            </button>
          </div>

          {showForm && (
            <div style={{ marginBottom: "48px", padding: "32px", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", backgroundColor: "#0F0F0F" }}>
              <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase", marginBottom: "20px" }}>New Proposal</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <input type="text" placeholder="What is the proposal?" value={title} onChange={(e) => setTitle(e.target.value)} style={{ ...sans, width: "100%", backgroundColor: "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "10px", padding: "14px 18px", color: "#FFFFFF", fontSize: "15px", outline: "none" }} />
                <button onClick={createProposal} disabled={loading} onMouseEnter={(e) => { if (!loading) e.currentTarget.style.backgroundColor = "#E5E5E5"; }} onMouseLeave={(e) => { if (!loading) e.currentTarget.style.backgroundColor = "#FFFFFF"; }} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#0B0B0B", backgroundColor: "#FFFFFF", border: "none", borderRadius: "999px", padding: "12px 24px", cursor: "pointer", textTransform: "uppercase", fontWeight: 500, alignSelf: "flex-start", opacity: loading ? 0.5 : 1, transition: "background-color 0.2s" }}>
                  {loading ? "Computing..." : "Submit Proposal"}
                </button>
              </div>
            </div>
          )}
{/* Search and Filter Bar */}
<div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap", paddingBottom: "32px", marginBottom: "32px", borderBottom: "1px solid rgba(255, 255, 255, 0.06)" }}>
  <input
    type="text"
    placeholder="Search proposals..."
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    style={{ ...sans, flex: 1, minWidth: "240px", backgroundColor: "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "12px 20px", color: "#FFFFFF", fontSize: "14px", outline: "none" }}
  />
  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
    {["All", "Live", "Closed"].map((f) => (
      <button
        key={f}
        onClick={() => setStatusFilter(f)}
        onMouseEnter={(e) => { if (statusFilter !== f) { e.currentTarget.style.color = "#FFFFFF"; e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.3)"; } }}
        onMouseLeave={(e) => { if (statusFilter !== f) { e.currentTarget.style.color = "#858585"; e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)"; } }}
        style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: statusFilter === f ? "#0B0B0B" : "#858585", backgroundColor: statusFilter === f ? "#FFFFFF" : "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase", fontWeight: 500, transition: "all 0.2s" }}
      >
        {f}
      </button>
    ))}
  </div>
</div>
          {proposals.length === 0 ? (
            <div style={{ padding: "80px", border: "1px dashed rgba(255, 255, 255, 0.1)", borderRadius: "10px", textAlign: "center" }}>
              <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#4A4A4A", textTransform: "uppercase", marginBottom: "12px" }}>Empty</div>
              <p style={{ ...sans, fontSize: "15px", color: "#858585", margin: 0 }}>No proposals yet. Create the first one.</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {proposals
  .filter((p) => {
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "All" || (statusFilter === "Live" && !p.closed) || (statusFilter === "Closed" && p.closed);
    return matchesSearch && matchesStatus;
  })
  .map((p, i) => (
                <div key={i} onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)")} onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)")} style={{ padding: "32px", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", backgroundColor: "#0F0F0F", transition: "border-color 0.2s" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "24px", marginBottom: "24px" }}>
                    <div style={{ flex: 1 }}>
                    <div style={{ ...mono, fontSize: "10px", letterSpacing: "0.1em", color: "#4A4A4A", textTransform: "uppercase", marginBottom: "10px" }}>Proposal {String(i + 1).padStart(2, "0")}</div>
<h3 style={{ ...sans, fontSize: "22px", fontWeight: 500, letterSpacing: "-0.01em", margin: "0 0 10px 0", lineHeight: "1.3" }}>{p.title}</h3>
<div style={{ ...mono, fontSize: "11px", letterSpacing: "0.05em", color: "#858585" }}>
Created by {p.author ? `${p.author.slice(0, 4)}...${p.author.slice(-4)}` : "Unknown"}
</div>
                    </div>
                    <div style={{ ...mono, fontSize: "10px", letterSpacing: "0.1em", color: p.closed ? "#858585" : "#CC6437", border: "1px solid", borderColor: p.closed ? "rgba(255, 255, 255, 0.15)" : "#CC6437", borderRadius: "999px", padding: "5px 12px", textTransform: "uppercase", whiteSpace: "nowrap" }}>{p.closed ? "Closed" : "Live"}</div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "20px", borderTop: "1px solid rgba(255, 255, 255, 0.06)", flexWrap: "wrap", gap: "16px" }}>
                  {p.closed ? (
  <div style={{ width: "100%" }}>
    <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#858585", textTransform: "uppercase", marginBottom: "16px" }}>Final Results</div>

    {(() => {
      const total = p.yes + p.no;
      const yesPercent = total > 0 ? (p.yes / total) * 100 : 0;
      const noPercent = total > 0 ? (p.no / total) * 100 : 0;

      return (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* Yes row */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <div style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#FFFFFF", textTransform: "uppercase" }}>Yes</div>
              <div style={{ ...mono, fontSize: "12px", letterSpacing: "0.05em", color: "#858585" }}>{p.yes} votes · {yesPercent.toFixed(0)}%</div>
            </div>
            <div style={{ width: "100%", height: "6px", backgroundColor: "rgba(255, 255, 255, 0.05)", borderRadius: "999px", overflow: "hidden" }}>
              <div style={{ width: `${yesPercent}%`, height: "100%", backgroundColor: "#FFFFFF", borderRadius: "999px", transition: "width 0.5s" }} />
            </div>
          </div>

          {/* No row */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <div style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#FFFFFF", textTransform: "uppercase" }}>No</div>
              <div style={{ ...mono, fontSize: "12px", letterSpacing: "0.05em", color: "#858585" }}>{p.no} votes · {noPercent.toFixed(0)}%</div>
            </div>
            <div style={{ width: "100%", height: "6px", backgroundColor: "rgba(255, 255, 255, 0.05)", borderRadius: "999px", overflow: "hidden" }}>
              <div style={{ width: `${noPercent}%`, height: "100%", backgroundColor: "#858585", borderRadius: "999px", transition: "width 0.5s" }} />
            </div>
          </div>

          {/* Total */}
          <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#4A4A4A", textTransform: "uppercase", marginTop: "4px" }}>
            {total} total {total === 1 ? "vote" : "votes"}
          </div>
        </div>
      );
    })()}
  </div>
) : (
                      <>
                        <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#858585", textTransform: "uppercase" }}>Results hidden until close</div>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button onClick={() => vote(p.publicKey, true)} disabled={loading} onMouseEnter={(e) => { if (!loading) { e.currentTarget.style.backgroundColor = "#FFFFFF"; e.currentTarget.style.color = "#0B0B0B"; } }} onMouseLeave={(e) => { if (!loading) { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = "#FFFFFF"; } }} style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#FFFFFF", backgroundColor: "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "8px 18px", cursor: "pointer", textTransform: "uppercase", transition: "all 0.2s" }}>Vote Yes</button>
                          <button onClick={() => vote(p.publicKey, false)} disabled={loading} onMouseEnter={(e) => { if (!loading) { e.currentTarget.style.backgroundColor = "#FFFFFF"; e.currentTarget.style.color = "#0B0B0B"; } }} onMouseLeave={(e) => { if (!loading) { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = "#FFFFFF"; } }} style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#FFFFFF", backgroundColor: "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "8px 18px", cursor: "pointer", textTransform: "uppercase", transition: "all 0.2s" }}>Vote No</button>
                          <button onClick={() => closeVoting(p.publicKey)} disabled={loading} onMouseEnter={(e) => { if (!loading) e.currentTarget.style.color = "#FFFFFF"; }} onMouseLeave={(e) => { if (!loading) e.currentTarget.style.color = "#858585"; }} style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#858585", backgroundColor: "transparent", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "999px", padding: "8px 18px", cursor: "pointer", textTransform: "uppercase", transition: "color 0.2s" }}>Close</button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <footer style={{ borderTop: "1px solid rgba(255, 255, 255, 0.06)", marginTop: "80px" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "32px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
          <div style={{ ...mono, fontSize: "11px", color: "#4A4A4A", letterSpacing: "0.1em", textTransform: "uppercase" }}>© 2026 VEIL — Privacy on Solana</div>
          <div style={{ display: "flex", gap: "4px" }}>
            {["Twitter", "GitHub", "Docs", "Email"].map((s, i) => (
              <button key={i} onMouseEnter={(e) => { e.currentTarget.style.color = "#FFFFFF"; e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.3)"; }} onMouseLeave={(e) => { e.currentTarget.style.color = "#858585"; e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)"; }} style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#858585", background: "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "6px 14px", cursor: "pointer", textTransform: "uppercase", transition: "all 0.2s" }}>{s}</button>
            ))}
          </div>
        </div>
      </footer>

    </div>
  );
}
