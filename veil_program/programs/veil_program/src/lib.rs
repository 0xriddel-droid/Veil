use anchor_lang::prelude::*;
use arcium_anchor::prelude::*;
use arcium_client::idl::arcium::types::CallbackAccount;

const COMP_DEF_OFFSET_CAST_VOTE: u32 = comp_def_offset("cast_vote_v2");
const COMP_DEF_OFFSET_REVEAL_RESULTS: u32 = comp_def_offset("reveal_results");
const COMP_DEF_OFFSET_INIT_TALLY: u32 = comp_def_offset("init_tally_v3");

declare_id!("4BSaGxojhshWU6bPVKSmPQCNvBQDFuHry8yARXxCtHXi");

#[arcium_program]
pub mod veil_program {
    use super::*;

    // ============ INITIALIZATION ============

    pub fn init_cast_vote_comp_def(ctx: Context<InitCastVoteCompDef>) -> Result<()> {
        init_comp_def(ctx.accounts, None, None)?;
        Ok(())
    }

    pub fn init_reveal_results_comp_def(ctx: Context<InitRevealResultsCompDef>) -> Result<()> {
        init_comp_def(ctx.accounts, None, None)?;
        Ok(())
    }

    pub fn init_init_tally_v3_comp_def(ctx: Context<InitInitTallyV3CompDef>) -> Result<()> {
        init_comp_def(ctx.accounts, None, None)?;
        Ok(())
    }

    // ============ INIT TALLY ============

    pub fn init_proposal_tally(
        ctx: Context<InitProposalTally>,
        computation_offset: u64,
    ) -> Result<()> {
        ctx.accounts.sign_pda_account.bump = ctx.bumps.sign_pda_account;

        let args = ArgBuilder::new().plaintext_u128(0).build();

        queue_computation(
            ctx.accounts,
            computation_offset,
            args,
            vec![InitTallyV3Callback::callback_ix(
                computation_offset,
                &ctx.accounts.mxe_account,
                &[CallbackAccount {
                    pubkey: ctx.accounts.proposal.key(),
                    is_writable: true,
                }],
            )?],
            1,
            0,
        )?;
        Ok(())
    }

    #[arcium_callback(encrypted_ix = "init_tally_v3")]
    pub fn init_tally_v3_callback(
        ctx: Context<InitTallyV3Callback>,
        output: SignedComputationOutputs<InitTallyV3Output>,
    ) -> Result<()> {
        let result = match output.verify_output(&ctx.accounts.cluster_account, &ctx.accounts.computation_account) {
            Ok(InitTallyV3Output { field_0 }) => field_0,
            Err(_) => return Err(ErrorCode::AbortedComputation.into()),
        };

        let proposal = &mut ctx.accounts.proposal;
        proposal.encrypted_tally = result.ciphertexts;
        proposal.encrypted_nonce = result.nonce;
        Ok(())
    }

    // ============ CREATE PROPOSAL ============

    pub fn create_proposal(
        ctx: Context<CreateProposal>,
        title: String,
    ) -> Result<()> {
        let proposal = &mut ctx.accounts.proposal;
        proposal.title = title;
        proposal.author = ctx.accounts.author.key();
        proposal.is_closed = false;
        proposal.yes_votes = 0;
        proposal.no_votes = 0;
        proposal.encrypted_tally = [[0u8; 32]; 2];
        proposal.encrypted_nonce = 0;
        Ok(())
    }

    // ============ CAST ENCRYPTED VOTE ============

    pub fn cast_vote(
        ctx: Context<CastVote>,
        computation_offset: u64,
        ciphertext: [u8; 32],
        pubkey: [u8; 32],
        nonce: u128,
    ) -> Result<()> {
        require!(!ctx.accounts.proposal.is_closed, ErrorCode::ProposalClosed);

        ctx.accounts.sign_pda_account.bump = ctx.bumps.sign_pda_account;

        let args = ArgBuilder::new()
            .x25519_pubkey(pubkey)
            .plaintext_u128(nonce)
            .encrypted_u8(ciphertext)
            .plaintext_u128(ctx.accounts.proposal.encrypted_nonce)
            .encrypted_u64(ctx.accounts.proposal.encrypted_tally[0])
            .encrypted_u64(ctx.accounts.proposal.encrypted_tally[1])
            .build();

        queue_computation(
            ctx.accounts,
            computation_offset,
            args,
            vec![CastVoteV2Callback::callback_ix(
                computation_offset,
                &ctx.accounts.mxe_account,
                &[CallbackAccount {
                    pubkey: ctx.accounts.proposal.key(),
                    is_writable: true,
                }],
            )?],
            1,
            0,
        )?;
        Ok(())
    }

