use anchor_lang::prelude::*;

#[error_code]
pub enum EscrowError{
    #[msg("Insufficient token balance in offer maker's account")]
    InsufficientOfferMakerBalance,

    #[msg("Insufficient token balance in offer taker's account")]
    InsufficientOfferTakerBalance,

    #[msg("Demanded token must be different from offered token")]
    InvalidTokenMint,

    #[msg("Amount must be greater than zero")]
    InvalidAmount,

    #[msg("Failed to withdraw tokens from vault")]
    FailedVaultWithdrawal,

    #[msg("Failed to close vault account")]
    FailedVaultClosure,

    #[msg("Failed to refund tokens from vault")]
    FailedRefund,
}
