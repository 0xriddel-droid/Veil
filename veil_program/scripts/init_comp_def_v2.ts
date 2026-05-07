import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { VeilProgram } from "../target/types/veil_program";
import { getArciumProgram, getCompDefAccOffset, getCompDefAccAddress, getMXEAccAddress, getLookupTableAddress } from "@arcium-hq/client";
import * as fs from "fs";
import * as os from "os";

async function main() {
  const kpFile = fs.readFileSync(`${os.homedir()}/.config/solana/id.json`);
  const owner = anchor.web3.Keypair.fromSecretKey(new Uint8Array(JSON.parse(kpFile.toString())));
  const connection = new anchor.web3.Connection("https://api.devnet.solana.com", "confirmed");
  const wallet = new anchor.Wallet(owner);
  const provider = new anchor.AnchorProvider(connection, wallet, {});
  anchor.setProvider(provider);

  const program = anchor.workspace.VeilProgram as Program<VeilProgram>;
  const arciumProgram = getArciumProgram(provider);
  const programId = new PublicKey("4BSaGxojhshWU6bPVKSmPQCNvBQDFuHry8yARXxCtHXi");

  const mxeAccount = getMXEAccAddress(programId);
  const offsetBytes = getCompDefAccOffset("init_tally_v3");
  const offsetU32 = Buffer.from(offsetBytes).readUInt32LE();
  const compDefAccount = getCompDefAccAddress(programId, offsetU32);

  const mxeAcc = await arciumProgram.account.mxeAccount.fetch(mxeAccount);
  const lutAddress = getLookupTableAddress(programId, mxeAcc.lutOffsetSlot);

  console.log(`Initializing init_tally_v3 comp def at ${compDefAccount.toBase58()}...`);
  const sig = await program.methods
    .initInitTallyV3CompDef()
    .accounts({
      payer: owner.publicKey,
      mxeAccount,
      compDefAccount,
      addressLookupTable: lutAddress,
    })
    .signers([owner])
    .rpc({ commitment: "confirmed" });
  console.log("sig:", sig);
}
main().catch(console.error);
