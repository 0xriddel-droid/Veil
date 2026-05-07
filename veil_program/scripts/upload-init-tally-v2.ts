import * as anchor from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { uploadCircuit } from "@arcium-hq/client";
import * as fs from "fs";
import * as os from "os";

async function main() {
  anchor.setProvider(anchor.AnchorProvider.env());
  const provider = anchor.getProvider() as anchor.AnchorProvider;
  const programId = new PublicKey("4BSaGxojhshWU6bPVKSmPQCNvBQDFuHry8yARXxCtHXi");
  
  console.log("Uploading init_tally_v2 circuit...");
  const sigs = await uploadCircuit(
    provider as anchor.AnchorProvider,
    "init_tally_v2",
    programId,
    fs.readFileSync("build/init_tally_v2.arcis"),
    true,
    500,
    { commitment: "confirmed" },
  );
  console.log(`Done. ${sigs.length} transactions sent.`);
  if (sigs.length > 0) console.log("Last sig:", sigs[sigs.length - 1]);
}
main().catch(e => { console.error(e); process.exit(1); });
