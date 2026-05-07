export type Project = {
    slug: string;
    name: string;
    category: string;
    verified: boolean;
    desc: string;
    longDesc: string;
    proposals: number;
    twitter: string;
    github: string;
    proposalList: { title: string; status: string; date: string }[];
  };
  
  export const projects: Project[] = [
    {
      slug: "helius-labs",
      name: "Helius Labs",
      category: "Infra",
      verified: true,
      desc: "Solana RPC and developer infrastructure.",
      longDesc: "Helius provides the most reliable Solana RPC infrastructure for developers, plus a suite of tools to build, scale, and ship on Solana faster than anywhere else.",
      proposals: 12,
      twitter: "@heliuslabs",
      github: "helius-labs",
      proposalList: [
        { title: "Should we lower priority fee defaults for the SDK?", status: "Live", date: "Jan 28, 2026" },
        { title: "Approve Q1 grant program for ecosystem developers", status: "Closed", date: "Jan 12, 2026" },
        { title: "Roadmap priority: WebSocket reliability vs new endpoints", status: "Closed", date: "Dec 18, 2025" },
      ],
    },
    {
      slug: "marginfi",
      name: "Marginfi",
      category: "DeFi",
      verified: true,
      desc: "Decentralized lending and borrowing on Solana.",
      longDesc: "Marginfi is a fully on-chain margin protocol that lets users lend, borrow, and trade with leverage across all major Solana assets.",
      proposals: 8,
      twitter: "@marginfi",
      github: "mrgnlabs",
      proposalList: [
        { title: "Add JitoSOL as a borrowable asset", status: "Live", date: "Jan 26, 2026" },
        { title: "Increase USDC supply cap to 100M", status: "Closed", date: "Jan 5, 2026" },
      ],
    },
    {
      slug: "tensor",
      name: "Tensor",
      category: "NFT",
      verified: true,
      desc: "NFT marketplace built for traders.",
      longDesc: "Tensor is the fastest NFT marketplace on Solana, built for serious traders who care about speed, liquidity, and pro-grade tooling.",
      proposals: 15,
      twitter: "@tensor_hq",
      github: "tensor-foundation",
      proposalList: [
        { title: "Reduce marketplace fees from 1.5% to 1%", status: "Live", date: "Jan 27, 2026" },
        { title: "Launch creator royalty enforcement option", status: "Closed", date: "Jan 10, 2026" },
      ],
    },
    {
      slug: "star-atlas",
      name: "Star Atlas",
      category: "Gaming",
      verified: true,
      desc: "AAA blockchain space exploration game.",
      longDesc: "Star Atlas is a grand strategy game of space exploration, territorial conquest, and political domination set in the year 2620.",
      proposals: 6,
      twitter: "@staratlas",
      github: "staratlasmeta",
      proposalList: [
        { title: "Adjust ATLAS emission schedule", status: "Live", date: "Jan 25, 2026" },
      ],
    },
    {
      slug: "realms",
      name: "Realms",
      category: "DAO",
      verified: true,
      desc: "DAO tooling and governance platform.",
      longDesc: "Realms is the home for Solana DAOs — providing tools to manage members, treasuries, and proposals for any community.",
      proposals: 24,
      twitter: "@realms_daos",
      github: "solana-labs",
      proposalList: [
        { title: "Integrate VEIL for private DAO voting", status: "Live", date: "Jan 28, 2026" },
        { title: "Migrate to v3 governance program", status: "Closed", date: "Dec 30, 2025" },
      ],
    },
    {
      slug: "kamino",
      name: "Kamino",
      category: "DeFi",
      verified: true,
      desc: "Automated liquidity strategies.",
      longDesc: "Kamino offers automated liquidity strategies and lending markets, making DeFi yield simple and accessible.",
      proposals: 9,
      twitter: "@kaminofinance",
      github: "Kamino-Finance",
      proposalList: [
        { title: "List new SOL-USDC vault strategy", status: "Live", date: "Jan 28, 2026" },
      ],
    },
    {
      slug: "magic-eden",
      name: "Magic Eden",
      category: "NFT",
      verified: true,
      desc: "Leading NFT marketplace on Solana.",
      longDesc: "Magic Eden is the leading multi-chain NFT platform, with the largest selection of digital collectibles on Solana.",
      proposals: 18,
      twitter: "@magiceden",
      github: "magiceden-oss",
      proposalList: [
        { title: "Reduce listing fees during weekend events", status: "Closed", date: "Jan 15, 2026" },
      ],
    },
    {
      slug: "jito",
      name: "Jito",
      category: "Infra",
      verified: true,
      desc: "MEV and liquid staking solutions.",
      longDesc: "Jito provides MEV-aware Solana validator infrastructure and the largest liquid staking token on Solana.",
      proposals: 11,
      twitter: "@jito_sol",
      github: "jito-foundation",
      proposalList: [
        { title: "Distribute MEV revenue to JTO holders", status: "Live", date: "Jan 27, 2026" },
      ],
    },
    {
      slug: "drift-protocol",
      name: "Drift Protocol",
      category: "DeFi",
      verified: true,
      desc: "On-chain perpetual futures exchange.",
      longDesc: "Drift Protocol is a fully on-chain perpetual futures exchange built on Solana, offering deep liquidity and low fees.",
      proposals: 7,
      twitter: "@DriftProtocol",
      github: "drift-labs",
      proposalList: [
        { title: "Add new perpetual market: BONK-PERP", status: "Live", date: "Jan 26, 2026" },
      ],
    },
  ];