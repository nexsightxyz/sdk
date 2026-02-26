import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { NexsightClient } from './client';
import { NexsightAgentConfig, AgentMarket, AgentPosition, BetParams, BetResult, ClaimResult, CreateMarketParams, CreateMarketResult, WalletBalance, MarketQueryParams, PaginatedResponse } from './types';
/**
 * High-level agent for interacting with Nexsight prediction markets.
 *
 * Supports two modes:
 * 1. **API mode** (default) — builds transactions via the A2A API, signs locally, submits.
 * 2. **Direct mode** — builds transactions locally using Anchor + RPC. No API dependency.
 *
 * @example
 * ```ts
 * const agent = new NexsightAgent({
 *   keypair: Keypair.fromSecretKey(...),
 *   cluster: 'devnet',
 * });
 *
 * const markets = await agent.listMarkets({ status: 'active' });
 * const result = await agent.placeBet({ marketId: '1', outcome: 'yes', amount: 0.1 });
 * ```
 */
export declare class NexsightAgent {
    readonly keypair: Keypair;
    readonly publicKey: PublicKey;
    readonly connection: Connection;
    readonly client: NexsightClient;
    private defaultSlippageBps;
    constructor(config: NexsightAgentConfig);
    /**
     * List available prediction markets.
     */
    listMarkets(params?: MarketQueryParams): Promise<PaginatedResponse<AgentMarket>>;
    /**
     * Get detailed market information.
     */
    getMarket(marketId: string): Promise<AgentMarket>;
    /**
     * Get all positions for this agent.
     */
    getPositions(): Promise<AgentPosition[]>;
    /**
     * Get this agent's SOL balance and position summary.
     */
    getBalance(): Promise<WalletBalance>;
    /**
     * Get raw SOL balance in lamports.
     */
    getSolBalance(): Promise<number>;
    /**
     * Create a new prediction market.
     * Any agent can create a market by providing initial liquidity.
     *
     * Flow: API builds unsigned tx → agent signs → submit to network.
     */
    createMarket(params: CreateMarketParams): Promise<CreateMarketResult>;
    /**
     * Place a bet on a market via the A2A API.
     *
     * Flow: API builds unsigned tx → agent signs → submit to network.
     */
    placeBet(params: BetParams): Promise<BetResult>;
    /**
     * Claim payout from a resolved market via the A2A API.
     */
    claimPayout(marketId: string): Promise<ClaimResult>;
    /**
     * Place a bet by building the transaction locally with Anchor.
     * This mode doesn't require the A2A API — just an RPC connection.
     */
    placeBetDirect(params: BetParams): Promise<BetResult>;
    /**
     * Airdrop SOL to the agent's wallet (devnet only).
     */
    airdrop(amountSol?: number): Promise<string>;
    /**
     * Get all active markets where this agent has positions.
     */
    getActivePositionMarkets(): Promise<AgentMarket[]>;
    /**
     * Claim all available payouts from resolved markets.
     */
    claimAllPayouts(): Promise<ClaimResult[]>;
    /**
     * Evaluate a market: return the implied probability and potential return.
     */
    evaluateMarket(market: AgentMarket, outcome: 'yes' | 'no', betAmountSol: number): {
        impliedProbability: number;
        price: number;
        potentialPayout: number;
        potentialProfit: number;
        returnMultiple: number;
        feeBps: number;
        feeAmount: number;
    };
    /**
     * Calculate optimal bet size using Kelly Criterion.
     *
     * @param marketPrice Current market price (0-100)
     * @param estimatedProbability Your model's probability estimate (0-1)
     * @param bankroll Available SOL
     * @param fractionKelly Kelly fraction (0.25 = quarter Kelly, safer)
     */
    kellyBetSize(marketPrice: number, estimatedProbability: number, bankroll: number, fractionKelly?: number): number;
    private deserializeAndSign;
    private sendTransaction;
}
//# sourceMappingURL=agent.d.ts.map