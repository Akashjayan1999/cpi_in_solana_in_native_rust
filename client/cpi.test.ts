import {test,expect} from "bun:test";
import { LiteSVM } from "litesvm";
import {
  PublicKey,
  Transaction,
  SystemProgram,
  Keypair,
  LAMPORTS_PER_SOL,
  TransactionInstruction,
} from "@solana/web3.js";

 

test("CPI works as expected", () => {
 const svm = new LiteSVM();
  const doublePubKey = PublicKey.unique();
  const cpiPubKey = PublicKey.unique();

  //loading our contract into the SVM
  svm.addProgramFromFile(doublePubKey, "./double.so");
  svm.addProgramFromFile(cpiPubKey, "./cpi.so");

  const user = new Keypair();
  const dataAccount = new Keypair();
  svm.airdrop(user.publicKey, BigInt(LAMPORTS_PER_SOL));

  createDataAccountOnChain(svm,dataAccount, user, doublePubKey);

  const blockhash = svm.latestBlockhash();
  const ix2  = new TransactionInstruction({
    keys: [
      { pubkey: dataAccount.publicKey, isSigner: true, isWritable: true },
      { pubkey: doublePubKey, isSigner: false, isWritable: false },
    ],
    programId: cpiPubKey,
    data: Buffer.from(""), 
  });

  const tx2 = new Transaction();
  tx2.recentBlockhash = blockhash;
  tx2.add(ix2);
  tx2.sign(user,dataAccount);
  tx2.feePayer = user.publicKey;
  const res = svm.sendTransaction(tx2);
  console.log("Transaction result:", res.toString());
  svm.expireBlockhash();

  const dataAccountData  = svm.getAccount(dataAccount.publicKey);
  console.log("Data account data:", dataAccountData);
  expect(dataAccountData?.data[0]).toBe(1); 
  expect(dataAccountData?.data[1]).toBe(0); 
  expect(dataAccountData?.data[2]).toBe(0); 
  expect(dataAccountData?.data[3]).toBe(0); 

});

function createDataAccountOnChain(svm: LiteSVM, dataAccount: Keypair, payer: Keypair, contractPubKey: PublicKey){
      const blockhash = svm.latestBlockhash();
      const transferLamports = 1_000_000n;
      const ixs = [
        SystemProgram.createAccount({
        fromPubkey: payer.publicKey,
        newAccountPubkey: dataAccount.publicKey,
        lamports: Number(svm.minimumBalanceForRentExemption(BigInt(4))),  
        space: 4,
        programId: contractPubKey,
        }),
      ];
      const tx = new Transaction();
      tx.recentBlockhash = blockhash;
      tx.add(...ixs);
      tx.sign(payer,dataAccount);
      tx.feePayer = payer.publicKey;
      svm.sendTransaction(tx);
      const balanceAfter = svm.getBalance(dataAccount.publicKey);
      console.log("Balance after transfer:", balanceAfter);
      expect(balanceAfter).toBe(svm.minimumBalanceForRentExemption(BigInt(4)));
    
    
}