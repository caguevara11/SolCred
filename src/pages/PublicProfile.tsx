import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useConnection } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { AnchorProvider, Program } from '@coral-xyz/anchor';
import { Shield, AlertCircle, ArrowLeft, Share2, CheckCheck } from 'lucide-react';
import PageLayout from '@/components/PageLayout';
import ProfileHeader from '@/components/ProfileHeader';
import CredentialCard from '@/components/CredentialCard';
import { getProfileFromCache, getCredentialsFromCache, cacheProfile, cacheCredential } from '@/lib/solcredStore';
import { ProfileData, CredentialData } from '@/lib/constants';
import IDL from '@/idl/workspace.json';

const PublicProfile: React.FC = () => {
  const { walletAddress } = useParams<{ walletAddress: string }>();
  const { connection } = useConnection();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [credentials, setCredentials] = useState<CredentialData[]>([]);
  const [loading, setLoading] = useState(true);
  const [linkCopied, setLinkCopied] = useState(false);
  const [source, setSource] = useState<'chain' | 'cache' | 'none'>('none');

  useEffect(() => {
    if (!walletAddress) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        // Validate wallet address
        let pubkey: PublicKey;
        try {
          pubkey = new PublicKey(walletAddress);
        } catch {
          setLoading(false);
          return;
        }

        // Create read-only provider (no wallet needed)
        const readProvider = new AnchorProvider(
          connection,
          { publicKey: pubkey, signTransaction: async (tx: any) => tx, signAllTransactions: async (txs: any) => txs } as any,
          { commitment: 'confirmed' }
        );
        const program = new Program(IDL as any, readProvider);

        // Derive profile PDA
        const [profilePDA] = PublicKey.findProgramAddressSync(
          [Buffer.from('profile'), pubkey.toBuffer()],
          program.programId
        );

        // Fetch on-chain profile
        const onChainProfile = await program.account.profile.fetch(profilePDA) as any;

        if (cancelled) return;

        const profileData: ProfileData = {
          fullName: onChainProfile.fullName || '',
          title: onChainProfile.title || '',
          bio: onChainProfile.bio || '',
          location: onChainProfile.location || '',
          website: onChainProfile.website || '',
          github: onChainProfile.github || '',
          linkedin: onChainProfile.linkedin || '',
          imageUrl: onChainProfile.imageUrl || '',
          walletAddress: onChainProfile.owner?.toString() || walletAddress,
          createdAt: typeof onChainProfile.createdAt?.toNumber === 'function'
            ? onChainProfile.createdAt.toNumber() * 1000
            : Date.now(),
        };

        cacheProfile(profileData);
        setProfile(profileData);
        setSource('chain');

        // Fetch all credentials, filter by owner
        try {
          const allCreds = await program.account.credential.all();
          if (cancelled) return;

          const ownerCreds = allCreds.filter(
            (c: any) => c.account.owner?.toString() === walletAddress
          );

          const credsList: CredentialData[] = ownerCreds.map((c: any) => {
            const cred: CredentialData = {
              id: c.account.credentialId || '',
              name: c.account.name || '',
              credentialType: c.account.credentialType || 'Certification',
              issuer: c.account.issuer || '',
              description: c.account.description || '',
              issueDate: c.account.issueDate || '',
              expirationDate: c.account.expirationDate || '',
              evidenceUrl: c.account.evidenceUrl || '',
              imageUrl: c.account.imageUrl || '',
              ownerWallet: c.account.owner?.toString() || walletAddress,
              verificationHash: c.account.verificationHash || '',
              transactionSignature: c.publicKey.toString(),
              createdAt: typeof c.account.createdAt?.toNumber === 'function'
                ? c.account.createdAt.toNumber() * 1000
                : Date.now(),
            };
            cacheCredential(cred);
            return cred;
          });
          setCredentials(credsList);
        } catch {
          // Credentials fetch failed, use cache
          setCredentials(getCredentialsFromCache(walletAddress));
        }
      } catch (err) {
        // On-chain fetch failed -- fall back to local cache
        if (cancelled) return;
        console.info('On-chain fetch failed, using cache:', err);
        const cached = getProfileFromCache(walletAddress);
        if (cached) {
          setProfile(cached);
          setCredentials(getCredentialsFromCache(walletAddress));
          setSource('cache');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [walletAddress, connection]);

  const shareProfile = () => {
    navigator.clipboard.writeText(window.location.href);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  if (loading) {
    return (
      <PageLayout>
        <div className="container mx-auto px-4 py-24 text-center">
          <div className="h-8 w-8 rounded-full border-2 border-sol-purple border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground mt-4">Fetching on-chain profile...</p>
        </div>
      </PageLayout>
    );
  }

  if (!profile) {
    return (
      <PageLayout>
        <div className="container mx-auto px-4 py-24 text-center max-w-md">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-xl font-bold text-foreground mb-2">Profile Not Found</h1>
          <p className="text-sm text-muted-foreground mb-6">
            No on-chain profile exists for this wallet address.
          </p>
          <p className="font-mono text-xs text-muted-foreground mb-6 break-all bg-secondary px-3 py-2 rounded-md">
            {walletAddress}
          </p>
          <Link to="/" className="sol-btn-secondary px-4 py-2 text-sm inline-flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-sol-purple" />
            <span className="text-xs font-medium text-muted-foreground">Public Profile</span>
            <span className={`text-[10px] ${source === 'chain' ? 'sol-badge-green' : 'sol-badge-blue'}`}>
              {source === 'chain' ? 'On-Chain Verified' : 'Cached'}
            </span>
          </div>
          <button onClick={shareProfile} className="sol-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5">
            {linkCopied ? <CheckCheck className="h-3.5 w-3.5 text-sol-green" /> : <Share2 className="h-3.5 w-3.5" />}
            {linkCopied ? 'Copied' : 'Share'}
          </button>
        </div>

        <ProfileHeader profile={profile} credentialCount={credentials.length} />

        <div className="mt-8">
          <h2 className="text-lg font-bold text-foreground mb-4">
            Credentials ({credentials.length})
          </h2>

          {credentials.length === 0 ? (
            <div className="sol-card p-12 text-center">
              <p className="text-sm text-muted-foreground">This profile has no credentials yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {credentials.map(cred => (
                <CredentialCard key={cred.id} credential={cred} />
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 sol-card p-5">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">On-Chain Details</h3>
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs text-muted-foreground">Wallet</span>
              <span className="font-mono text-xs text-foreground break-all text-right max-w-[70%]">{profile.walletAddress}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Network</span>
              <span className="text-xs text-foreground">Solana Devnet</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Total Credentials</span>
              <span className="text-xs text-foreground">{credentials.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Data Source</span>
              <span className="text-xs text-foreground">{source === 'chain' ? 'Solana Blockchain' : 'Local Cache'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Profile Created</span>
              <span className="text-xs text-foreground">{new Date(profile.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default PublicProfile;
