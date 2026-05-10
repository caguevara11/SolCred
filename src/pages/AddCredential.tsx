import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  Shield, Award, Building, Calendar, Link2, ImageIcon,
  Loader2, CheckCircle2, ArrowLeft
} from 'lucide-react';
import PageLayout from '@/components/PageLayout';
import { CREDENTIAL_TYPES, CredentialType, generateCredentialId, generateVerificationHash } from '@/lib/constants';
import { useSolCredSDK } from '@/hooks/useSolCred';
import { cacheCredential } from '@/lib/solcredStore';
import { useToast } from '@/hooks/use-toast';

const AddCredential: React.FC = () => {
  const { connected, publicKey } = useWallet();
  const navigate = useNavigate();
  const { toast } = useToast();
  const sdk = useSolCredSDK();
  const walletAddress = publicKey?.toBase58() || '';

  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [form, setForm] = useState({
    name: '',
    credentialType: 'Certification' as CredentialType,
    issuer: '',
    description: '',
    issueDate: '',
    expirationDate: '',
    evidenceUrl: '',
    imageUrl: '',
  });

  // Check on-chain profile exists before allowing credential creation
  useEffect(() => {
    if (!connected || !publicKey || !sdk) {
      setChecking(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const exists = await sdk.profileExists(publicKey);
        if (!cancelled && !exists) {
          navigate('/create-profile');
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
    if (!form.name.trim() || !form.issuer.trim() || !form.issueDate) {
      toast({ title: 'Required Fields', description: 'Name, issuer, and issue date are required.', variant: 'destructive' });
      return;
    }
    if (!sdk) {
      toast({ title: 'Error', description: 'Wallet not fully connected. Please reconnect.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const credentialId = generateCredentialId();
      const verificationHash = generateVerificationHash({
        name: form.name,
        issuer: form.issuer,
        ownerWallet: walletAddress,
        issueDate: form.issueDate,
      });

      const result = await sdk.createCredential({
        credentialId,
        name: form.name.trim(),
        credentialType: form.credentialType,
        issuer: form.issuer.trim(),
        description: form.description.trim(),
        issueDate: form.issueDate,
        expirationDate: form.expirationDate || '',
        evidenceUrl: form.evidenceUrl.trim(),
        imageUrl: form.imageUrl.trim(),
        verificationHash,
      });

      if (!result.success) {
        throw new Error(result.error || 'Transaction failed');
      }

      // Cache locally so dashboard shows immediately
      cacheCredential({
        id: credentialId,
        name: form.name.trim(),
        credentialType: form.credentialType,
        issuer: form.issuer.trim(),
        description: form.description.trim(),
        issueDate: form.issueDate,
        expirationDate: form.expirationDate || '',
        evidenceUrl: form.evidenceUrl.trim(),
        imageUrl: form.imageUrl.trim(),
        ownerWallet: walletAddress,
        verificationHash,
        transactionSignature: result.data!.signature,
        createdAt: Date.now(),
      });

      toast({
        title: 'Credential Stored On-Chain',
        description: `"${form.name}" saved. Tx: ${result.data!.signature.slice(0, 16)}...`,
      });
      navigate('/dashboard');
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to add credential', variant: 'destructive' });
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
          <p className="text-sm text-muted-foreground mb-6">Connect a Solana wallet to add credentials</p>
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
        <button onClick={() => navigate('/dashboard')} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Add Credential</h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Store a new professional credential on Solana Devnet.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="sol-card p-5 md:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Award className="h-4 w-4 text-sol-purple" />
              Credential Information
              <span className="text-xs text-destructive">*Required</span>
            </h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Credential Name *</label>
                <input type="text" value={form.name} onChange={e => updateField('name', e.target.value)} placeholder="Solana Developer Certification" className="sol-input w-full px-3.5 py-2.5 text-sm" required />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Credential Type *</label>
                <select value={form.credentialType} onChange={e => updateField('credentialType', e.target.value)} className="sol-input w-full px-3.5 py-2.5 text-sm appearance-none cursor-pointer">
                  {CREDENTIAL_TYPES.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Description</label>
                <textarea value={form.description} onChange={e => updateField('description', e.target.value)} placeholder="Describe what this credential represents..." rows={3} className="sol-input w-full px-3.5 py-2.5 text-sm resize-none" />
              </div>
            </div>
          </div>

          <div className="sol-card p-5 md:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Building className="h-4 w-4 text-sol-blue" />
              Issuer Details
            </h2>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Issuer / Organization *</label>
              <input type="text" value={form.issuer} onChange={e => updateField('issuer', e.target.value)} placeholder="Solana Foundation" className="sol-input w-full px-3.5 py-2.5 text-sm" required />
            </div>
          </div>

          <div className="sol-card p-5 md:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Calendar className="h-4 w-4 text-sol-green" />
              Dates
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Issue Date *</label>
                <input type="date" value={form.issueDate} onChange={e => updateField('issueDate', e.target.value)} className="sol-input w-full px-3.5 py-2.5 text-sm" required />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Expiration Date (Optional)</label>
                <input type="date" value={form.expirationDate} onChange={e => updateField('expirationDate', e.target.value)} className="sol-input w-full px-3.5 py-2.5 text-sm" />
              </div>
            </div>
          </div>

          <div className="sol-card p-5 md:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Link2 className="h-4 w-4 text-sol-purple" />
              Evidence &amp; Media
            </h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Evidence URL</label>
                <input type="url" value={form.evidenceUrl} onChange={e => updateField('evidenceUrl', e.target.value)} placeholder="https://certificate.example.com/verify/abc123" className="sol-input w-full px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Credential Image URL</label>
                <input type="url" value={form.imageUrl} onChange={e => updateField('imageUrl', e.target.value)} placeholder="https://example.com/cert-image.jpg" className="sol-input w-full px-3.5 py-2.5 text-sm" />
              </div>
            </div>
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
                Add Credential On-Chain
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-muted-foreground">
            This sends a real transaction to Solana Devnet. Make sure you have Devnet SOL.
          </p>
        </form>
      </div>
    </PageLayout>
  );
};

export default AddCredential;
