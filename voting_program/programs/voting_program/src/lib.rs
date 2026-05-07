pub mod constants;
pub mod error;
pub mod instructions;

use anchor_lang::prelude::*;
use instructions::*;

declare_id!("59uzJk5pdPJt8oQpgYqj5FptH8CYQskRBBq2yr46XXQk");

#[program]
pub mod voting_program {
    use super::*;

    pub fn create_proposal(ctx: Context<CreateProposal>, title: String) -> Result<()> {
        handler(ctx, title)
    }

    pub fn vote(ctx: Context<Vote>, vote_yes: bool) -> Result<()> {
        vote_handler(ctx, vote_yes)
    }

    pub fn close_proposal(ctx: Context<CloseProposal>) -> Result<()> {
        close_handler(ctx)
    }
}