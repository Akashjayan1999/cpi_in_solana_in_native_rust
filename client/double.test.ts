import  { test,expect } from "bun:test";
import path from "path";
import { LiteSVM } from "litesvm";
import {
  PublicKey,
  Transaction,
  SystemProgram,
  Keypair,
  LAMPORTS_PER_SOL,
  TransactionInstruction,
} from "@solana/web3.js";
 
test("one transfer", () => {
  const svm = new LiteSVM();
  const contractPubKey = PublicKey.unique();

  //loading our contract into the SVM
  svm.addProgramFromFile(contractPubKey, "./double.so");


  const payer = new Keypair();
  svm.airdrop(payer.publicKey, BigInt(LAMPORTS_PER_SOL));
  const dataAccount = new Keypair();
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


  function doubleIt(){
    const blockhash = svm.latestBlockhash();
    const ix2  = new TransactionInstruction({
    keys: [
      { pubkey: dataAccount.publicKey, isSigner: true, isWritable: true },
    ],
    programId: contractPubKey,
    data: Buffer.from(""), 
  });

  const tx2 = new Transaction();
  tx2.recentBlockhash = blockhash;
  tx2.add(ix2);
  tx2.sign(payer,dataAccount);
  tx2.feePayer = payer.publicKey;
  svm.sendTransaction(tx2);
  svm.expireBlockhash();
  }

  doubleIt();
  doubleIt();
  doubleIt();
  doubleIt();
  
  const  newDataAcc = svm.getAccount(dataAccount.publicKey);
  console.log("Data account balance after calling double:", newDataAcc?.lamports);
  console.log("Data account data after calling double:", newDataAcc?.data);

//   expect(newDataAcc?.lamports).toBe(svm.minimumBalanceForRentExemption(BigInt(4)));
  expect(newDataAcc?.data[0]).toEqual(8);
  expect(newDataAcc?.data[1]).toEqual(0);
  expect(newDataAcc?.data[2]).toEqual(0);
  expect(newDataAcc?.data[3]).toEqual(0);

});