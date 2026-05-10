import React from 'react';
import { Shield } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="border-t border-border bg-background/50">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-primary">
              <Shield className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-sm font-semibold sol-gradient-text-purple">SolCred</span>
          </div>
          <p className="text-xs text-muted-foreground text-center">
            Verifiable professional credentials powered by Solana. Built on-chain for trust and transparency.
          </p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span>Devnet</span>
            <span className="h-1 w-1 rounded-full bg-sol-green" />
            <span>Solana</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