    #[arcium_callback(encrypted_ix = "cast_vote_v2")]
    pub fn cast_vote_v2_callback(
        ctx: Context<CastVoteV2Callback>,
        output: SignedComputationOutputs<CastVoteV2Output>,
    ) -> Result<()> {
        let result = match output.verify_output(&ctx.accounts.cluster_account, &ctx.accounts.computation_account) {
            Ok(CastVoteV2Output { field_0 }) => field_0,
            Err(_) => return Err(ErrorCode::AbortedComputation.into()),
        };

        let proposal = &mut ctx.accounts.proposal;
        proposal.encrypted_tally = result.ciphertexts;
        proposal.encrypted_nonce = result.nonce;

        emit!(VoteCastEvent {
            proposal: proposal.key(),
        });
        Ok(())
    }

    // ============ REVEAL RESULTS ============

    pub fn close_and_reveal(
        ctx: Context<CloseAndReveal>,
        computation_offset: u64,
    ) -> Result<()> {
        require!(!ctx.accounts.proposal.is_closed, ErrorCode::ProposalClosed);
        require!(
            ctx.accounts.proposal.author == ctx.accounts.author.key(),
            ErrorCode::Unauthorized
        );

        ctx.accounts.sign_pda_account.bump = ctx.bumps.sign_pda_account;

        let args = ArgBuilder::new()
            .plaintext_u128(ctx.accounts.proposal.encrypted_nonce)
            .encrypted_u64(ctx.accounts.proposal.encrypted_tally[0])
            .encrypted_u64(ctx.accounts.proposal.encrypted_tally[1])
            .build();

        queue_computation(
            ctx.accounts,
            computation_offset,
            args,
            vec![RevealResultsCallback::callback_ix(
                computation_offset,
                &ctx.accounts.mxe_account,
                &[CallbackAccount {
                    pubkey: ctx.accounts.proposal.key(),
                    is_writable: true,
                }],
            )?],
            1,
            0,
        )?;

        let proposal = &mut ctx.accounts.proposal;
        proposal.is_closed = true;
        Ok(())
    }

    #[arcium_callback(encrypted_ix = "reveal_results")]
    pub fn reveal_results_callback(
        ctx: Context<RevealResultsCallback>,
        output: SignedComputationOutputs<RevealResultsOutput>,
    ) -> Result<()> {
        let tally = match output.verify_output(&ctx.accounts.cluster_account, &ctx.accounts.computation_account) {
            Ok(result) => result.field_0,
            Err(_) => return Err(ErrorCode::AbortedComputation.into()),
        };

        let proposal = &mut ctx.accounts.proposal;
        proposal.yes_votes = tally.field_0;
        proposal.no_votes = tally.field_1;

        emit!(ResultsRevealedEvent {
            proposal: proposal.key(),
            yes_votes: tally.field_0,
            no_votes: tally.field_1,
        });
        Ok(())
    }
}

// ============ ACCOUNTS ============

#[derive(Accounts)]
#[instruction(title: String)]
pub struct CreateProposal<'info> {
    #[account(
        init,
        payer = author,
        space = 8 + 4 + 200 + 32 + 1 + 8 + 8 + 64 + 16,
        seeds = [b"proposal", author.key().as_ref(), title.as_bytes()],
        bump
    )]
    pub proposal: Account<'info, Proposal>,
    #[account(mut)]
    pub author: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[queue_computation_accounts("cast_vote_v2", payer)]
