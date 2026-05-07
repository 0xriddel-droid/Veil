/**
 * Fully sequential circuit upload: create account, resize, upload all chunks
 * one at a time, then finalize. No parallel batches.
 *
 * Usage: CIRCUIT=init_tally_v3 ARCIUM_CLUSTER_OFFSET=456 npx ts-node scripts/upload-sequential.ts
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
  return anchor.web3.Keypair.fromSecretKey(new Uint8Array(JSON.parse(file.toString())));
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function sendWithRetry(
  provider: anchor.AnchorProvider,
  owner: anchor.web3.Keypair,
  buildTx: () => Promise<anchor.web3.Transaction>,
  label: string,
): Promise<string> {
  let delay = 500;
  while (true) {
    try {
      const tx = await buildTx();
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
      return sig;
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
        process.stdout.write(`\r  Retrying ${label} in ${delay}ms (${msg.slice(0, 50)})...`);
        await sleep(delay);
        delay = Math.min(delay * 2, 8000);
      } else {
        throw e;
      }
    }
    delay = 500;
  }
}

async function main() {
  anchor.setProvider(anchor.AnchorProvider.env());
  const provider = anchor.getProvider() as anchor.AnchorProvider;
  const arciumProgram = getArciumProgram(provider);
  const owner = readKpJson(`${os.homedir()}/.config/solana/id.json`);

  const circuitName = process.env.CIRCUIT ?? "init_tally_v3";
  const programId = new PublicKey("4BSaGxojhshWU6bPVKSmPQCNvBQDFuHry8yARXxCtHXi");
  const compOffsetBuf = Buffer.from(getCompDefAccOffset(circuitName));
  const compOffset = compOffsetBuf.readUInt32LE();
  const compDefAcc = getCompDefAccAddress(programId, compOffset);
  const rawCircuitPda = getRawCircuitAccAddress(compDefAcc, 0);

  const circuitData = fs.readFileSync(`build/${circuitName}.arcis`);
  const totalTxs = Math.ceil(circuitData.length / UPLOAD_CHUNK_BYTES);
  console.log(`Circuit: ${circuitName} (${circuitData.length} bytes, ${totalTxs} chunks)`);
  console.log(`Comp def: ${compDefAcc.toBase58()}`);

  // Step 1: init raw circuit account if needed
  const accInfo = await provider.connection.getAccountInfo(rawCircuitPda);
  if (!accInfo) {
    console.log("Creating raw circuit account...");
    const sig = await sendWithRetry(
      provider, owner,
      () => arciumProgram.methods
        .initRawCircuitAcc(compOffset, programId, 0)
        .accounts({ signer: owner.publicKey })
        .transaction(),
      "initRawCircuitAcc",
    );
    console.log("Created:", sig);
  } else {
    console.log(`Raw circuit account exists (${accInfo.data.length} bytes)`);
  }

  // Step 2: resize if needed (embiggen until large enough)
  const HEADER = 9;
  const requiredSize = circuitData.length + HEADER;
  const MAX_REALLOC = 10240;
  const MAX_IX_PER_TX = 5;

  let currentSize = (await provider.connection.getAccountInfo(rawCircuitPda))?.data.length ?? 0;
  console.log(`Current account size: ${currentSize}, required: ${requiredSize}`);

  let resizeTxIndex = 0;
  while (currentSize < requiredSize) {
    const growBy = Math.min(MAX_REALLOC * MAX_IX_PER_TX, requiredSize - currentSize);
    const ixCount = Math.ceil(growBy / MAX_REALLOC);
    const resizeSig = await sendWithRetry(
      provider, owner,
      async () => {
        const ix = await arciumProgram.methods
          .embiggenRawCircuitAcc(compOffset, programId, 0)
          .accounts({ signer: owner.publicKey })
          .instruction();
        const tx = new anchor.web3.Transaction();
        for (let i = 0; i < ixCount; i++) tx.add(ix);
        return tx;
      },
      `resize-${resizeTxIndex++}`,
    );
    currentSize += MAX_REALLOC * ixCount;
    process.stdout.write(`\r  Resized to ~${currentSize} bytes (sig: ${resizeSig.slice(0, 12)}...)`);
    await sleep(200);
  }
  if (resizeTxIndex > 0) console.log(`\nResizing done.`);

  // Step 3: upload all chunks sequentially
  console.log(`Uploading ${totalTxs} chunks sequentially...`);
  for (let i = 0; i < totalTxs; i++) {
    const circuitOffset = i * UPLOAD_CHUNK_BYTES;
    const chunk = new Uint8Array(UPLOAD_CHUNK_BYTES);
    const slice = circuitData.subarray(circuitOffset, circuitOffset + UPLOAD_CHUNK_BYTES);
    chunk.set(slice);

    await sendWithRetry(
      provider, owner,
      () => arciumProgram.methods
        .uploadCircuit(compOffset, programId, 0, Array.from(chunk), circuitOffset)
        .accounts({ signer: owner.publicKey })
        .transaction(),
      `upload-${i}`,
    );

    if (i % 10 === 0 || i === totalTxs - 1) {
      process.stdout.write(`\r  ${i + 1}/${totalTxs} chunks uploaded`);
    }
  }
  console.log(`\nAll chunks uploaded.`);

  // Step 4: finalize
  const compDefData = await arciumProgram.account.computationDefinitionAccount.fetch(compDefAcc);
  const isCompleted = (compDefData.circuitSource as any)?.onChain?.[0]?.isCompleted;
  if (isCompleted) {
    console.log("Already finalized, skipping.");
  } else {
    console.log("Finalizing...");
    const finSig = await sendWithRetry(
      provider, owner,
      () => arciumProgram.methods
        .finalizeComputationDefinition(compOffset, programId)
        .accounts({ signer: owner.publicKey })
        .transaction(),
      "finalize",
    );
    console.log("Finalized:", finSig);
  }
  console.log("Done.");
}

main().catch((e) => { console.error(e); process.exit(1); });
