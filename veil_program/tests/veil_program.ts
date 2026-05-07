import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { VeilProgram } from "../target/types/veil_program";
import { randomBytes } from "crypto";
import {
  awaitComputationFinalization,
  getArciumEnv,
  getCompDefAccOffset,
  getArciumProgram,
  uploadCircuit,
  RescueCipher,
  deserializeLE,
  getMXEPublicKey,
  getMXEAccAddress,
  getMempoolAccAddress,
  getCompDefAccAddress,
  getExecutingPoolAccAddress,
  getComputationAccAddress,
  getClusterAccAddress,
  getLookupTableAddress,
  x25519,
} from "@arcium-hq/client";
import * as fs from "fs";
import * as os from "os";
import { expect } from "chai";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function readKpJson(path: string): anchor.web3.Keypair {
  const file = fs.readFileSync(path);
  return anchor.web3.Keypair.fromSecretKey(
    new Uint8Array(JSON.parse(file.toString())),
  );
}

async function getMXEPublicKeyWithRetry(
  provider: anchor.AnchorProvider,
  programId: PublicKey,
  maxRetries = 20,
  retryDelayMs = 500,
): Promise<Uint8Array> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const key = await getMXEPublicKey(provider, programId);
      if (key) return key;
    } catch (_) {
      // will retry
    }
    if (attempt < maxRetries)
      await new Promise((r) => setTimeout(r, retryDelayMs));
  }
  throw new Error("Failed to fetch MXE public key after retries");
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("VeilProgram", () => {
  anchor.setProvider(anchor.AnchorProvider.env());
  const program = anchor.workspace.VeilProgram as Program<VeilProgram>;
  const provider = anchor.getProvider() as anchor.AnchorProvider;
  const arciumProgram = getArciumProgram(provider);
  const arciumEnv = getArciumEnv();

  const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);

  // Derived addresses used across tests
  const mxeAccount = getMXEAccAddress(program.programId);
  const clusterAccount = getClusterAccAddress(arciumEnv.arciumClusterOffset);
  const mempoolAccount = getMempoolAccAddress(arciumEnv.arciumClusterOffset);
  const executingPool = getExecutingPoolAccAddress(
    arciumEnv.arciumClusterOffset,
  );

  const castVoteOffset = Buffer.from(
    getCompDefAccOffset("cast_vote_v2"),
  ).readUInt32LE();
  const revealResultsOffset = Buffer.from(
    getCompDefAccOffset("reveal_results"),
  ).readUInt32LE();
  const initTallyOffset = Buffer.from(
    getCompDefAccOffset("init_tally_v3"),
  ).readUInt32LE();
  const castVoteCompDefAccount = getCompDefAccAddress(
    program.programId,
    castVoteOffset,
  );
  const revealResultsCompDefAccount = getCompDefAccAddress(
    program.programId,
    revealResultsOffset,
  );
  const initTallyCompDefAccount = getCompDefAccAddress(
    program.programId,
    initTallyOffset,
  );

  const RUN_ID = randomBytes(4).toString("hex");
  const PROPOSAL_TITLE = `VEIL vote ${RUN_ID}`;
  let proposalPDA: PublicKey;
  let mxePublicKey: Uint8Array;

  // -------------------------------------------------------------------------
  // Setup: init comp defs + upload circuits, derive shared state
  // -------------------------------------------------------------------------

  before(async function () {
    this.timeout(600_000);

    [proposalPDA] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("proposal"),
        owner.publicKey.toBuffer(),
        Buffer.from(PROPOSAL_TITLE, "utf-8"),
      ],
      program.programId,
    );

    mxePublicKey = await getMXEPublicKeyWithRetry(provider, program.programId);
    console.log("MXE x25519 pubkey:", Buffer.from(mxePublicKey).toString("hex"));

    // Fetch MXE account for LUT address (needed by init_comp_def instructions)
    const mxeAcc = await arciumProgram.account.mxeAccount.fetch(mxeAccount);
    const lutAddress = getLookupTableAddress(
      program.programId,
      mxeAcc.lutOffsetSlot,
    );

    const castVoteAccInfo = await provider.connection.getAccountInfo(castVoteCompDefAccount);
    if (!castVoteAccInfo) {
      console.log("Initializing cast_vote computation definition...");
      await program.methods
        .initCastVoteCompDef()
        .accounts({
          payer: owner.publicKey,
          mxeAccount,
          compDefAccount: castVoteCompDefAccount,
          addressLookupTable: lutAddress,
        })
        .signers([owner])
        .rpc({ commitment: "confirmed" });
    } else {
      console.log("cast_vote comp def already initialized, skipping.");
    }

    console.log("Uploading cast_vote_v2 circuit...");
    await uploadCircuit(
      provider,
      "cast_vote_v2",
      program.programId,
      fs.readFileSync("build/cast_vote.arcis"),
      true,
      500,
      { commitment: "confirmed" },
    );

    const revealResultsAccInfo = await provider.connection.getAccountInfo(revealResultsCompDefAccount);
    if (!revealResultsAccInfo) {
      console.log("Initializing reveal_results computation definition...");
      await program.methods
        .initRevealResultsCompDef()
        .accounts({
          payer: owner.publicKey,
          mxeAccount,
          compDefAccount: revealResultsCompDefAccount,
          addressLookupTable: lutAddress,
        })
        .signers([owner])
        .rpc({ commitment: "confirmed" });
    } else {
      console.log("reveal_results comp def already initialized, skipping.");
    }

    console.log("Uploading reveal_results circuit...");
    await uploadCircuit(
      provider,
      "reveal_results",
      program.programId,
      fs.readFileSync("build/reveal_results.arcis"),
      true,
      500,
      { commitment: "confirmed" },
    );

    const initTallyAccInfo = await provider.connection.getAccountInfo(initTallyCompDefAccount);
    if (!initTallyAccInfo) {
      console.log("Initializing init_tally_v3 computation definition...");
      await program.methods
        .initInitTallyV2CompDef()
        .accounts({
          payer: owner.publicKey,
          mxeAccount,
          compDefAccount: initTallyCompDefAccount,
          addressLookupTable: lutAddress,
        })
        .signers([owner])
        .rpc({ commitment: "confirmed" });
    } else {
      console.log("init_tally_v3 comp def already initialized, skipping.");
    }

    console.log("Uploading init_tally_v3 circuit...");
    await uploadCircuit(
      provider,
      "init_tally_v3",
      program.programId,
      fs.readFileSync("build/init_tally_v3.arcis"),
      true,
      500,
      { commitment: "confirmed" },
    );
  });

  // -------------------------------------------------------------------------
  // Test 1: create proposal
  // -------------------------------------------------------------------------

  it("creates a proposal with correct initial state", async function () {
    this.timeout(60_000);

    const sig = await program.methods
      .createProposal(PROPOSAL_TITLE)
      .accounts({
        author: owner.publicKey,
      })
      .signers([owner])
      .rpc({ commitment: "confirmed" });

    console.log("createProposal sig:", sig);

    const initOffset = new anchor.BN(randomBytes(8), "hex");
    const initSig = await program.methods
      .initProposalTally(initOffset)
      .accountsPartial({
        payer: owner.publicKey,
        proposal: proposalPDA,
        computationAccount: getComputationAccAddress(
          arciumEnv.arciumClusterOffset,
          initOffset,
        ),
        clusterAccount,
        mxeAccount,
        mempoolAccount,
        executingPool,
        compDefAccount: initTallyCompDefAccount,
      })
      .signers([owner])
      .rpc({ skipPreflight: true, commitment: "confirmed" });

    console.log("initProposalTally sig:", initSig);

    await awaitComputationFinalization(
      provider,
      initOffset,
      program.programId,
      "confirmed",
    );

    const proposal = await program.account.proposal.fetch(proposalPDA);
    expect(proposal.title).to.equal(PROPOSAL_TITLE);
    expect(proposal.author.toBase58()).to.equal(owner.publicKey.toBase58());
    expect(proposal.isClosed).to.be.false;
    expect(proposal.yesVotes.toNumber()).to.equal(0);
    expect(proposal.noVotes.toNumber()).to.equal(0);
    expect(proposal.encryptedNonce.toString()).to.not.equal("0", "tally should be initialized");
  });

  // -------------------------------------------------------------------------
  // Test 2: cast encrypted votes
  // -------------------------------------------------------------------------

  it("accepts 2 yes votes and 1 no vote, updating encrypted tally each time", async function () {
    this.timeout(180_000);

    await castEncryptedVote(1 /* yes */);
    await castEncryptedVote(1 /* yes */);
    await castEncryptedVote(0 /* no  */);

    // After all callbacks the encrypted tally/nonce should be non-zero (MXE has re-encrypted)
    const proposal = await program.account.proposal.fetch(proposalPDA);
    expect(proposal.encryptedNonce.toString()).to.not.equal(
      "0",
      "nonce should be updated after vote computations",
    );
  });

  // -------------------------------------------------------------------------
  // Test 3: close and reveal
  // -------------------------------------------------------------------------

  it("closes the proposal and reveals the correct tally: 2 yes, 1 no", async function () {
    this.timeout(120_000);

    const computationOffset = new anchor.BN(randomBytes(8), "hex");

    const sig = await program.methods
      .closeAndReveal(computationOffset)
      .accountsPartial({
        payer: owner.publicKey,
        author: owner.publicKey,
        proposal: proposalPDA,
        computationAccount: getComputationAccAddress(
          arciumEnv.arciumClusterOffset,
          computationOffset,
        ),
        clusterAccount,
        mxeAccount,
        mempoolAccount,
        executingPool,
        compDefAccount: revealResultsCompDefAccount,
      })
      .signers([owner])
      .rpc({ skipPreflight: true, commitment: "confirmed" });

    console.log("closeAndReveal sig:", sig);

    const finalizeSig = await awaitComputationFinalization(
      provider,
      computationOffset,
      program.programId,
      "confirmed",
    );
    console.log("reveal computation finalized:", finalizeSig);

    const proposal = await program.account.proposal.fetch(proposalPDA);
    expect(proposal.isClosed).to.be.true;
    expect(proposal.yesVotes.toNumber()).to.equal(2);
    expect(proposal.noVotes.toNumber()).to.equal(1);
    console.log(
      `Results: ${proposal.yesVotes.toNumber()} yes / ${proposal.noVotes.toNumber()} no`,
    );
  });

  // -------------------------------------------------------------------------
  // Test 4: reject votes on a closed proposal
  // -------------------------------------------------------------------------

  it("rejects a vote on an already-closed proposal", async () => {
    const computationOffset = new anchor.BN(randomBytes(8), "hex");
    const privateKey = x25519.utils.randomSecretKey();
    const publicKey = x25519.getPublicKey(privateKey);
    const sharedSecret = x25519.getSharedSecret(privateKey, mxePublicKey);
    const cipher = new RescueCipher(sharedSecret);
    const nonce = randomBytes(16);
    const ciphertext = cipher.encrypt([BigInt(1)], nonce);

    try {
      await program.methods
        .castVote(
          computationOffset,
          Array.from(ciphertext[0]),
          Array.from(publicKey),
          new anchor.BN(deserializeLE(nonce).toString()),
        )
        .accountsPartial({
          payer: owner.publicKey,
          proposal: proposalPDA,
          computationAccount: getComputationAccAddress(
            arciumEnv.arciumClusterOffset,
            computationOffset,
          ),
          clusterAccount,
          mxeAccount,
          mempoolAccount,
          executingPool,
          compDefAccount: castVoteCompDefAccount,
        })
        .signers([owner])
        .rpc({ commitment: "confirmed" });

      expect.fail("Expected transaction to fail with ProposalClosed error");
    } catch (err: unknown) {
      expect((err as Error).message).to.include("ProposalClosed");
    }
  });

  // -------------------------------------------------------------------------
  // Test 5: only the author can close a proposal
  // -------------------------------------------------------------------------

  it("rejects close_and_reveal from a non-author", async () => {
    // Create a second proposal under owner, then try to close it as a stranger
    const TITLE2 = `Proposal2 ${RUN_ID}`;
    const [proposal2PDA] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("proposal"),
        owner.publicKey.toBuffer(),
        Buffer.from(TITLE2, "utf-8"),
      ],
      program.programId,
    );

    await program.methods
      .createProposal(TITLE2)
      .accounts({ author: owner.publicKey })
      .signers([owner])
      .rpc({ commitment: "confirmed" });

    const stranger = anchor.web3.Keypair.generate();
    // Fund the stranger via a transfer from owner (airdrop unreliable on devnet)
    const transferTx = new anchor.web3.Transaction().add(
      anchor.web3.SystemProgram.transfer({
        fromPubkey: owner.publicKey,
        toPubkey: stranger.publicKey,
        lamports: anchor.web3.LAMPORTS_PER_SOL,
      }),
    );
    await provider.sendAndConfirm(transferTx, [owner], { commitment: "confirmed" });
    await new Promise((r) => setTimeout(r, 500));

    const computationOffset = new anchor.BN(randomBytes(8), "hex");

    try {
      await program.methods
        .closeAndReveal(computationOffset)
        .accountsPartial({
          payer: stranger.publicKey,
          author: stranger.publicKey, // not the real author
          proposal: proposal2PDA,
          computationAccount: getComputationAccAddress(
            arciumEnv.arciumClusterOffset,
            computationOffset,
          ),
          clusterAccount,
          mxeAccount,
          mempoolAccount,
          executingPool,
          compDefAccount: revealResultsCompDefAccount,
        })
        .signers([stranger])
        .rpc({ commitment: "confirmed" });

      expect.fail("Expected transaction to fail with Unauthorized error");
    } catch (err: unknown) {
      expect((err as Error).message).to.include("Unauthorized");
    }
  });

  // -------------------------------------------------------------------------
  // Internal helper: encrypt and submit a single vote, then await callback
  // -------------------------------------------------------------------------

  async function castEncryptedVote(choice: 0 | 1): Promise<void> {
    const computationOffset = new anchor.BN(randomBytes(8), "hex");

    // ECDH: voter's ephemeral key pair + MXE public key → shared secret
    const privateKey = x25519.utils.randomSecretKey();
    const publicKey = x25519.getPublicKey(privateKey);
    const sharedSecret = x25519.getSharedSecret(privateKey, mxePublicKey);
    const cipher = new RescueCipher(sharedSecret);

    // Encrypt vote choice (u8) with a fresh 16-byte nonce
    const nonce = randomBytes(16);
    const ciphertext = cipher.encrypt([BigInt(choice)], nonce);

    const sig = await program.methods
      .castVote(
        computationOffset,
        Array.from(ciphertext[0]), // [u8; 32] encrypted choice
        Array.from(publicKey),     // [u8; 32] ephemeral X25519 pubkey
        new anchor.BN(deserializeLE(nonce).toString()), // u128 nonce
      )
      .accountsPartial({
        payer: owner.publicKey,
        proposal: proposalPDA,
        computationAccount: getComputationAccAddress(
          arciumEnv.arciumClusterOffset,
          computationOffset,
        ),
        clusterAccount,
        mxeAccount,
        mempoolAccount,
        executingPool,
        compDefAccount: castVoteCompDefAccount,
      })
      .signers([owner])
      .rpc({ skipPreflight: true, commitment: "confirmed" });

    console.log(`castVote(${choice}) sig: ${sig}`);

    const finalizeSig = await awaitComputationFinalization(
      provider,
      computationOffset,
      program.programId,
      "confirmed",
    );
    console.log(`vote computation finalized: ${finalizeSig}`);
  }
});
