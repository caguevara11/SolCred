import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  User, FileText, MapPin, Globe, Github, Linkedin,
  ImageIcon, Loader2, CheckCircle2, Shield
} from 'lucide-react';
import PageLayout from '@/components/PageLayout';
import { useSolCredSDK } from '@/hooks/useSolCred';
import { cacheProfile } from '@/lib/solcredStore';
import { useToast } from '@/hooks/use-toast';

const CreateProfile: React.FC = () => {
  const { connected, publicKey } = useWallet();
  const navigate = useNavigate();
  const { toast } = useToast();
  const sdk = useSolCredSDK();
  const walletAddress = publicKey?.toBase58() || '';

  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [form, setForm] = useState({
    fullName: '',
    title: '',
    bio: '',
    location: '',
    website: '',
    github: '',
    linkedin: '',
    imageUrl: '',
  });

  // Check if profile already exists on-chain
  useEffect(() => {
    if (!connected || !publicKey || !sdk) {
      setChecking(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const exists = await sdk.profileExists(publicKey);
        if (!cancelled && exists) {
          navigate('/dashboard');
          return;
        }
      } catch { /* ignore */ }
      if (!cancelled) setChecking(false);
    })();
    return () => { cancelled = true; };
  }, [connected, publicKey, sdk, navigate]);

  const updateField = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.title.trim()) {
      toast({ title: 'Required Fields', description: 'Full name and professional title are required.', variant: 'destructive' });
      return;
    }
    if (!sdk) {
      toast({ title: 'Error', description: 'Wallet not fully connected. Please reconnect.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const result = await sdk.createProfile({
        fullName: form.fullName.trim(),
        title: form.title.trim(),
        bio: form.bio.trim(),
        location: form.location.trim(),
        website: form.website.trim(),
        github: form.github.trim(),
        linkedin: form.linkedin.trim(),
        imageUrl: form.imageUrl.trim(),
      });

      if (!result.success) {
        throw new Error(result.error || 'Transaction failed');
      }

      // Cache locally so dashboard loads instantly
      cacheProfile({
        fullName: form.fullName.trim(),
        title: form.title.trim(),
        bio: form.bio.trim(),
        location: form.location.trim(),
        website: form.website.trim(),
        github: form.github.trim(),
        linkedin: form.linkedin.trim(),
        imageUrl: form.imageUrl.trim(),
        walletAddress,
        createdAt: Date.now(),
      });

      toast({
        title: 'Profile Created On-Chain',
        description: `Tx: ${result.data!.signature.slice(0, 16)}...`,
      });
      navigate('/dashboard');
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to create profile', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  if (!connected) {
    return (
      <PageLayout>
        <div className="container mx-auto px-4 py-24 text-center">
          <Shield className="h-12 w-12 text-sol-purple mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-2">Connect Your Wallet</h1>
          <p className="text-sm text-muted-foreground mb-6">Connect a Solana wallet to create your profile</p>
          <WalletMultiButton />
        </div>
      </PageLayout>
    );
  }

  if (checking) {
    return (
      <PageLayout>
        <div className="container mx-auto px-4 py-24 text-center">
          <div className="h-8 w-8 rounded-full border-2 border-sol-purple border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground mt-4">Checking on-chain profile...</p>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div className="container mx-auto px-4 py-10 md:py-16 max-w-2xl">
        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Create Your Profile</h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Build your on-chain professional identity. This data will be stored on Solana Devnet.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="sol-card p-5 md:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <User className="h-4 w-4 text-sol-purple" />
              Basic Information
              <span className="text-xs text-destructive">*Required</span>
            </h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Full Name *</label>
                <input type="text" value={form.fullName} onChange={e => updateField('fullName', e.target.value)} placeholder="John Doe" className="sol-input w-full px-3.5 py-2.5 text-sm" required />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Professional Title *</label>
                <input type="text" value={form.title} onChange={e => updateField('title', e.target.value)} placeholder="Full-Stack Developer" className="sol-input w-full px-3.5 py-2.5 text-sm" required />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Bio</label>
                <textarea value={form.bio} onChange={e => updateField('bio', e.target.value)} placeholder="Tell the world about your professional journey..." rows={3} className="sol-input w-full px-3.5 py-2.5 text-sm resize-none" />
              </div>
            </div>
          </div>

          <div className="sol-card p-5 md:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <FileText className="h-4 w-4 text-sol-blue" />
              Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Location</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <input type="text" value={form.location} onChange={e => updateField('location', e.target.value)} placeholder="San Francisco, CA" className="sol-input w-full pl-9 pr-3.5 py-2.5 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Website</label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <input type="url" value={form.website} onChange={e => updateField('website', e.target.value)} placeholder="https://yoursite.com" className="sol-input w-full pl-9 pr-3.5 py-2.5 text-sm" />
                </div>
              </div>
            </div>
          </div>

          <div className="sol-card p-5 md:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Globe className="h-4 w-4 text-sol-green" />
              Social Links
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">GitHub Username</label>
                <div className="relative">
                  <Github className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <input type="text" value={form.github} onChange={e => updateField('github', e.target.value)} placeholder="yourusername" className="sol-input w-full pl-9 pr-3.5 py-2.5 text-sm" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">LinkedIn Username</label>
                <div className="relative">
                  <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <input type="text" value={form.linkedin} onChange={e => updateField('linkedin', e.target.value)} placeholder="yourusername" className="sol-input w-full pl-9 pr-3.5 py-2.5 text-sm" />
                </div>
              </div>
            </div>
          </div>

          <div className="sol-card p-5 md:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-sol-purple" />
              Profile Image
            </h2>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Image URL</label>
              <input type="url" value={form.imageUrl} onChange={e => updateField('imageUrl', e.target.value)} placeholder="https://example.com/your-photo.jpg" className="sol-input w-full px-3.5 py-2.5 text-sm" />
            </div>
            {form.imageUrl && (
              <div className="flex items-center gap-3">
                <img src={form.imageUrl} alt="Preview" className="h-12 w-12 rounded-lg object-cover border border-border" />
                <span className="text-xs text-muted-foreground">Preview</span>
              </div>
            )}
          </div>

          <button type="submit" disabled={loading} className="sol-btn-primary w-full py-3 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing &amp; storing on Solana...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Create Profile On-Chain
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-muted-foreground">
            This sends a real transaction to Solana Devnet. Make sure you have some Devnet SOL.
          </p>
        </form>
      </div>
    </PageLayout>
  );
};

export default CreateProfile;
