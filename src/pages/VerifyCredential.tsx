import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useConnection } from '@solana/wallet-adapter-react';
import { PublicKey } from '@solana/web3.js';
import { AnchorProvider, Program } from '@coral-xyz/anchor';
import {
  ShieldCheck, ShieldX, ArrowLeft, ExternalLink, Clock, User,
  Hash, FileSignature, CheckCircle2, XCircle, Copy, CheckCheck
} from 'lucide-react';
import PageLayout from '@/components/PageLayout';
import { getCredentialByIdFromCache, cacheCredential } from '@/lib/solcredStore';
import { CredentialData, CREDENTIAL_TYPE_COLORS, formatDate } from '@/lib/constants';
import IDL from '@/idl/workspace.json';

interface VerifyResult {
  valid: boolean;
  credential: CredentialData | null;
  message: string;
  source: 'chain' | 'cache';
}

const VerifyCredential: React.FC = () => {
  const { credentialId } = useParams<{ credentialId: string }>();
  const { connection } = useConnection();
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedField, setCopiedField] = useState('');

  useEffect(() => {
    if (!credentialId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        // Create a read-only provider with a dummy signer
        const dummyKey = PublicKey.default;
        const readProvider = new AnchorProvider(
          connection,
          { publicKey: dummyKey, signTransaction: async (tx: any) => tx, signAllTransactions: async (txs: any) => txs } as any,
          { commitment: 'confirmed' }
        );
        const program = new Program(IDL as any, readProvider);

        // We need to scan all credential accounts to find the one with this credentialId
        const allCreds = await program.account.credential.all();
        const match = allCreds.find(
          (c: any) => c.account.credentialId === credentialId
        );

        if (cancelled) return;

        if (match) {
          const acc = match.account as any;
          const cred: CredentialData = {
            id: acc.credentialId || '',
            name: acc.name || '',
            credentialType: acc.credentialType || 'Certification',
            issuer: acc.issuer || '',
            description: acc.description || '',
            issueDate: acc.issueDate || '',
            expirationDate: acc.expirationDate || '',
            evidenceUrl: acc.evidenceUrl || '',
            imageUrl: acc.imageUrl || '',
            ownerWallet: acc.owner?.toString() || '',
            verificationHash: acc.verificationHash || '',
            transactionSignature: match.publicKey.toString(),
            createdAt: typeof acc.createdAt?.toNumber === 'function'
              ? acc.createdAt.toNumber() * 1000
              : Date.now(),
          };

          cacheCredential(cred);

          // Verify: exists on-chain = valid (unless expired)
          let valid = true;
          let message = 'Credential verified on Solana blockchain';
          if (cred.expirationDate) {
            const expDate = new Date(cred.expirationDate);
            if (expDate < new Date()) {
              valid = false;
              message = 'Credential has expired';
            }
          }

          setResult({ valid, credential: cred, message, source: 'chain' });
        } else {
          // Not found on-chain -- check local cache as fallback
          const cached = getCredentialByIdFromCache(credentialId);
          if (cached) {
            let valid = !!(cached.verificationHash && cached.transactionSignature && cached.ownerWallet);
            let message = valid ? 'Credential found in local cache (not yet verified on-chain)' : 'Credential data integrity check failed';
            if (valid && cached.expirationDate) {
              const expDate = new Date(cached.expirationDate);
              if (expDate < new Date()) {
                valid = false;
                message = 'Credential has expired';
              }
            }
            setResult({ valid, credential: cached, message, source: 'cache' });
          } else {
            setResult({ valid: false, credential: null, message: 'Credential not found on-chain', source: 'chain' });
          }
        }
      } catch (err) {
        if (cancelled) return;
        console.error('Verification error:', err);
        // Fallback to cache
        const cached = getCredentialByIdFromCache(credentialId);
        if (cached) {
          setResult({
            valid: true,
            credential: cached,
            message: 'On-chain verification unavailable, showing cached data',
            source: 'cache'
          });
        } else {
          setResult({ valid: false, credential: null, message: 'Unable to verify credential', source: 'cache' });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [credentialId, connection]);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(''), 2000);
  };

  if (loading) {
    return (
      <PageLayout>
        <div className="container mx-auto px-4 py-24 text-center max-w-md">
          <div className="sol-card p-8">
            <div className="h-12 w-12 rounded-full border-2 border-sol-purple border-t-transparent animate-spin mx-auto mb-4" />
            <h2 className="text-lg font-bold text-foreground mb-1">Verifying Credential</h2>
            <p className="text-xs text-muted-foreground">Checking Solana blockchain...</p>
            <p className="font-mono text-xs text-muted-foreground mt-3 bg-secondary px-3 py-1.5 rounded-md inline-block">
              {credentialId}
            </p>
          </div>
        </div>
      </PageLayout>
    );
  }

  if (!result || !result.credential) {
    return (
      <PageLayout>
        <div className="container mx-auto px-4 py-24 text-center max-w-md">
          <div className="sol-card p-8">
            <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-lg font-bold text-foreground mb-2">Credential Not Found</h2>
            <p className="text-sm text-muted-foreground mb-4">
              {result?.message || 'No credential exists with this ID on the Solana blockchain.'}
            </p>
            <p className="font-mono text-xs text-muted-foreground mb-6 bg-secondary px-3 py-2 rounded-md break-all">
              ID: {credentialId}
            </p>
            <Link to="/" className="sol-btn-secondary px-4 py-2 text-sm inline-flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </div>
        </div>
      </PageLayout>
    );
  }

  const { valid, credential, message, source } = result;
  const colors = CREDENTIAL_TYPE_COLORS[credential.credentialType] || CREDENTIAL_TYPE_COLORS['Certification'];
  const isExpired = credential.expirationDate && new Date(credential.expirationDate) < new Date();

  return (
    <PageLayout>
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-2xl">
        <Link to={`/profile/${credential.ownerWallet}`} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          View Owner Profile
        </Link>

        {/* Verification Status */}
        <div className={`sol-card p-6 md:p-8 mb-6 border-l-4 ${valid ? 'border-l-sol-green' : 'border-l-destructive'}`}>
          <div className="flex items-start gap-4">
            <div className={`flex-shrink-0 flex h-14 w-14 items-center justify-center rounded-xl ${valid ? 'bg-sol-green/12' : 'bg-destructive/12'}`}>
              {valid ? <ShieldCheck className="h-7 w-7 text-sol-green" /> : <ShieldX className="h-7 w-7 text-destructive" />}
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground">
                {valid ? 'Credential Verified' : 'Verification Failed'}
              </h1>
              <p className={`text-sm mt-1 ${valid ? 'text-sol-green-glow' : 'text-destructive'}`}>{message}</p>
              <div className="flex items-center gap-2 mt-3">
                <span className={`sol-badge text-xs ${valid ? 'sol-badge-green' : 'bg-destructive/15 text-destructive border border-destructive/25'}`}>
                  {valid ? 'VALID' : 'INVALID'}
                </span>
                <span className={`text-xs ${source === 'chain' ? 'text-sol-green-glow' : 'text-muted-foreground'}`}>
                  {source === 'chain' ? 'Verified on Solana Devnet' : 'Local cache only'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Credential Details */}
        <div className="sol-card p-5 md:p-6 mb-4">
          <div className="flex items-start gap-3 mb-5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${colors.bg} ${colors.border} border flex-shrink-0`}>
              <CheckCircle2 className={`h-5 w-5 ${colors.text}`} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-foreground">{credential.name}</h2>
              <p className="text-sm text-muted-foreground">{credential.issuer}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            <span className={`sol-badge ${colors.bg} ${colors.text} ${colors.border} border`}>{credential.credentialType}</span>
            {isExpired && <span className="sol-badge bg-destructive/15 text-destructive border border-destructive/25">Expired</span>}
          </div>

          {credential.description && <p className="text-sm text-muted-foreground leading-relaxed mb-5">{credential.description}</p>}

          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Issue Date</span>
              <span className="text-xs text-foreground font-medium">{formatDate(credential.issueDate)}</span>
            </div>
            {credential.expirationDate && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Expiration</span>
                <span className={`text-xs font-medium ${isExpired ? 'text-destructive' : 'text-foreground'}`}>{formatDate(credential.expirationDate)}</span>
              </div>
            )}
            {credential.evidenceUrl && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5"><ExternalLink className="h-3.5 w-3.5" /> Evidence</span>
                <a href={credential.evidenceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-sol-blue-glow hover:underline truncate max-w-[60%]">{credential.evidenceUrl}</a>
              </div>
            )}
          </div>
        </div>

        {/* On-Chain Verification Data */}
        <div className="sol-card p-5 md:p-6">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">On-Chain Verification Data</h3>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5"><Hash className="h-3.5 w-3.5" /> Credential ID</span>
                <button onClick={() => copyToClipboard(credential.id, 'id')} className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  {copiedField === 'id' ? <CheckCheck className="h-3 w-3 text-sol-green" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
              <code className="sol-hash block bg-secondary/50 px-3 py-2 rounded-md">{credential.id}</code>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> Owner Wallet</span>
                <button onClick={() => copyToClipboard(credential.ownerWallet, 'wallet')} className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  {copiedField === 'wallet' ? <CheckCheck className="h-3 w-3 text-sol-green" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
              <code className="sol-hash block bg-secondary/50 px-3 py-2 rounded-md">{credential.ownerWallet}</code>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5"><Hash className="h-3.5 w-3.5" /> Verification Hash</span>
                <button onClick={() => copyToClipboard(credential.verificationHash, 'hash')} className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  {copiedField === 'hash' ? <CheckCheck className="h-3 w-3 text-sol-green" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
              <code className="sol-hash block bg-secondary/50 px-3 py-2 rounded-md">{credential.verificationHash}</code>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5"><FileSignature className="h-3.5 w-3.5" /> Transaction / Account</span>
                <button onClick={() => copyToClipboard(credential.transactionSignature, 'tx')} className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  {copiedField === 'tx' ? <CheckCheck className="h-3 w-3 text-sol-green" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
              <code className="sol-hash block bg-secondary/50 px-3 py-2 rounded-md">{credential.transactionSignature}</code>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-border">
            <a
              href={`https://explorer.solana.com/address/${credential.transactionSignature}?cluster=devnet`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-sol-blue-glow hover:underline inline-flex items-center gap-1.5"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View on Solana Explorer
            </a>
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default VerifyCredential;
