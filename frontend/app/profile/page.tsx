"use client";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ProfilePage() {
  const { publicKey } = useWallet();
  const router = useRouter();

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [xConnected, setXConnected] = useState(false);
  const [githubConnected, setGithubConnected] = useState(false);

  const mono = { fontFamily: "'JetBrains Mono', monospace" };
  const sans = { fontFamily: "'Inter', sans-serif" };

  const isVerified = xConnected && githubConnected;

  const myProposals = [
    { title: "Should we add a treasury diversification strategy?", status: "Live", date: "Jan 28, 2026" },
    { title: "Vote on Q1 budget allocation across teams", status: "Closed", date: "Jan 15, 2026" },
  ];

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#0B0B0B", color: "#FFFFFF" }}>

      <nav style={{ position: "sticky", top: 0, zIndex: 50, backgroundColor: "rgba(11, 11, 11, 0.8)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(255, 255, 255, 0.06)" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px 32px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div onClick={() => router.push("/")} style={{ ...mono, fontSize: "16px", fontWeight: 500, letterSpacing: "0.3em", cursor: "pointer" }}>VEIL</div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button onClick={() => router.push("/proposals")} onMouseEnter={(e) => (e.currentTarget.style.color = "#FFFFFF")} onMouseLeave={(e) => (e.currentTarget.style.color = "#858585")} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#858585", background: "transparent", border: "none", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase", transition: "color 0.2s" }}>Proposals</button>
            <button onClick={() => router.push("/explore")} onMouseEnter={(e) => (e.currentTarget.style.color = "#FFFFFF")} onMouseLeave={(e) => (e.currentTarget.style.color = "#858585")} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#858585", background: "transparent", border: "none", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase", transition: "color 0.2s" }}>Explore</button>
            <button onClick={() => router.push("/profile")} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#FFFFFF", background: "transparent", border: "none", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase" }}>Profile</button>
            <div style={{ marginLeft: "16px" }}><WalletMultiButton /></div>
          </div>
        </div>
      </nav>

      {!publicKey && (
        <section style={{ maxWidth: "560px", margin: "0 auto", padding: "160px 32px", textAlign: "center" }}>
          <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase", marginBottom: "24px" }}>Wallet Required</div>
          <h1 style={{ ...sans, fontSize: "40px", fontWeight: 600, letterSpacing: "-0.03em", margin: "0 0 16px 0" }}>Connect to continue</h1>
          <p style={{ ...sans, fontSize: "15px", color: "#858585", lineHeight: "1.6", margin: "0 0 40px 0" }}>You need to connect your Solana wallet to set up your profile and verify your project.</p>
          <WalletMultiButton />
        </section>
      )}

      {publicKey && (
        <section style={{ maxWidth: "1200px", margin: "0 auto", padding: "80px 32px" }}>

          <div style={{ marginBottom: "60px" }}>
            <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase", marginBottom: "16px" }}>Account</div>
            <h1 style={{ ...sans, fontSize: "56px", fontWeight: 600, letterSpacing: "-0.03em", lineHeight: "1", margin: 0 }}>Profile</h1>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "60px", alignItems: "start" }}>

            <div>
              <div style={{ width: "120px", height: "120px", borderRadius: "10px", backgroundColor: "#141414", border: "1px solid rgba(255, 255, 255, 0.08)", display: "flex", alignItems: "center", justifyContent: "center", ...mono, fontSize: "40px", fontWeight: 500, marginBottom: "24px" }}>
                {(name && name.charAt(0).toUpperCase()) || "?"}
              </div>
              <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#4A4A4A", textTransform: "uppercase", marginBottom: "8px" }}>Wallet</div>
              <div style={{ ...mono, fontSize: "13px", color: "#FFFFFF", wordBreak: "break-all", lineHeight: "1.5" }}>
                {publicKey.toBase58().slice(0, 6)}...{publicKey.toBase58().slice(-6)}
              </div>

              {isVerified && (
                <div style={{ marginTop: "24px", display: "flex", alignItems: "center", gap: "8px", ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#CC6437", textTransform: "uppercase" }}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="7" cy="7" r="7" fill="#CC6437" />
                    <path d="M4 7L6 9L10 5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Verified Project
                </div>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "48px" }}>

              <div>
                <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase", marginBottom: "20px" }}>01 — Profile Details</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <div>
                    <label style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#858585", textTransform: "uppercase", display: "block", marginBottom: "8px" }}>Name</label>
                    <input type="text" placeholder="Project or display name" value={name} onChange={(e) => setName(e.target.value)} style={{ ...sans, width: "100%", backgroundColor: "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "10px", padding: "12px 16px", color: "#FFFFFF", fontSize: "14px", outline: "none" }} />
                  </div>
                  <div>
                    <label style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#858585", textTransform: "uppercase", display: "block", marginBottom: "8px" }}>Bio</label>
                    <textarea placeholder="Tell us about your project..." value={bio} onChange={(e) => setBio(e.target.value)} rows={3} style={{ ...sans, width: "100%", backgroundColor: "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "10px", padding: "12px 16px", color: "#FFFFFF", fontSize: "14px", outline: "none", resize: "vertical", fontFamily: "'Inter', sans-serif" }} />
                  </div>
                  <button onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#E5E5E5")} onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#FFFFFF")} style={{ ...mono, fontSize: "12px", letterSpacing: "0.1em", color: "#0B0B0B", backgroundColor: "#FFFFFF", border: "none", borderRadius: "999px", padding: "12px 24px", cursor: "pointer", textTransform: "uppercase", fontWeight: 500, alignSelf: "flex-start", transition: "background-color 0.2s" }}>Save Profile</button>
                </div>
              </div>

              <div>
                <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase", marginBottom: "12px" }}>02 — Verification</div>
                <p style={{ ...sans, fontSize: "13px", color: "#858585", lineHeight: "1.6", margin: "0 0 24px 0", maxWidth: "500px" }}>Connect your X and GitHub to verify your project. Only verified projects can create proposals.</p>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)")} onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)")} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", transition: "border-color 0.2s" }}>
                    <div>
                      <div style={{ ...sans, fontSize: "14px", fontWeight: 500, marginBottom: "2px" }}>X (Twitter)</div>
                      <div style={{ ...mono, fontSize: "11px", color: "#4A4A4A", letterSpacing: "0.05em" }}>{xConnected ? "Connected" : "Not connected"}</div>
                    </div>
                    <button onClick={() => setXConnected(!xConnected)} onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#FFFFFF"; e.currentTarget.style.color = "#0B0B0B"; }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = xConnected ? "#858585" : "#FFFFFF"; }} style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: xConnected ? "#858585" : "#FFFFFF", backgroundColor: "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase", transition: "all 0.2s" }}>{xConnected ? "Disconnect" : "Connect"}</button>
                  </div>

                  <div onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)")} onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)")} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", transition: "border-color 0.2s" }}>
                    <div>
                      <div style={{ ...sans, fontSize: "14px", fontWeight: 500, marginBottom: "2px" }}>GitHub</div>
                      <div style={{ ...mono, fontSize: "11px", color: "#4A4A4A", letterSpacing: "0.05em" }}>{githubConnected ? "Connected" : "Not connected"}</div>
                    </div>
                    <button onClick={() => setGithubConnected(!githubConnected)} onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#FFFFFF"; e.currentTarget.style.color = "#0B0B0B"; }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = githubConnected ? "#858585" : "#FFFFFF"; }} style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: githubConnected ? "#858585" : "#FFFFFF", backgroundColor: "transparent", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase", transition: "all 0.2s" }}>{githubConnected ? "Disconnect" : "Connect"}</button>
                  </div>
                </div>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                  <div style={{ ...mono, fontSize: "11px", letterSpacing: "0.2em", color: "#858585", textTransform: "uppercase" }}>03 — My Proposals</div>
                  {isVerified && (
                    <button onClick={() => router.push("/proposals")} onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#E5E5E5")} onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#FFFFFF")} style={{ ...mono, fontSize: "11px", letterSpacing: "0.1em", color: "#0B0B0B", backgroundColor: "#FFFFFF", border: "none", borderRadius: "999px", padding: "8px 16px", cursor: "pointer", textTransform: "uppercase", fontWeight: 500, transition: "background-color 0.2s" }}>Create Proposal</button>
                  )}
                </div>

                {!isVerified ? (
                  <div style={{ padding: "40px", border: "1px dashed rgba(255, 255, 255, 0.1)", borderRadius: "10px", textAlign: "center" }}>
                    <p style={{ ...sans, fontSize: "13px", color: "#858585", margin: 0, lineHeight: "1.6" }}>Verify your project to start creating proposals.</p>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {myProposals.map((p, i) => (
                      <div key={i} onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.15)")} onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)")} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", border: "1px solid rgba(255, 255, 255, 0.08)", borderRadius: "10px", transition: "border-color 0.2s" }}>
                        <div>
                          <div style={{ ...sans, fontSize: "14px", fontWeight: 500, marginBottom: "4px" }}>{p.title}</div>
                          <div style={{ ...mono, fontSize: "11px", color: "#4A4A4A", letterSpacing: "0.05em" }}>{p.date}</div>
                        </div>
                        <div style={{ ...mono, fontSize: "10px", letterSpacing: "0.1em", color: p.status === "Live" ? "#CC6437" : "#858585", border: "1px solid rgba(255, 255, 255, 0.15)", borderRadius: "999px", padding: "4px 10px", textTransform: "uppercase" }}>{p.status}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>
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