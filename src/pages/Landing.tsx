import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  Shield, ShieldCheck, UserCheck, ArrowRight, ChevronRight,
  Fingerprint, Globe, Lock, Layers, Award
} from 'lucide-react';
import PageLayout from '@/components/PageLayout';
import { useSolCredSDK } from '@/hooks/useSolCred';
import { DEMO_WALLET } from '@/lib/demoData';

const Landing: React.FC = () => {
  const { connected, publicKey } = useWallet();
  const navigate = useNavigate();
  const sdk = useSolCredSDK();
  const walletAddress = publicKey?.toBase58() || '';
  const [hasOnChainProfile, setHasOnChainProfile] = useState(false);

  useEffect(() => {
    if (!connected || !publicKey || !sdk) {
      setHasOnChainProfile(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const exists = await sdk.profileExists(publicKey);
        if (!cancelled) setHasOnChainProfile(exists);
      } catch {
        if (!cancelled) setHasOnChainProfile(false);
      }
    })();
    return () => { cancelled = true; };
  }, [connected, publicKey, sdk]);

  const handleGetStarted = () => {
    if (!connected) return;
    if (hasOnChainProfile) {
      navigate('/dashboard');
    } else {
      navigate('/create-profile');
    }
  };

  return (
    <PageLayout>
      {/* Hero */}
      <section className="relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-[radial-gradient(ellipse_at_center,hsl(263_70%_58%/0.08)_0%,transparent_70%)]" />
          <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-[radial-gradient(ellipse_at_center,hsl(160_84%_44%/0.05)_0%,transparent_70%)]" />
        </div>

        <div className="container mx-auto px-4 pt-20 pb-20 md:pt-32 md:pb-28 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 sol-badge-purple mb-6 text-xs">
              <Shield className="h-3.5 w-3.5" />
              Powered by Solana
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1]">
              <span className="text-foreground">Your Professional</span>
              <br />
              <span className="sol-gradient-text">Credentials, On-Chain</span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
              Build a verifiable professional profile stored on Solana. Add credentials, share your profile, 
              and let anyone verify your achievements instantly.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              {connected ? (
                <button
                  onClick={handleGetStarted}
                  className="sol-btn-primary px-6 py-3 text-sm inline-flex items-center gap-2 w-full sm:w-auto justify-center"
                >
                  {hasOnChainProfile ? 'Go to Dashboard' : 'Create Your Profile'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <WalletMultiButton />
              )}
              <Link
                to={`/profile/${DEMO_WALLET}`}
                className="sol-btn-secondary px-6 py-3 text-sm inline-flex items-center gap-2 w-full sm:w-auto justify-center"
              >
                View Demo Profile
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-border">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">How It Works</h2>
            <p className="text-sm text-muted-foreground mt-2">Four steps to your verifiable professional identity</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 max-w-5xl mx-auto">
            {[
              { icon: UserCheck, title: 'Connect Wallet', desc: 'Connect your Solana wallet to authenticate your identity', step: '01' },
              { icon: Fingerprint, title: 'Create Profile', desc: 'Build your professional profile with your details and links', step: '02' },
              { icon: Award, title: 'Add Credentials', desc: 'Add certifications, courses, hackathons, and more', step: '03' },
              { icon: ShieldCheck, title: 'Share & Verify', desc: 'Share your profile link and let anyone verify your credentials', step: '04' },
            ].map((item) => (
              <div key={item.step} className="sol-card p-5 group">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sol-purple/10 border border-sol-purple/20 group-hover:bg-sol-purple/15 transition-colors">
                    <item.icon className="h-4.5 w-4.5 text-sol-purple-glow" />
                  </div>
                  <span className="text-xs font-mono text-muted-foreground">{item.step}</span>
                </div>
                <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border bg-secondary/30">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Why SolCred</h2>
            <p className="text-sm text-muted-foreground mt-2">Professional credentials built for the decentralized web</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 max-w-4xl mx-auto">
            {[
              { icon: Lock, title: 'Tamper-Proof', desc: 'Credentials are stored on Solana blockchain, making them immutable and permanently verifiable.' },
              { icon: Globe, title: 'Publicly Verifiable', desc: 'Anyone can verify your credentials using a simple link. No account required for verification.' },
              { icon: Layers, title: 'Wallet-Native', desc: 'Your Solana wallet is your identity. One wallet, one profile, fully decentralized ownership.' },
            ].map((item) => (
              <div key={item.title} className="sol-card p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary mb-4">
                  <item.icon className="h-5 w-5 text-primary-foreground" />
                </div>
                <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Credential Types */}
      <section className="border-t border-border">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">Supported Credentials</h2>
            <p className="text-sm text-muted-foreground mt-2">Add any type of professional achievement</p>
          </div>

          <div className="flex flex-wrap justify-center gap-2 max-w-3xl mx-auto">
            {[
              'Certification', 'Course', 'Hackathon', 'Degree', 'Workshop',
              'Bootcamp', 'Project', 'Award', 'Experience', 'Skill',
            ].map((label) => (
              <span key={label} className="sol-badge-purple text-xs px-3 py-1.5">
                {label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border">
        <div className="container mx-auto px-4 py-16 md:py-20">
          <div className="sol-card p-8 md:p-12 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(263_70%_58%/0.06)_0%,transparent_60%)] pointer-events-none" />
            <div className="relative z-10">
              <h2 className="text-xl md:text-2xl font-bold text-foreground">
                Start Building Your On-Chain Reputation
              </h2>
              <p className="text-sm text-muted-foreground mt-3 max-w-lg mx-auto">
                Connect your Solana wallet and create your verifiable professional profile in minutes.
              </p>
              <div className="mt-6 flex justify-center">
                {connected ? (
                  <button
                    onClick={handleGetStarted}
                    className="sol-btn-primary px-6 py-3 text-sm inline-flex items-center gap-2"
                  >
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <WalletMultiButton />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PageLayout>
  );
};

export default Landing;