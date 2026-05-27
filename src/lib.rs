use borsh::{BorshDeserialize, BorshSerialize};
use solana_program::{
    entrypoint, 
    account_info::{
        next_account_info,
        AccountInfo
    }, 
    entrypoint::ProgramResult, 
    pubkey::Pubkey
};


entrypoint!(process_instruction);

pub fn process_instruction(
    _program_id: &Pubkey,
    accounts: &[AccountInfo],
    _instruction_data: &[u8],
) -> ProgramResult {
    let mut iter =  accounts.iter();
    let data_account = next_account_info(&mut iter)?;
    if (data_account.is_signer != true){
        return Err(solana_program::program_error::ProgramError::MissingRequiredSignature);
    }

    let mut counter = OnChainData::try_from_slice(&data_account.data.borrow())?;

    if counter.count == 0{
        counter.count =1;
    }else{
        counter.count = counter.count * 2;
    }

    counter.serialize(&mut *data_account.data.borrow_mut())?;

    Ok(())
}

#[derive(BorshSerialize, BorshDeserialize)]
struct OnChainData{
    pub count : u32, //4 bytes
}