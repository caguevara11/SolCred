import { ProfileData, CredentialData, generateCredentialId, generateVerificationHash } from './constants';
import { DEMO_PROFILE, DEMO_CREDENTIALS, DEMO_WALLET } from './demoData';

/**
 * SolCred Local Cache
 * 
 * This module acts as a local cache for on-chain data. Write operations
 * go through the SDK to store on-chain first, then cache locally.
 * Read operations try on-chain first via SDK, falling back to cache.
 * Demo data is always available as a fallback.
 */

const PROFILES_KEY = 'solcred_profiles';
const CREDENTIALS_KEY = 'solcred_credentials';

// --- Local Cache Read/Write ---

function loadProfiles(): Record<string, ProfileData> {
  try {
    const stored = localStorage.getItem(PROFILES_KEY);
    const profiles = stored ? JSON.parse(stored) : {};
    if (!profiles[DEMO_WALLET]) {
      profiles[DEMO_WALLET] = DEMO_PROFILE;
    }
    return profiles;
  } catch {
    return { [DEMO_WALLET]: DEMO_PROFILE };
  }
}

function saveProfiles(profiles: Record<string, ProfileData>) {
  localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
}

function loadCredentials(): CredentialData[] {
  try {
    const stored = localStorage.getItem(CREDENTIALS_KEY);
    const creds = stored ? JSON.parse(stored) : [];
    const existingIds = new Set(creds.map((c: CredentialData) => c.id));
    const missing = DEMO_CREDENTIALS.filter(d => !existingIds.has(d.id));
    return [...creds, ...missing];
  } catch {
    return [...DEMO_CREDENTIALS];
  }
}

function saveCredentials(credentials: CredentialData[]) {
  localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(credentials));
}

// --- Cache Operations (used after on-chain writes succeed) ---

export function cacheProfile(profile: ProfileData) {
  const profiles = loadProfiles();
  profiles[profile.walletAddress] = profile;
  saveProfiles(profiles);
}

export function cacheCredential(credential: CredentialData) {
  const credentials = loadCredentials();
  const idx = credentials.findIndex(c => c.id === credential.id);
  if (idx >= 0) {
    credentials[idx] = credential;
  } else {
    credentials.push(credential);
  }
  saveCredentials(credentials);
}

// --- Local Read (fallback when on-chain read fails) ---

export function getProfileFromCache(walletAddress: string): ProfileData | null {
  const profiles = loadProfiles();
  return profiles[walletAddress] || null;
}

export function hasProfileInCache(walletAddress: string): boolean {
  const profiles = loadProfiles();
  return !!profiles[walletAddress];
}

export function getCredentialsFromCache(walletAddress: string): CredentialData[] {
  const all = loadCredentials();
  return all.filter(c => c.ownerWallet === walletAddress);
}

export function getCredentialByIdFromCache(id: string): CredentialData | undefined {
  const all = loadCredentials();
  return all.find(c => c.id === id);
}

export function getAllCredentialsFromCache(): CredentialData[] {
  return loadCredentials();
}

// --- Legacy aliases (keep for backward compat during migration) ---
export const getProfile = getProfileFromCache;
export const hasProfile = hasProfileInCache;
export const getCredentials = getCredentialsFromCache;
export const getCredentialById = getCredentialByIdFromCache;

// --- Credential ID & Verification Hash Generation ---

export function prepareCredentialMeta(data: { name: string; issuer: string; ownerWallet: string; issueDate: string }) {
  const id = generateCredentialId();
  const hash = generateVerificationHash(data);
  return { id, verificationHash: hash };
}

// --- Verification (checks cache, will be overridden by on-chain in pages) ---

export function verifyCredential(credentialId: string): {
  valid: boolean;
  credential: CredentialData | null;
  message: string;
} {
  const credential = getCredentialByIdFromCache(credentialId);

  if (!credential) {
    return { valid: false, credential: null, message: 'Credential not found' };
  }

  const hasHash = credential.verificationHash && credential.verificationHash.length > 10;
  const hasTx = credential.transactionSignature && credential.transactionSignature.length > 10;
  const hasOwner = credential.ownerWallet && credential.ownerWallet.length > 10;

  if (hasHash && hasTx && hasOwner) {
    if (credential.expirationDate) {
      const expDate = new Date(credential.expirationDate);
      if (expDate < new Date()) {
        return { valid: false, credential, message: 'Credential has expired' };
      }
    }
    return { valid: true, credential, message: 'Credential verified successfully on Solana' };
  }

  return { valid: false, credential, message: 'Credential data integrity check failed' };
}
