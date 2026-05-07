use anchor_lang::prelude::*;
use crate::error::ErrorCode;

#[account]
pub struct Proposal {
    pub title: String,
    pub yes_votes: u64,
    pub no_votes: u64,
    pub is_closed: bool,
    pub author: Pubkey,
}

#[derive(Accounts)]
#[instruction(title: String)]
pub struct CreateProposal<'info> {
    #[account(
        init,
        payer = author,
        space = 8 + 4 + 200 + 8 + 8 + 1 + 32,
        seeds = [b"proposal", author.key().as_ref(), title.as_bytes()],
        bump
    )]
    pub proposal: Account<'info, Proposal>,
    #[account(mut)]
    pub author: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Vote<'info> {
    #[account(mut)]
    pub proposal: Account<'info, Proposal>,
    pub voter: Signer<'info>,
}

#[derive(Accounts)]
pub struct CloseProposal<'info> {
    #[account(mut)]
    pub proposal: Account<'info, Proposal>,
    pub author: Signer<'info>,
}

pub fn handler(ctx: Context<CreateProposal>, title: String) -> Result<()> {
    let proposal = &mut ctx.accounts.proposal;
    proposal.title = title;
    proposal.yes_votes = 0;
    proposal.no_votes = 0;
    proposal.is_closed = false;
    proposal.author = ctx.accounts.author.key();
    Ok(())
}

pub fn vote_handler(ctx: Context<Vote>, vote_yes: bool) -> Result<()> {
    let proposal = &mut ctx.accounts.proposal;
    require!(!proposal.is_closed, ErrorCode::CustomError);
    if vote_yes {
        proposal.yes_votes += 1;
    } else {
        proposal.no_votes += 1;
    }
    Ok(())
}

pub fn close_handler(ctx: Context<CloseProposal>) -> Result<()> {
    let proposal = &mut ctx.accounts.proposal;
    proposal.is_closed = true;
    Ok(())
}