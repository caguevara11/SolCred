/**
 * SolCred SDK - On-chain interaction with the SolCred Solana Program
 * 
 * Handles creating profiles, adding credentials, and reading on-chain data.
 * Program ID: DP365oxexMrcLrGY3srK3NU33dZDLSBH2L7q126q1xWs (Devnet)
 */

import { BN, Program, Provider } from "@coral-xyz/anchor";
import {
  PublicKey,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import IDL from "../idl/workspace.json";

// --- Type Definitions from IDL ---

export interface ProfileAccount {
  owner: PublicKey;
  fullName: string;
  title: string;
  bio: string;
  location: string;
  website: string;
  github: string;
  linkedin: string;
  imageUrl: string;
  credentialCount: number;
  createdAt: BN;
  bump: number;
}

export interface CredentialAccount {
  owner: PublicKey;
  credentialId: string;
  name: string;
  credentialType: string;
  issuer: string;
  description: string;
  issueDate: string;
  expirationDate: string;
  evidenceUrl: string;
  imageUrl: string;
  verificationHash: string;
  createdAt: BN;
  bump: number;
}

export interface CreateProfileParams {
  fullName: string;
  title: string;
  bio: string;
  location: string;
  website: string;
  github: string;
  linkedin: string;
  imageUrl: string;
}

export interface CreateCredentialParams {
  credentialId: string;
  name: string;
  credentialType: string;
  issuer: string;
  description: string;
  issueDate: string;
  expirationDate: string;
  evidenceUrl: string;
  imageUrl: string;
  verificationHash: string;
}

export interface SDKResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * SolCred SDK for interacting with the on-chain credential program
 */
export class SolCredSDK {
  private readonly provider: Provider;
  private readonly program: Program<any>;

  constructor(provider: Provider) {
    this.provider = provider;
    this.program = new Program(IDL as any, this.provider);
  }

  // --- Helpers ---

  private safeBN(value: any, defaultValue: number | string = 0): BN {
    if (value === null || value === undefined) return new BN(defaultValue);
    if (typeof value === 'number') {
      if (isNaN(value) || !isFinite(value)) return new BN(defaultValue);
      return new BN(Math.floor(value).toString());
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed || trimmed === 'null') return new BN(defaultValue);
      try {
        return new BN(Math.floor(parseFloat(trimmed)).toString());
      } catch {
        return new BN(defaultValue);
      }
    }
    if (value instanceof BN) return value;
    return new BN(defaultValue);
  }

  private safeBNToNumber(value: any, defaultValue: number = 0): number {
    try {
      return value && typeof value.toNumber === 'function' ? value.toNumber() : defaultValue;
    } catch {
      return defaultValue;
    }
  }

  /**
   * Derive PDA from seed buffers
   */
  private getPDA(seeds: (string | PublicKey | Buffer | Uint8Array)[]): [PublicKey, number] {
    const seedBuffers = seeds.map(seed => {
      if (typeof seed === 'string') return Buffer.from(seed, 'utf8');
      if (seed instanceof PublicKey) return seed.toBuffer();
      if (seed instanceof Uint8Array) return Buffer.from(seed);
      return seed;
    });
    return PublicKey.findProgramAddressSync(seedBuffers, this.program.programId);
  }

  /** Derive profile PDA for a wallet */
  getProfilePDA(user: PublicKey): [PublicKey, number] {
    return this.getPDA(["profile", user]);
  }

  /** Derive credential PDA */
  getCredentialPDA(user: PublicKey, credentialId: string): [PublicKey, number] {
    return this.getPDA(["credential", user, credentialId]);
  }

  private async testConnection(): Promise<boolean> {
    try {
      if (!this.provider?.connection) return false;
      const { value } = await this.provider.connection.getLatestBlockhashAndContext('finalized');
      return !!(value && value.blockhash);
    } catch {
      return false;
    }
  }

  // --- Instructions ---

  /**
   * Create a new professional profile on-chain (one per wallet)
   */
  async createProfile(params: CreateProfileParams): Promise<SDKResult<{ signature: string; profileAddress: string }>> {
    if (!this.provider.publicKey) return { success: false, error: "Wallet not connected" };

    try {
      if (!(await this.testConnection())) return { success: false, error: "Unable to connect to Solana network" };

      if (!params.fullName?.trim()) return { success: false, error: "Full name is required" };
      if (!params.title?.trim()) return { success: false, error: "Professional title is required" };

      const [profileAddress] = this.getProfilePDA(this.provider.publicKey);

      const tx = await this.program.methods
        .createProfile(
          params.fullName.trim(),
          params.title.trim(),
          params.bio?.trim() || "",
          params.location?.trim() || "",
          params.website?.trim() || "",
          params.github?.trim() || "",
          params.linkedin?.trim() || "",
          params.imageUrl?.trim() || ""
        )
        .accounts({
          profile: profileAddress,
          user: this.provider.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      return {
        success: true,
        data: { signature: tx, profileAddress: profileAddress.toString() }
      };
    } catch (error) {
      console.error("Create profile error:", error);
      const msg = error instanceof Error ? error.message : "Failed to create profile";
      if (msg.includes("already in use")) {
        return { success: false, error: "Profile already exists for this wallet" };
      }
      return { success: false, error: msg };
    }
  }

  /**
   * Add a credential on-chain linked to the user's profile
   */
  async createCredential(params: CreateCredentialParams): Promise<SDKResult<{ signature: string; credentialAddress: string }>> {
    if (!this.provider.publicKey) return { success: false, error: "Wallet not connected" };

    try {
      if (!(await this.testConnection())) return { success: false, error: "Unable to connect to Solana network" };

      if (!params.credentialId?.trim()) return { success: false, error: "Credential ID is required" };
      if (!params.name?.trim()) return { success: false, error: "Credential name is required" };
      if (!params.issuer?.trim()) return { success: false, error: "Issuer is required" };

      const [profileAddress] = this.getProfilePDA(this.provider.publicKey);
      const [credentialAddress] = this.getCredentialPDA(this.provider.publicKey, params.credentialId.trim());

      const tx = await this.program.methods
        .createCredential(
          params.credentialId.trim(),
          params.name.trim(),
          params.credentialType?.trim() || "Certification",
          params.issuer.trim(),
          params.description?.trim() || "",
          params.issueDate?.trim() || "",
          params.expirationDate?.trim() || "",
          params.evidenceUrl?.trim() || "",
          params.imageUrl?.trim() || "",
          params.verificationHash?.trim() || ""
        )
        .accounts({
          credential: credentialAddress,
          profile: profileAddress,
          user: this.provider.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      return {
        success: true,
        data: { signature: tx, credentialAddress: credentialAddress.toString() }
      };
    } catch (error) {
      console.error("Create credential error:", error);
      const msg = error instanceof Error ? error.message : "Failed to create credential";
      return { success: false, error: msg };
    }
  }

  // --- Account Fetching ---

  /**
   * Fetch a profile by wallet address
   */
  async fetchProfile(walletAddress: PublicKey): Promise<SDKResult<ProfileAccount>> {
    try {
      if (!(await this.testConnection())) return { success: false, error: "Network unavailable" };

      const [profilePDA] = this.getProfilePDA(walletAddress);
      const account = await this.program.account.profile.fetch(profilePDA);

      return {
        success: true,
        data: account as unknown as ProfileAccount
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes("Account does not exist")) {
        return { success: false, error: "Profile not found" };
      }
      return { success: false, error: "Failed to fetch profile" };
    }
  }

  /**
   * Check if a profile exists for a given wallet
   */
  async profileExists(walletAddress: PublicKey): Promise<boolean> {
    try {
      const [profilePDA] = this.getProfilePDA(walletAddress);
      const accountInfo = await this.provider.connection.getAccountInfo(profilePDA);
      return accountInfo !== null;
    } catch {
      return false;
    }
  }

  /**
   * Fetch a credential by wallet + credential ID
   */
  async fetchCredential(walletAddress: PublicKey, credentialId: string): Promise<SDKResult<CredentialAccount>> {
    try {
      if (!(await this.testConnection())) return { success: false, error: "Network unavailable" };

      const [credentialPDA] = this.getCredentialPDA(walletAddress, credentialId);
      const account = await this.program.account.credential.fetch(credentialPDA);

      return {
        success: true,
        data: account as unknown as CredentialAccount
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes("Account does not exist")) {
        return { success: false, error: "Credential not found" };
      }
      return { success: false, error: "Failed to fetch credential" };
    }
  }

  /**
   * Fetch all credentials for a specific wallet
   */
  async fetchAllCredentialsByOwner(walletAddress: PublicKey): Promise<SDKResult<Array<{ publicKey: PublicKey; account: CredentialAccount }>>> {
    try {
      if (!(await this.testConnection())) return { success: false, error: "Network unavailable" };

      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 15000));
      const fetchPromise = this.program.account.credential.all();

      let allCredentials: any[];
      try {
        allCredentials = await Promise.race([fetchPromise, timeout]) as any[];
      } catch (raceError) {
        if (raceError instanceof Error && raceError.message.includes('timeout')) {
          return { success: false, error: "Request timed out" };
        }
        throw raceError;
      }

      if (!allCredentials?.length) return { success: true, data: [] };

      const filtered = allCredentials.filter(
        (c: any) => c.account.owner?.toString() === walletAddress.toString()
      );

      return {
        success: true,
        data: filtered.map((c: any) => ({
          publicKey: c.publicKey,
          account: c.account as CredentialAccount
        }))
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes("Account does not exist")) {
        return { success: true, data: [] };
      }
      return { success: false, error: "Failed to fetch credentials" };
    }
  }

  /**
   * Fetch all profiles (for discovery/search)
   */
  async fetchAllProfiles(): Promise<SDKResult<Array<{ publicKey: PublicKey; account: ProfileAccount }>>> {
    try {
      if (!(await this.testConnection())) return { success: false, error: "Network unavailable" };

      const allProfiles = await this.program.account.profile.all();

      if (!allProfiles?.length) return { success: true, data: [] };

      return {
        success: true,
        data: allProfiles.map((p: any) => ({
          publicKey: p.publicKey,
          account: p.account as ProfileAccount
        }))
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes("Account does not exist")) {
        return { success: true, data: [] };
      }
      return { success: false, error: "Failed to fetch profiles" };
    }
  }

  /**
   * Fetch all credentials (for verification search)
   */
  async fetchAllCredentials(): Promise<SDKResult<Array<{ publicKey: PublicKey; account: CredentialAccount }>>> {
    try {
      if (!(await this.testConnection())) return { success: false, error: "Network unavailable" };

      const allCredentials = await this.program.account.credential.all();

      if (!allCredentials?.length) return { success: true, data: [] };

      return {
        success: true,
        data: allCredentials.map((c: any) => ({
          publicKey: c.publicKey,
          account: c.account as CredentialAccount
        }))
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes("Account does not exist")) {
        return { success: true, data: [] };
      }
      return { success: false, error: "Failed to fetch credentials" };
    }
  }

  // --- Utility ---

  /**
   * Fetch the SOL balance of an account
   */
  async fetchSolBalance(account?: PublicKey): Promise<SDKResult<number>> {
    const target = account || this.provider.publicKey;
    if (!target) return { success: false, error: "No account provided" };

    try {
      const balance = await this.provider.connection.getBalance(target);
      return { success: true, data: balance / LAMPORTS_PER_SOL };
    } catch {
      return { success: false, error: "Failed to fetch SOL balance" };
    }
  }
}