#[derive(Accounts)]
#[instruction(computation_offset: u64)]
pub struct CastVote<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut)]
    pub proposal: Account<'info, Proposal>,
    #[account(
        init_if_needed,
        space = 9,
        payer = payer,
        seeds = [&SIGN_PDA_SEED],
        bump,
        address = derive_sign_pda!(),
    )]
    pub sign_pda_account: Account<'info, ArciumSignerAccount>,
    #[account(address = derive_mxe_pda!())]
    pub mxe_account: Box<Account<'info, MXEAccount>>,
    #[account(mut, address = derive_mempool_pda!(mxe_account, ErrorCode::ClusterNotSet))]
    /// CHECK: mempool_account
    pub mempool_account: UncheckedAccount<'info>,
    #[account(mut, address = derive_execpool_pda!(mxe_account, ErrorCode::ClusterNotSet))]
    /// CHECK: executing_pool
    pub executing_pool: UncheckedAccount<'info>,
    #[account(mut, address = derive_comp_pda!(computation_offset, mxe_account, ErrorCode::ClusterNotSet))]
    /// CHECK: computation_account
    pub computation_account: UncheckedAccount<'info>,
    #[account(address = derive_comp_def_pda!(COMP_DEF_OFFSET_CAST_VOTE))]
    pub comp_def_account: Account<'info, ComputationDefinitionAccount>,
    #[account(mut, address = derive_cluster_pda!(mxe_account, ErrorCode::ClusterNotSet))]
    pub cluster_account: Account<'info, Cluster>,
    #[account(mut, address = ARCIUM_FEE_POOL_ACCOUNT_ADDRESS)]
    pub pool_account: Account<'info, FeePool>,
    #[account(mut, address = ARCIUM_CLOCK_ACCOUNT_ADDRESS)]
    pub clock_account: Account<'info, ClockAccount>,
    pub system_program: Program<'info, System>,
    pub arcium_program: Program<'info, Arcium>,
}

#[callback_accounts("cast_vote_v2")]
#[derive(Accounts)]
pub struct CastVoteV2Callback<'info> {
    pub arcium_program: Program<'info, Arcium>,
    #[account(address = derive_comp_def_pda!(COMP_DEF_OFFSET_CAST_VOTE))]
    pub comp_def_account: Account<'info, ComputationDefinitionAccount>,
    #[account(address = derive_mxe_pda!())]
    pub mxe_account: Account<'info, MXEAccount>,
    /// CHECK: computation_account
    pub computation_account: UncheckedAccount<'info>,
    #[account(address = derive_cluster_pda!(mxe_account, ErrorCode::ClusterNotSet))]
    pub cluster_account: Account<'info, Cluster>,
    #[account(address = ::anchor_lang::solana_program::sysvar::instructions::ID)]
    /// CHECK: instructions_sysvar
    pub instructions_sysvar: AccountInfo<'info>,
    #[account(mut)]
    pub proposal: Account<'info, Proposal>,
}

#[queue_computation_accounts("reveal_results", payer)]
#[derive(Accounts)]
#[instruction(computation_offset: u64)]
pub struct CloseAndReveal<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    pub author: Signer<'info>,
    #[account(mut)]
    pub proposal: Account<'info, Proposal>,
    #[account(
        init_if_needed,
        space = 9,
        payer = payer,
        seeds = [&SIGN_PDA_SEED],
        bump,
        address = derive_sign_pda!(),
    )]
    pub sign_pda_account: Account<'info, ArciumSignerAccount>,
    #[account(address = derive_mxe_pda!())]
    pub mxe_account: Box<Account<'info, MXEAccount>>,
    #[account(mut, address = derive_mempool_pda!(mxe_account, ErrorCode::ClusterNotSet))]
    /// CHECK: mempool_account
    pub mempool_account: UncheckedAccount<'info>,
    #[account(mut, address = derive_execpool_pda!(mxe_account, ErrorCode::ClusterNotSet))]
    /// CHECK: executing_pool
    pub executing_pool: UncheckedAccount<'info>,
    #[account(mut, address = derive_comp_pda!(computation_offset, mxe_account, ErrorCode::ClusterNotSet))]
    /// CHECK: computation_account
    pub computation_account: UncheckedAccount<'info>,
    #[account(address = derive_comp_def_pda!(COMP_DEF_OFFSET_REVEAL_RESULTS))]
    pub comp_def_account: Account<'info, ComputationDefinitionAccount>,
    #[account(mut, address = derive_cluster_pda!(mxe_account, ErrorCode::ClusterNotSet))]
    pub cluster_account: Account<'info, Cluster>,
    #[account(mut, address = ARCIUM_FEE_POOL_ACCOUNT_ADDRESS)]
    pub pool_account: Account<'info, FeePool>,
    #[account(mut, address = ARCIUM_CLOCK_ACCOUNT_ADDRESS)]
    pub clock_account: Account<'info, ClockAccount>,
    pub system_program: Program<'info, System>,
    pub arcium_program: Program<'info, Arcium>,
}

