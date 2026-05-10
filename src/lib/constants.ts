export const CREDENTIAL_TYPES = [
  'Certification',
  'Course',
  'Workshop',
  'Hackathon',
  'Bootcamp',
  'Degree',
  'Project',
  'Award',
  'Professional Experience',
  'Skill',
] as const;

export type CredentialType = typeof CREDENTIAL_TYPES[number];

export interface ProfileData {
  fullName: string;
  title: string;
  bio: string;
  location: string;
  website: string;
  github: string;
  linkedin: string;
  imageUrl: string;
  walletAddress: string;
  createdAt: number;
}

export interface CredentialData {
  id: string;
  name: string;
  credentialType: CredentialType;
  issuer: string;
  description: string;
  issueDate: string;
  expirationDate: string;
  evidenceUrl: string;
  imageUrl: string;
  ownerWallet: string;
  verificationHash: string;
  transactionSignature: string;
  createdAt: number;
}

export const CREDENTIAL_TYPE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  'Certification': { bg: 'bg-sol-purple/15', text: 'text-sol-purple-glow', border: 'border-sol-purple/25' },
  'Course': { bg: 'bg-sol-blue/12', text: 'text-sol-blue-glow', border: 'border-sol-blue/20' },
  'Workshop': { bg: 'bg-sol-green/12', text: 'text-sol-green-glow', border: 'border-sol-green/20' },
  'Hackathon': { bg: 'bg-orange-500/12', text: 'text-orange-400', border: 'border-orange-500/20' },
  'Bootcamp': { bg: 'bg-cyan-500/12', text: 'text-cyan-400', border: 'border-cyan-500/20' },
  'Degree': { bg: 'bg-amber-500/12', text: 'text-amber-400', border: 'border-amber-500/20' },
  'Project': { bg: 'bg-rose-500/12', text: 'text-rose-400', border: 'border-rose-500/20' },
  'Award': { bg: 'bg-yellow-500/12', text: 'text-yellow-400', border: 'border-yellow-500/20' },
  'Professional Experience': { bg: 'bg-emerald-500/12', text: 'text-emerald-400', border: 'border-emerald-500/20' },
  'Skill': { bg: 'bg-indigo-500/12', text: 'text-indigo-400', border: 'border-indigo-500/20' },
};

export function truncateAddress(address: string, chars = 4): string {
  if (!address) return '';
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

export function generateCredentialId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = 'SC_';
  for (let i = 0; i < 12; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function generateVerificationHash(credential: Partial<CredentialData>): string {
  const data = `${credential.name}|${credential.issuer}|${credential.ownerWallet}|${credential.issueDate}|${Date.now()}`;
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  const hexHash = Math.abs(hash).toString(16).padStart(8, '0');
  return `0x${hexHash}${'abcdef0123456789'.split('').sort(() => Math.random() - 0.5).join('').slice(0, 56)}`;
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function getCredentialTypeIcon(type: string): string {
  const icons: Record<string, string> = {
    'Certification': 'Award',
    'Course': 'BookOpen',
    'Workshop': 'Wrench',
    'Hackathon': 'Code',
    'Bootcamp': 'GraduationCap',
    'Degree': 'GraduationCap',
    'Project': 'FolderGit2',
    'Award': 'Trophy',
    'Professional Experience': 'Briefcase',
    'Skill': 'Zap',
  };
  return icons[type] || 'FileCheck';
}
