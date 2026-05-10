import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  Shield, Plus, ExternalLink, Share2, CheckCheck,
  Award, Briefcase, GraduationCap, BarChart3
} from 'lucide-react';
import PageLayout from '@/components/PageLayout';
import ProfileHeader from '@/components/ProfileHeader';
import CredentialCard from '@/components/CredentialCard';
import { useSolCredSDK } from '@/hooks/useSolCred';
import { getProfileFromCache, getCredentialsFromCache, cacheProfile, cacheCredential } from '@/lib/solcredStore';
import { ProfileData, CredentialData } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';

const Dashboard: React.FC = () => {
  const { connected, publicKey } = useWallet();
  const navigate = useNavigate();
  const { toast } = useToast();
  const sdk = useSolCredSDK();
  const walletAddress = publicKey?.toBase58() || '';

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [credentials, setCredentials] = useState<CredentialData[]>([]);
  const [linkCopied, setLinkCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!connected || !publicKey || !sdk) {
      setLoading(false);
      return;
    }

    try {
      // Try on-chain fetch first
      const profileResult = await sdk.fetchProfile(publicKey);

      if (!profileResult.success || !profileResult.data) {
        // Profile not found on-chain, redirect to create
        navigate('/create-profile');
        return;
      }

      const onChainProfile = profileResult.data;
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

      // Cache for faster future loads
      cacheProfile(profileData);
      setProfile(profileData);

      // Fetch credentials from chain
      const credsResult = await sdk.fetchAllCredentialsByOwner(publicKey);
      if (credsResult.success && credsResult.data) {
        const credsList: CredentialData[] = credsResult.data.map(c => {
          const cred: CredentialData = {
            id: c.account.credentialId || '',
            name: c.account.name || '',
            credentialType: c.account.credentialType as any || 'Certification',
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
      } else {
        // Fallback: use cached credentials
        setCredentials(getCredentialsFromCache(walletAddress));
      }
    } catch (err) {
      console.error('Dashboard load error:', err);
      // Fallback to cache
      const cached = getProfileFromCache(walletAddress);
      if (cached) {
        setProfile(cached);
        setCredentials(getCredentialsFromCache(walletAddress));
      } else {
        navigate('/create-profile');
        return;
      }
    } finally {
      setLoading(false);
    }
  }, [connected, publicKey, sdk, walletAddress, navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const shareProfileLink = () => {
    const url = `${window.location.origin}/profile/${walletAddress}`;
    navigator.clipboard.writeText(url);
    setLinkCopied(true);
    toast({ title: 'Link Copied', description: 'Profile link copied to clipboard' });
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const uniqueTypes = new Set(credentials.map(c => c.credentialType)).size;
  const uniqueIssuers = new Set(credentials.map(c => c.issuer)).size;

  if (!connected) {
    return (
      <PageLayout>
        <div className="container mx-auto px-4 py-24 text-center">
          <Shield className="h-12 w-12 text-sol-purple mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-2">Connect Your Wallet</h1>
          <p className="text-sm text-muted-foreground mb-6">Connect a Solana wallet to access your dashboard</p>
          <WalletMultiButton />
        </div>
      </PageLayout>
    );
  }

  if (loading || !profile) {
    return (
      <PageLayout>
        <div className="container mx-auto px-4 py-24 text-center">
          <div className="h-8 w-8 rounded-full border-2 border-sol-purple border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground mt-4">Fetching on-chain profile...</p>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-4xl">
        <ProfileHeader profile={profile} credentialCount={credentials.length} />

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/add-credential" className="sol-btn-primary px-4 py-2.5 text-sm inline-flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Credential
          </Link>
          <Link to={`/profile/${walletAddress}`} className="sol-btn-secondary px-4 py-2.5 text-sm inline-flex items-center gap-2">
            <ExternalLink className="h-4 w-4" />
            View Public Profile
          </Link>
          <button onClick={shareProfileLink} className="sol-btn-secondary px-4 py-2.5 text-sm inline-flex items-center gap-2">
            {linkCopied ? <CheckCheck className="h-4 w-4 text-sol-green" /> : <Share2 className="h-4 w-4" />}
            Share Profile
          </button>
        </div>

        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Credentials', value: credentials.length, icon: Award, color: 'text-sol-purple-glow' },
            { label: 'Types', value: uniqueTypes, icon: BarChart3, color: 'text-sol-blue-glow' },
            { label: 'Issuers', value: uniqueIssuers, icon: Briefcase, color: 'text-sol-green-glow' },
            { label: 'Verified', value: credentials.length, icon: GraduationCap, color: 'text-sol-green-glow' },
          ].map(stat => (
            <div key={stat.label} className="sol-card p-4 text-center">
              <stat.icon className={`h-5 w-5 mx-auto mb-2 ${stat.color}`} />
              <p className="text-xl font-bold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">Your Credentials</h2>
            <Link to="/add-credential" className="text-xs text-sol-purple-glow hover:underline flex items-center gap-1">
              <Plus className="h-3.5 w-3.5" />
              Add New
            </Link>
          </div>

          {credentials.length === 0 ? (
            <div className="sol-card p-12 text-center">
              <Award className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-foreground">No Credentials Yet</h3>
              <p className="text-xs text-muted-foreground mt-1.5 mb-4">
                Add your first professional credential to your on-chain profile.
              </p>
              <Link to="/add-credential" className="sol-btn-primary px-4 py-2 text-sm inline-flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add First Credential
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {credentials.map(cred => (
                <CredentialCard key={cred.id} credential={cred} />
              ))}
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default Dashboard;