#[callback_accounts("reveal_results")]
#[derive(Accounts)]
pub struct RevealResultsCallback<'info> {
    pub arcium_program: Program<'info, Arcium>,
    #[account(address = derive_comp_def_pda!(COMP_DEF_OFFSET_REVEAL_RESULTS))]
    pub comp_def_account: Account<'info, ComputationDefinitionAccount>,
    #[account(address = derive_mxe_pda!())]
    pub mxe_account: Account<'info, MXEAccount>,
    /// CHECK: computation_account
    pub computation_account: UncheckedAccount<'info>,
    #[account(address = derive_cluster_pda!(mxe_account, ErrorCode::ClusterNotSet))]
    pub cluster_account: Account<'info, Cluster>,
    #[account(address = ::anchor_lang::solana_program::sysvar::instructions::ID)]
    /// CHECK: instructions_sysvar
    pub instructions_sysvar: AccountInfo<'info>,
    #[account(mut)]
    pub proposal: Account<'info, Proposal>,
}

#[queue_computation_accounts("init_tally_v3", payer)]
#[derive(Accounts)]
#[instruction(computation_offset: u64)]
pub struct InitProposalTally<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut)]
    pub proposal: Account<'info, Proposal>,
    #[account(
        init_if_needed,
        space = 9,
        payer = payer,
        seeds = [&SIGN_PDA_SEED],
        bump,
        address = derive_sign_pda!(),
    )]
    pub sign_pda_account: Account<'info, ArciumSignerAccount>,
    #[account(address = derive_mxe_pda!())]
    pub mxe_account: Box<Account<'info, MXEAccount>>,
    #[account(mut, address = derive_mempool_pda!(mxe_account, ErrorCode::ClusterNotSet))]
    /// CHECK: mempool_account
    pub mempool_account: UncheckedAccount<'info>,
    #[account(mut, address = derive_execpool_pda!(mxe_account, ErrorCode::ClusterNotSet))]
    /// CHECK: executing_pool
    pub executing_pool: UncheckedAccount<'info>,
    #[account(mut, address = derive_comp_pda!(computation_offset, mxe_account, ErrorCode::ClusterNotSet))]
    /// CHECK: computation_account
    pub computation_account: UncheckedAccount<'info>,
    #[account(address = derive_comp_def_pda!(COMP_DEF_OFFSET_INIT_TALLY))]
    pub comp_def_account: Account<'info, ComputationDefinitionAccount>,
    #[account(mut, address = derive_cluster_pda!(mxe_account, ErrorCode::ClusterNotSet))]
    pub cluster_account: Account<'info, Cluster>,
    #[account(mut, address = ARCIUM_FEE_POOL_ACCOUNT_ADDRESS)]
    pub pool_account: Account<'info, FeePool>,
    #[account(mut, address = ARCIUM_CLOCK_ACCOUNT_ADDRESS)]
    pub clock_account: Account<'info, ClockAccount>,
    pub system_program: Program<'info, System>,
    pub arcium_program: Program<'info, Arcium>,
}

