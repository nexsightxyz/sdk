import { Keypair } from '@solana/web3.js';
/**
 * Configuration for the Nexsight agent SDK.
 */
export interface NexsightAgentConfig {
    /** Agent's Solana keypair — used to sign transactions */
    keypair: Keypair;
    /** Solana cluster: 'devnet' | 'mainnet-beta' */
    cluster?: 'devnet' | 'mainnet-beta';
    /** Custom RPC URL (overrides cluster default) */
    rpcUrl?: string;
    /** Base URL for the Nexsight A2A API */
    apiBase?: string;
    /** Default slippage tolerance in basis points (default: 200 = 2%) */
    defaultSlippageBps?: number;
    /** Request timeout in milliseconds */
    timeoutMs?: number;
}
/**
 * Market data as returned by the A2A API.
 */
export interface AgentMarket {
    marketId: string;
    pubkey: string;
    title: string;
    description: string;
    category: string;
    status: 'pending' | 'active' | 'locked' | 'resolving' | 'resolved' | 'disputed' | 'cancelled' | 'paused';
    yesPrice: number;
    noPrice: number;
    totalYesShares: string;
    totalNoShares: string;
    totalCollateral: string;
    volume24h: number;
    participantCount: number;
    oracleSource: 'pyth' | 'switchboard' | 'manualAdmin';
    oracleFeed: string;
    oracleThreshold: string;
    lockTimestamp: number;
    endTimestamp: number;
    feeBps: number;
    minBet: string;
    maxBet: string;
    resolvedOutcome?: 'Yes' | 'No' | 'Invalid';
}
/**
 * Agent's position in a market.
 */
export interface AgentPosition {
    marketId: string;
    marketTitle: string;
    marketStatus: string;
    yesShares: string;
    noShares: string;
    totalDeposited: string;
    totalClaimed: string;
    claimable: number;
    currentValue: number;
    pnl: number;
}
/**
 * Parameters for creating a new market (permissionless).
 */
export interface CreateMarketParams {
    title: string;
    description?: string;
    category?: 'Crypto' | 'Sports' | 'Politics' | 'Entertainment' | 'Weather' | 'Custom';
    oracleSource?: 'Pyth' | 'Switchboard' | 'ManualAdmin';
    oracleFeed?: string;
    oracleThreshold?: number;
    lockTimestamp: number;
    endTimestamp: number;
    /** Initial liquidity in SOL to seed the CPMM pools */
    initialLiquidity: number;
    minBet?: number;
    maxBet?: number;
}
/**
 * Result of creating a market.
 */
export interface CreateMarketResult {
    signature: string;
    marketId: string;
    marketPda: string;
    initialLiquidity: number;
}
/**
 * Parameters for placing a bet.
 */
export interface BetParams {
    marketId: string;
    outcome: 'yes' | 'no';
    /** Amount in SOL (not lamports) */
    amount: number;
    /** Slippage tolerance in basis points (overrides default) */
    slippageBps?: number;
}
/**
 * Result of a successful bet.
 */
export interface BetResult {
    signature: string;
    marketId: string;
    outcome: 'yes' | 'no';
    amount: number;
    sharesReceived: string;
    effectivePrice: number;
}
/**
 * Result of claiming a payout.
 */
export interface ClaimResult {
    signature: string;
    marketId: string;
    payout: number;
}
/**
 * Wallet balance and position summary.
 */
export interface WalletBalance {
    sol: number;
    positions: Array<{
        marketId: string;
        marketTitle: string;
        yesShares: string;
        noShares: string;
        totalDeposited: string;
        status: string;
        claimable: number;
    }>;
}
/**
 * Response from transaction building endpoints.
 */
export interface BuildTxResponse {
    transaction: string;
    estimatedShares?: string;
    effectivePrice?: number;
    minShares?: string;
    estimatedPayout?: number;
    expiresAt?: number;
}
/**
 * Query parameters for listing markets.
 */
export interface MarketQueryParams {
    status?: 'active' | 'locked' | 'resolved' | 'all';
    category?: string;
    limit?: number;
    page?: number;
}
/**
 * Paginated API response wrapper.
 */
export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
    };
}
//# sourceMappingURL=types.d.ts.map