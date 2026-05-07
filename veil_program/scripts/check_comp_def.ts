import * as anchor from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { getArciumProgram, getCompDefAccOffset, getCompDefAccAddress, getArciumEnv } from "@arcium-hq/client";
import * as fs from "fs";
import * as os from "os";

async function main() {
  const kpFile = fs.readFileSync(`${os.homedir()}/.config/solana/id.json`);
  const keypair = anchor.web3.Keypair.fromSecretKey(new Uint8Array(JSON.parse(kpFile.toString())));
  const connection = new anchor.web3.Connection("https://api.devnet.solana.com", "confirmed");
  const wallet = new anchor.Wallet(keypair);
  const provider = new anchor.AnchorProvider(connection, wallet, {});
  const arciumProgram = getArciumProgram(provider);
  const programId = new PublicKey("4BSaGxojhshWU6bPVKSmPQCNvBQDFuHry8yARXxCtHXi");

  const circuits = ["cast_vote_v2", "reveal_results", "init_tally_v2"];
  for (const name of circuits) {
    const offsetBytes = getCompDefAccOffset(name);
    const offsetU32 = Buffer.from(offsetBytes).readUInt32LE();
    const compDefAddr = getCompDefAccAddress(programId, offsetU32);
    console.log(`\n=== ${name} ===`);
    console.log(`comp_def_addr: ${compDefAddr.toBase58()}`);
    try {
      const acc = await arciumProgram.account.computationDefinitionAccount.fetch(compDefAddr);
      console.log(`circuitSource:`, JSON.stringify(acc.circuitSource));
      console.log(`parameters:`, JSON.stringify((acc.definition as any).signature.parameters));
    } catch(e: any) {
      if (e.message?.includes("Account does not exist")) {
        console.log(`NOT INITIALIZED`);
      } else {
        console.log(`ERROR: ${e.message}`);
      }
    }
  }
}
main().catch(console.error);
