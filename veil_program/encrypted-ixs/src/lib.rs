use arcis::*;

#[encrypted]
mod circuits {
    use arcis::*;

    pub struct VoteInput {
        choice: u8,
    }

    pub struct VoteTally {
        yes_votes: u64,
        no_votes: u64,
    }

    #[instruction]
    pub fn cast_vote(
        vote_ctxt: Enc<Shared, VoteInput>,
        current_tally: Enc<Mxe, VoteTally>,
    ) -> Enc<Mxe, VoteTally> {
        let vote = vote_ctxt.to_arcis();
        let mut tally = current_tally.to_arcis();

        if vote.choice == 1 {
            tally.yes_votes = tally.yes_votes + 1;
        } else {
            tally.no_votes = tally.no_votes + 1;
        }

        current_tally.owner.from_arcis(tally)
    }

    #[instruction]
    pub fn reveal_results(tally_ctxt: Enc<Mxe, VoteTally>) -> (u64, u64) {
        let tally = tally_ctxt.to_arcis();
        (tally.yes_votes.reveal(), tally.no_votes.reveal())
    }

    #[instruction]
    pub fn init_tally_v3(_dummy: u128) -> Enc<Mxe, VoteTally> {
        Mxe::get().from_arcis(VoteTally { yes_votes: 0, no_votes: 0 })
    }
}