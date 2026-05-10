import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useWallet } from '@solana/wallet-adapter-react';
import { Shield, Menu, X } from 'lucide-react';
import { useSolCredSDK } from '@/hooks/useSolCred';
import { truncateAddress } from '@/lib/constants';

const Navbar: React.FC = () => {
  const { publicKey, connected } = useWallet();
  const sdk = useSolCredSDK();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [profileExists, setProfileExists] = React.useState(false);

  const walletAddress = publicKey?.toBase58() || '';

  // Check on-chain profile existence
  React.useEffect(() => {
    if (!connected || !publicKey || !sdk) {
      setProfileExists(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const exists = await sdk.profileExists(publicKey);
        if (!cancelled) setProfileExists(exists);
      } catch {
        if (!cancelled) setProfileExists(false);
      }
    })();
    return () => { cancelled = true; };
  }, [connected, publicKey, sdk]);

  const navLinks = React.useMemo(() => {
    const links = [{ to: '/', label: 'Home' }];
    if (connected && profileExists) {
      links.push({ to: '/dashboard', label: 'Dashboard' });
      links.push({ to: `/profile/${walletAddress}`, label: 'My Profile' });
    } else if (connected) {
      links.push({ to: '/create-profile', label: 'Create Profile' });
    }
    return links;
  }, [connected, profileExists, walletAddress]);

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-primary">
            <Shield className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-lg font-bold tracking-tight sol-gradient-text-purple">SolCred</span>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {navLinks.map(link => (
            <Link
              key={link.to}
              to={link.to}
              className={`px-3.5 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive(link.to)
                  ? 'text-foreground bg-secondary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {connected && walletAddress && (
            <span className="hidden lg:inline-flex text-xs font-mono text-muted-foreground bg-secondary px-2.5 py-1.5 rounded-md">
              {truncateAddress(walletAddress, 6)}
            </span>
          )}
          <WalletMultiButton />
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-background/95 backdrop-blur-xl">
          <div className="container mx-auto px-4 py-3 space-y-1">
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isActive(link.to)
                    ? 'text-foreground bg-secondary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
