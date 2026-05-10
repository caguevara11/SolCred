import { useMemo } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { AnchorProvider } from '@coral-xyz/anchor';
import { SolCredSDK } from '@/lib/solcredSDK';

/**
 * Hook that provides an instance of SolCredSDK
 * Returns null if wallet is not connected
 */
export function useSolCredSDK(): SolCredSDK | null {
  const { connection } = useConnection();
  const { publicKey, signTransaction, signAllTransactions } = useWallet();

  const provider = useMemo(() => {
    if (!publicKey || !signTransaction || !signAllTransactions) return null;
    return new AnchorProvider(
      connection,
      { publicKey, signTransaction, signAllTransactions } as any,
      { commitment: 'confirmed' }
    );
  }, [connection, publicKey, signTransaction, signAllTransactions]);

  const sdk = useMemo(() => {
    if (!provider) return null;
    return new SolCredSDK(provider);
  }, [provider]);

  return sdk;
}

/**
 * Hook that provides a read-only SDK instance (no wallet needed)
 * Used for public profile and verification pages
 */
export function useSolCredReadOnly(): SolCredSDK | null {
  const { connection } = useConnection();

  const sdk = useMemo(() => {
    try {
      // Create a minimal provider for read-only operations
      const provider = {
        connection,
        publicKey: null,
      } as any;
      return new SolCredSDK(provider);
    } catch {
      return null;
    }
  }, [connection]);

  return sdk;
}
