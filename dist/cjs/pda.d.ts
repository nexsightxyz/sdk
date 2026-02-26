import { PublicKey } from '@solana/web3.js';
/**
 * Derive the Market PDA from a market ID.
 */
export declare function deriveMarketPda(marketId: number | string): [PublicKey, number];
/**
 * Derive the Vault PDA from a market pubkey.
 */
export declare function deriveVaultPda(marketPubkey: PublicKey): [PublicKey, number];
/**
 * Derive the YES Mint PDA from a market pubkey.
 */
export declare function deriveYesMintPda(marketPubkey: PublicKey): [PublicKey, number];
/**
 * Derive the NO Mint PDA from a market pubkey.
 */
export declare function deriveNoMintPda(marketPubkey: PublicKey): [PublicKey, number];
/**
 * Derive the UserPosition PDA.
 */
export declare function derivePositionPda(marketPubkey: PublicKey, userPubkey: PublicKey): [PublicKey, number];
/**
 * Derive the PlatformConfig PDA.
 */
export declare function derivePlatformConfigPda(): [PublicKey, number];
//# sourceMappingURL=pda.d.ts.map