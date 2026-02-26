import { PublicKey } from '@solana/web3.js';
import BN from 'bn.js';
import { PROGRAM_ID } from './constants';

/**
 * Derive the Market PDA from a market ID.
 */
export function deriveMarketPda(marketId: number | string): [PublicKey, number] {
  const mid = new BN(marketId);
  return PublicKey.findProgramAddressSync(
    [Buffer.from('market'), mid.toArrayLike(Buffer, 'le', 8)],
    PROGRAM_ID,
  );
}

/**
 * Derive the Vault PDA from a market pubkey.
 */
export function deriveVaultPda(marketPubkey: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('vault'), marketPubkey.toBuffer()],
    PROGRAM_ID,
  );
}

/**
 * Derive the YES Mint PDA from a market pubkey.
 */
export function deriveYesMintPda(marketPubkey: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('yes_mint'), marketPubkey.toBuffer()],
    PROGRAM_ID,
  );
}

/**
 * Derive the NO Mint PDA from a market pubkey.
 */
export function deriveNoMintPda(marketPubkey: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('no_mint'), marketPubkey.toBuffer()],
    PROGRAM_ID,
  );
}

/**
 * Derive the UserPosition PDA.
 */
export function derivePositionPda(marketPubkey: PublicKey, userPubkey: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('position'), marketPubkey.toBuffer(), userPubkey.toBuffer()],
    PROGRAM_ID,
  );
}

/**
 * Derive the PlatformConfig PDA.
 */
export function derivePlatformConfigPda(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('platform_config')],
    PROGRAM_ID,
  );
}
