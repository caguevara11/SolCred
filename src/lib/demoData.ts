import { ProfileData, CredentialData } from './constants';

export const DEMO_WALLET = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU';

export const DEMO_PROFILE: ProfileData = {
  fullName: 'Alex Rivera',
  title: 'Full-Stack Blockchain Developer',
  bio: 'Passionate Solana developer building decentralized applications that solve real-world problems. 4+ years of experience in DeFi, NFTs, and on-chain credential systems.',
  location: 'San Francisco, CA',
  website: 'https://alexrivera.dev',
  github: 'alexrivera-sol',
  linkedin: 'alexrivera-blockchain',
  imageUrl: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=400',
  walletAddress: DEMO_WALLET,
  createdAt: Date.now() - 90 * 24 * 60 * 60 * 1000,
};

export const DEMO_CREDENTIALS: CredentialData[] = [
  {
    id: 'SC_aB3cD4eF5gH6',
    name: 'Solana Developer Certification',
    credentialType: 'Certification',
    issuer: 'Solana Foundation',
    description: 'Completed the comprehensive Solana Developer Program covering smart contract development with Anchor, token programs, SPL standards, and DApp architecture on Solana.',
    issueDate: '2025-01-15',
    expirationDate: '',
    evidenceUrl: 'https://solana.com/certifications/verify/abc123',
    imageUrl: '',
    ownerWallet: DEMO_WALLET,
    verificationHash: '0x7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b',
    transactionSignature: '4wBqpZM9xaSE3RBkvRAEpycv7cqWexFH8r8GUYMtgABxj7rLxKsuwPHcFsN9q5AQoMZvJdTnKGr7vV',
    createdAt: Date.now() - 60 * 24 * 60 * 60 * 1000,
  },
  {
    id: 'SC_iJ7kL8mN9oP0',
    name: 'Solana Grizzlython Hackathon',
    credentialType: 'Hackathon',
    issuer: 'Solana Labs',
    description: 'Won 2nd place in the DeFi track at Solana Grizzlython 2025. Built a decentralized lending protocol with dynamic interest rates based on real-time market conditions.',
    issueDate: '2025-03-20',
    expirationDate: '',
    evidenceUrl: 'https://solana.com/grizzlython/winners',
    imageUrl: '',
    ownerWallet: DEMO_WALLET,
    verificationHash: '0x1f2e3d4c5b6a7908f7e6d5c4b3a2918071f2e3d4c5b6a7908f7e6d5c4b3a291',
    transactionSignature: '2kJH5RYzTvPqJiNH4BxWDwDqJdKhYVcF1RwbRNVFxrYLsK3zKAKXpmNEerCHAZDTnK9DG',
    createdAt: Date.now() - 45 * 24 * 60 * 60 * 1000,
  },
  {
    id: 'SC_qR1sT2uV3wX4',
    name: 'Advanced Rust Programming',
    credentialType: 'Course',
    issuer: 'Encode Club',
    description: 'Completed 12-week advanced Rust programming course focused on systems programming, memory safety, concurrency, and building high-performance blockchain applications.',
    issueDate: '2024-11-10',
    expirationDate: '',
    evidenceUrl: 'https://encode.club/certificates/rust-advanced',
    imageUrl: '',
    ownerWallet: DEMO_WALLET,
    verificationHash: '0x8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b',
    transactionSignature: '3nKLMwxYz1aBcDeF2gHiJk3LmNoPqRsTuVwXyZ0AbCdEfGhIjKlMnOpQrStUvWxYz',
    createdAt: Date.now() - 120 * 24 * 60 * 60 * 1000,
  },
  {
    id: 'SC_yZ5aB6cD7eF8',
    name: 'DeFi Protocol Architecture',
    credentialType: 'Professional Experience',
    issuer: 'Marinade Finance',
    description: 'Led the design and implementation of core staking pool architecture at Marinade Finance. Managed smart contract upgrades, security audits, and TVL growth from $50M to $200M.',
    issueDate: '2024-08-01',
    expirationDate: '2025-07-31',
    evidenceUrl: 'https://marinade.finance/team',
    imageUrl: '',
    ownerWallet: DEMO_WALLET,
    verificationHash: '0x2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c',
    transactionSignature: '5pQRsTuVwXyZ0AbCdEfGhIjKlMnOpQrStUvWxYzaBcDeF2gHiJk3LmNoPqRsTuVwXy',
    createdAt: Date.now() - 200 * 24 * 60 * 60 * 1000,
  },
];

export function getDemoProfile(): ProfileData | null {
  return DEMO_PROFILE;
}

export function getDemoCredentials(): CredentialData[] {
  return DEMO_CREDENTIALS;
}

export function getDemoCredentialById(id: string): CredentialData | undefined {
  return DEMO_CREDENTIALS.find(c => c.id === id);
}
