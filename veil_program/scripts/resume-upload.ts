/**
 * Resumes an incomplete circuit upload.
 * Usage: CIRCUIT=cast_vote ARCIUM_CLUSTER_OFFSET=456 npx ts-node scripts/resume-upload.ts
 *
 * The uploadCircuit helper in @arcium-hq/client skips upload when the raw
 * circuit account already has the correct SIZE, even if data is incomplete.
 * This script calls the arcium program's upload_circuit instruction directly,
 * starting from the first all-zero block.
 */

import * as anchor from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import {
  getArciumProgram,
  getCompDefAccAddress,
  getCompDefAccOffset,
  getRawCircuitAccAddress,
} from "@arcium-hq/client";
import * as fs from "fs";
import * as os from "os";

const UPLOAD_CHUNK_BYTES = 814;

function readKpJson(path: string): anchor.web3.Keypair {
  const file = fs.readFileSync(path);
  return anchor.web3.Keypair.fromSecretKey(
    new Uint8Array(JSON.parse(file.toString())),
  );
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  anchor.setProvider(anchor.AnchorProvider.env());
  const provider = anchor.getProvider() as anchor.AnchorProvider;
  const arciumProgram = getArciumProgram(provider);
  const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);

  const circuitName = process.env.CIRCUIT ?? "reveal_results";
  const programId = new PublicKey("4BSaGxojhshWU6bPVKSmPQCNvBQDFuHry8yARXxCtHXi");
  const compOffsetBuf = Buffer.from(getCompDefAccOffset(circuitName));
  const compOffset = compOffsetBuf.readUInt32LE();
  const compDefAcc = getCompDefAccAddress(programId, compOffset);
  const rawCircuitPda = getRawCircuitAccAddress(compDefAcc, 0);
  console.log(`Circuit: ${circuitName}`);

  const circuitData = fs.readFileSync(`build/${circuitName}.arcis`);
  const totalTxs = Math.ceil(circuitData.length / UPLOAD_CHUNK_BYTES);

  // Find resume offset from on-chain account data
  const accInfo = await provider.connection.getAccountInfo(rawCircuitPda);
  if (!accInfo) {
    throw new Error("Raw circuit account not found — run the test setup first");
  }

  let resumeOffset = 0;
  for (let i = accInfo.data.length - 1; i >= 9; i--) {
    if (accInfo.data[i] !== 0) {
      // last non-zero is at account offset i, circuit offset = i - 9 + 1
      resumeOffset = i - 9 + 1;
      break;
    }
  }
  // Align to chunk boundary
  const resumeTx = Math.floor(resumeOffset / UPLOAD_CHUNK_BYTES);
  console.log(`Circuit size: ${circuitData.length} bytes`);
  console.log(`Total upload txs: ${totalTxs}`);
  console.log(`Resuming from tx ${resumeTx} (circuit offset ${resumeTx * UPLOAD_CHUNK_BYTES})`);

  for (let i = resumeTx; i < totalTxs; i++) {
    const circuitOffset = i * UPLOAD_CHUNK_BYTES;
    const chunk = new Uint8Array(UPLOAD_CHUNK_BYTES);
    const slice = circuitData.subarray(circuitOffset, circuitOffset + UPLOAD_CHUNK_BYTES);
    chunk.set(slice);

    let sent = false;
    let delay = 500;
    while (!sent) {
      try {
        // Build the tx using Anchor, then send via raw connection to avoid
        // the @coral-xyz/anchor SendTransactionError constructor mismatch.
        const tx = await arciumProgram.methods
          .uploadCircuit(compOffset, programId, 0, Array.from(chunk), circuitOffset)
          .accounts({ signer: owner.publicKey })
          .transaction();

        const { blockhash, lastValidBlockHeight } =
          await provider.connection.getLatestBlockhash("confirmed");
        tx.recentBlockhash = blockhash;
        tx.feePayer = owner.publicKey;
        tx.sign(owner);

        const sig = await provider.connection.sendRawTransaction(tx.serialize(), {
          skipPreflight: true,
          maxRetries: 3,
        });
        await provider.connection.confirmTransaction(
          { signature: sig, blockhash, lastValidBlockHeight },
          "confirmed",
        );

        sent = true;
        if (i % 50 === 0) {
          console.log(`  tx ${i}/${totalTxs - 1} done`);
        }
      } catch (e: any) {
        const msg = (e?.message ?? "") + (e?.cause?.message ?? "");
        if (
          msg.includes("429") ||
          msg.includes("Too Many") ||
          msg.includes("Blockhash not found") ||
          msg.includes("timed out") ||
          msg.includes("timeout") ||
          msg.includes("fetch failed") ||
          msg.includes("ECONNRESET") ||
          msg.includes("ETIMEDOUT") ||
          msg.includes("socket hang up")
        ) {
          process.stdout.write(`\rRetrying tx ${i} in ${delay}ms (${msg.slice(0, 50)})...`);
          await sleep(delay);
          delay = Math.min(delay * 2, 8000);
        } else {
          throw e;
        }
      }
    }
    delay = 500;
  }

  console.log("\nUpload complete! Finalizing computation definition...");

  // Check if already finalized before calling finalize
  const compDefData = await arciumProgram.account.computationDefinitionAccount.fetch(compDefAcc);
  const circuitSource = compDefData.circuitSource as any;
  const isCompleted = circuitSource?.onChain?.[0]?.isCompleted;
  if (isCompleted) {
    console.log("Computation definition already finalized, skipping.");
  } else {
    let finalized = false;
    let delay = 500;
    while (!finalized) {
      try {
        const tx = await arciumProgram.methods
          .finalizeComputationDefinition(compOffset, programId)
          .accounts({ signer: owner.publicKey })
          .transaction();
        const { blockhash, lastValidBlockHeight } =
          await provider.connection.getLatestBlockhash("confirmed");
        tx.recentBlockhash = blockhash;
        tx.feePayer = owner.publicKey;
        tx.sign(owner);
        const sig = await provider.connection.sendRawTransaction(tx.serialize(), {
          skipPreflight: true,
          maxRetries: 3,
        });
        await provider.connection.confirmTransaction(
          { signature: sig, blockhash, lastValidBlockHeight },
          "confirmed",
        );
        console.log("Finalized! Signature:", sig);
        finalized = true;
      } catch (e: any) {
        const msg = (e?.message ?? "") + (e?.cause?.message ?? "");
        if (msg.includes("fetch failed") || msg.includes("timeout") || msg.includes("429")) {
          await sleep(delay);
          delay = Math.min(delay * 2, 8000);
        } else {
          throw e;
        }
      }
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
