/**
 * Checks whether the on-chain circuit data matches the local .arcis file.
 * Usage: CIRCUIT=init_tally_v2 ARCIUM_CLUSTER_OFFSET=456 npx ts-node scripts/check_circuit_integrity.ts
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

async function main() {
  anchor.setProvider(anchor.AnchorProvider.env());
  const provider = anchor.getProvider() as anchor.AnchorProvider;
  const arciumProgram = getArciumProgram(provider);

  const circuitName = process.env.CIRCUIT ?? "init_tally_v2";
  const programId = new PublicKey("4BSaGxojhshWU6bPVKSmPQCNvBQDFuHry8yARXxCtHXi");
  const compOffsetBuf = Buffer.from(getCompDefAccOffset(circuitName));
  const compOffset = compOffsetBuf.readUInt32LE();
  const compDefAcc = getCompDefAccAddress(programId, compOffset);
  const rawCircuitPda = getRawCircuitAccAddress(compDefAcc, 0);
  console.log(`Circuit: ${circuitName}`);
  console.log(`Comp def: ${compDefAcc.toBase58()}`);
  console.log(`Raw circuit PDA: ${rawCircuitPda.toBase58()}`);

  const circuitData = fs.readFileSync(`build/${circuitName}.arcis`);
  const totalTxs = Math.ceil(circuitData.length / UPLOAD_CHUNK_BYTES);
  console.log(`Local file size: ${circuitData.length} bytes, ${totalTxs} chunks`);

  const accInfo = await provider.connection.getAccountInfo(rawCircuitPda);
  if (!accInfo) {
    console.log("Raw circuit account NOT FOUND on-chain.");
    return;
  }
  console.log(`On-chain account size: ${accInfo.data.length} bytes`);

  // Account data layout: 8-byte discriminator + 1 byte (?) + circuit bytes
  // Based on resume-upload.ts: circuit offset = account offset - 9
  const HEADER_SIZE = 9;
  const onChainCircuit = accInfo.data.subarray(HEADER_SIZE);

  let mismatchCount = 0;
  let zeroChunks: number[] = [];
  for (let i = 0; i < totalTxs; i++) {
    const start = i * UPLOAD_CHUNK_BYTES;
    const end = Math.min(start + UPLOAD_CHUNK_BYTES, circuitData.length);
    const local = circuitData.subarray(start, end);
    const onChain = onChainCircuit.subarray(start, end);
    const isAllZero = Array.from(onChain).every(b => b === 0);
    if (isAllZero) zeroChunks.push(i);
    for (let j = 0; j < local.length; j++) {
      if (local[j] !== onChain[j]) {
        mismatchCount++;
        break;
      }
    }
  }

  console.log(`\nChunks with all-zero data: ${zeroChunks.length}/${totalTxs}`);
  if (zeroChunks.length > 0) {
    console.log(`Zero chunk indices: ${zeroChunks.slice(0, 20).join(", ")}${zeroChunks.length > 20 ? "..." : ""}`);
  }
  console.log(`Chunks with mismatched data: ${mismatchCount}/${totalTxs}`);

  if (mismatchCount === 0 && zeroChunks.length === 0) {
    console.log("\n✓ Circuit data matches perfectly. Upload was not corrupted.");
  } else {
    console.log("\n✗ Circuit data is corrupted or incomplete.");
  }

  // Also print comp def status
  try {
    const compDefData = await arciumProgram.account.computationDefinitionAccount.fetch(compDefAcc);
    const circuitSource = compDefData.circuitSource as any;
    console.log(`\nComp def isCompleted: ${circuitSource?.onChain?.[0]?.isCompleted ?? "unknown"}`);
    console.log(`Comp def definition: ${JSON.stringify((compDefData as any).definition ?? {})}`);
  } catch (e) {
    console.log("Could not fetch comp def:", (e as Error).message);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
