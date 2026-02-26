import { AgentMarket, AgentPosition, WalletBalance, BuildTxResponse, MarketQueryParams, PaginatedResponse } from './types';
/**
 * HTTP client for the Nexsight A2A API.
 * Stateless — no wallet or signing required.
 * Used by NexsightAgent internally, but also usable standalone for read-only queries.
 */
export declare class NexsightClient {
    private baseUrl;
    private timeoutMs;
    constructor(options?: {
        apiBase?: string;
        timeoutMs?: number;
    });
    /**
     * List prediction markets with optional filters.
     */
    listMarkets(params?: MarketQueryParams): Promise<PaginatedResponse<AgentMarket>>;
    /**
     * Get detailed info about a single market.
     */
    getMarket(marketId: string): Promise<AgentMarket>;
    /**
     * Get all positions for a wallet.
     */
    getPositions(wallet: string): Promise<AgentPosition[]>;
    /**
     * Get wallet SOL balance and position summary.
     */
    getBalance(wallet: string): Promise<WalletBalance>;
    /**
     * Build an unsigned create market transaction (permissionless).
     */
    buildCreateMarketTransaction(params: {
        wallet: string;
        title: string;
        description?: string;
        category?: string;
        oracleSource?: string;
        oracleFeed?: string;
        oracleThreshold?: number;
        lockTimestamp: number;
        endTimestamp: number;
        initialLiquidity: number;
        minBet?: number;
        maxBet?: number;
    }): Promise<BuildTxResponse & {
        marketId: string;
        marketPda: string;
    }>;
    /**
     * Build an unsigned bet transaction.
     */
    buildBetTransaction(params: {
        wallet: string;
        marketId: string;
        outcome: 'yes' | 'no';
        amount: number;
        slippageBps?: number;
    }): Promise<BuildTxResponse>;
    /**
     * Build an unsigned claim payout transaction.
     */
    buildClaimTransaction(params: {
        wallet: string;
        marketId: string;
    }): Promise<BuildTxResponse>;
    /**
     * Submit a signed transaction to the network.
     */
    submitTransaction(signedTransaction: string): Promise<{
        signature: string;
        status: string;
    }>;
    private get;
    private post;
}
/**
 * Error thrown by the Nexsight API.
 */
export declare class NexsightApiError extends Error {
    readonly statusCode: number;
    readonly body: string;
    readonly path: string;
    constructor(statusCode: number, body: string, path: string);
}
//# sourceMappingURL=client.d.ts.map