#[callback_accounts("init_tally_v3")]
#[derive(Accounts)]
pub struct InitTallyV3Callback<'info> {
    pub arcium_program: Program<'info, Arcium>,
    #[account(address = derive_comp_def_pda!(COMP_DEF_OFFSET_INIT_TALLY))]
    pub comp_def_account: Account<'info, ComputationDefinitionAccount>,
    #[account(address = derive_mxe_pda!())]
    pub mxe_account: Account<'info, MXEAccount>,
    /// CHECK: computation_account
    pub computation_account: UncheckedAccount<'info>,
    #[account(address = derive_cluster_pda!(mxe_account, ErrorCode::ClusterNotSet))]
    pub cluster_account: Account<'info, Cluster>,
    #[account(address = ::anchor_lang::solana_program::sysvar::instructions::ID)]
    /// CHECK: instructions_sysvar
    pub instructions_sysvar: AccountInfo<'info>,
    #[account(mut)]
    pub proposal: Account<'info, Proposal>,
}

#[init_computation_definition_accounts("init_tally_v3", payer)]
#[derive(Accounts)]
pub struct InitInitTallyV3CompDef<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut, address = derive_mxe_pda!())]
    pub mxe_account: Box<Account<'info, MXEAccount>>,
    #[account(mut)]
    /// CHECK: comp_def_account
    pub comp_def_account: UncheckedAccount<'info>,
    #[account(mut, address = derive_mxe_lut_pda!(mxe_account.lut_offset_slot))]
    /// CHECK: address_lookup_table
    pub address_lookup_table: UncheckedAccount<'info>,
    #[account(address = LUT_PROGRAM_ID)]
    /// CHECK: lut_program
    pub lut_program: UncheckedAccount<'info>,
    pub arcium_program: Program<'info, Arcium>,
    pub system_program: Program<'info, System>,
}

#[init_computation_definition_accounts("cast_vote_v2", payer)]
#[derive(Accounts)]
pub struct InitCastVoteCompDef<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut, address = derive_mxe_pda!())]
    pub mxe_account: Box<Account<'info, MXEAccount>>,
    #[account(mut)]
    /// CHECK: comp_def_account
    pub comp_def_account: UncheckedAccount<'info>,
    #[account(mut, address = derive_mxe_lut_pda!(mxe_account.lut_offset_slot))]
    /// CHECK: address_lookup_table
    pub address_lookup_table: UncheckedAccount<'info>,
    #[account(address = LUT_PROGRAM_ID)]
    /// CHECK: lut_program
    pub lut_program: UncheckedAccount<'info>,
    pub arcium_program: Program<'info, Arcium>,
    pub system_program: Program<'info, System>,
}

#[init_computation_definition_accounts("reveal_results", payer)]
#[derive(Accounts)]
pub struct InitRevealResultsCompDef<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(mut, address = derive_mxe_pda!())]
    pub mxe_account: Box<Account<'info, MXEAccount>>,
    #[account(mut)]
    /// CHECK: comp_def_account
    pub comp_def_account: UncheckedAccount<'info>,
    #[account(mut, address = derive_mxe_lut_pda!(mxe_account.lut_offset_slot))]
    /// CHECK: address_lookup_table
    pub address_lookup_table: UncheckedAccount<'info>,
    #[account(address = LUT_PROGRAM_ID)]
    /// CHECK: lut_program
    pub lut_program: UncheckedAccount<'info>,
    pub arcium_program: Program<'info, Arcium>,
    pub system_program: Program<'info, System>,
}

// ============ DATA ============

#[account]
pub struct Proposal {
    pub title: String,
    pub author: Pubkey,
    pub is_closed: bool,
    pub yes_votes: u64,
    pub no_votes: u64,
    pub encrypted_tally: [[u8; 32]; 2],
    pub encrypted_nonce: u128,
}

#[event]
pub struct VoteCastEvent {
    pub proposal: Pubkey,
}

#[event]
pub struct ResultsRevealedEvent {
    pub proposal: Pubkey,
    pub yes_votes: u64,
    pub no_votes: u64,
}

#[error_code]
pub enum ErrorCode {
    #[msg("The computation was aborted")]
    AbortedComputation,
    #[msg("Cluster not set")]
    ClusterNotSet,
    #[msg("Proposal is already closed")]
    ProposalClosed,
    #[msg("Only the proposal author can close it")]
    Unauthorized,
}
