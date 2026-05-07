import * as anchor from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import {
  getArciumProgram,
  getArciumEnv,
  getComputationAccAddress,
} from "@arcium-hq/client";
import * as fs from "fs";
import * as os from "os";

async function main() {
  const kpFile = fs.readFileSync(`${os.homedir()}/.config/solana/id.json`);
  const keypair = anchor.web3.Keypair.fromSecretKey(new Uint8Array(JSON.parse(kpFile.toString())));
  const connection = new anchor.web3.Connection("https://api.devnet.solana.com", "confirmed");
  const wallet = new anchor.Wallet(keypair);
  const provider = new anchor.AnchorProvider(connection, wallet, {});
  const arciumProgram = getArciumProgram(provider);
  const arciumEnv = getArciumEnv();
  
  // computation_offset from init_proposal_tally tx instruction data
  // bytes: [43, 244, 49, 231, 178, 242, 92, 52]
  const offsetBytes = Buffer.from([43, 244, 49, 231, 178, 242, 92, 52]);
  const computationOffset = new anchor.BN(offsetBytes, "le");
  
  console.log(`computation_offset: ${computationOffset.toString()}`);
  console.log(`cluster_offset: ${arciumEnv.arciumClusterOffset}`);
  
  const compAccAddr = getComputationAccAddress(arciumEnv.arciumClusterOffset, computationOffset);
  console.log(`computation_account: ${compAccAddr.toBase58()}`);
  
  try {
    const compAcc = await arciumProgram.account.computationAccount.fetchNullable(compAccAddr);
    if (compAcc === null) {
      console.log("Computation account NOT FOUND (may have been closed or never existed)");
    } else {
      console.log("Computation account status:", JSON.stringify(compAcc.status));
    }
  } catch(e) {
    console.log("Error fetching computation account:", e);
  }
}

main().catch(console.error);
