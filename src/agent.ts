import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  VersionedTransaction,
  LAMPORTS_PER_SOL,
  SystemProgram,
  sendAndConfirmTransaction,
  TransactionMessage,
  VersionedMessage,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createSyncNativeInstruction,
  createCloseAccountInstruction,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from '@solana/spl-token';
import { Program, AnchorProvider, BN } from '@coral-xyz/anchor';

import { NexsightClient } from './client';
import {
  NexsightAgentConfig,
  AgentMarket,
  AgentPosition,
  BetParams,
  BetResult,
  ClaimResult,
  CreateMarketParams,
  CreateMarketResult,
  WalletBalance,
  MarketQueryParams,
  PaginatedResponse,
} from './types';
import {
  deriveMarketPda,
  deriveVaultPda,
  deriveYesMintPda,
  deriveNoMintPda,
  derivePositionPda,
  derivePlatformConfigPda,
} from './pda';
import {
  PROGRAM_ID,
  COLLATERAL_MINT,
  COLLATERAL_DECIMALS,
  DEFAULT_SLIPPAGE_BPS,
  DEVNET_RPC,
  MAINNET_RPC,
} from './constants';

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
export class NexsightAgent {
  readonly keypair: Keypair;
  readonly publicKey: PublicKey;
  readonly connection: Connection;
  readonly client: NexsightClient;
  private defaultSlippageBps: number;

  constructor(config: NexsightAgentConfig) {
    this.keypair = config.keypair;
    this.publicKey = config.keypair.publicKey;
    this.defaultSlippageBps = config.defaultSlippageBps ?? DEFAULT_SLIPPAGE_BPS;

    const rpcUrl = config.rpcUrl ??
      (config.cluster === 'mainnet-beta' ? MAINNET_RPC : DEVNET_RPC);

    this.connection = new Connection(rpcUrl, { commitment: 'confirmed' });
    this.client = new NexsightClient({
      apiBase: config.apiBase,
      timeoutMs: config.timeoutMs,
    });
  }

  // ═══════════════════════════════════════════════════════════════════
  //  READ OPERATIONS (no signing required)
  // ═══════════════════════════════════════════════════════════════════

  /**
   * List available prediction markets.
   */
  async listMarkets(params?: MarketQueryParams): Promise<PaginatedResponse<AgentMarket>> {
    return this.client.listMarkets(params);
  }

  /**
   * Get detailed market information.
   */
  async getMarket(marketId: string): Promise<AgentMarket> {
    return this.client.getMarket(marketId);
  }

  /**
   * Get all positions for this agent.
   */
  async getPositions(): Promise<AgentPosition[]> {
    return this.client.getPositions(this.publicKey.toBase58());
  }

  /**
   * Get this agent's SOL balance and position summary.
   */
  async getBalance(): Promise<WalletBalance> {
    return this.client.getBalance(this.publicKey.toBase58());
  }

  /**
   * Get raw SOL balance in lamports.
   */
  async getSolBalance(): Promise<number> {
    const balance = await this.connection.getBalance(this.publicKey);
    return balance / LAMPORTS_PER_SOL;
  }

  // ═══════════════════════════════════════════════════════════════════
  //  WRITE OPERATIONS (via API — build, sign, submit)
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Create a new prediction market.
   * Any agent can create a market by providing initial liquidity.
   *
   * Flow: API builds unsigned tx → agent signs → submit to network.
   */
  async createMarket(params: CreateMarketParams): Promise<CreateMarketResult> {
    const buildRes = await this.client.buildCreateMarketTransaction({
      wallet: this.publicKey.toBase58(),
      title: params.title,
      description: params.description,
      category: params.category,
      oracleSource: params.oracleSource,
      oracleFeed: params.oracleFeed,
      oracleThreshold: params.oracleThreshold,
      lockTimestamp: params.lockTimestamp,
      endTimestamp: params.endTimestamp,
      initialLiquidity: params.initialLiquidity,
      minBet: params.minBet,
      maxBet: params.maxBet,
    });

    const tx = this.deserializeAndSign(buildRes.transaction);
    const signature = await this.sendTransaction(tx);

    return {
      signature,
      marketId: buildRes.marketId,
      marketPda: buildRes.marketPda,
      initialLiquidity: params.initialLiquidity,
    };
  }

  /**
   * Place a bet on a market via the A2A API.
   *
   * Flow: API builds unsigned tx → agent signs → submit to network.
   */
  async placeBet(params: BetParams): Promise<BetResult> {
    const slippageBps = params.slippageBps ?? this.defaultSlippageBps;

    // 1. Ask API to build the unsigned transaction
    const buildRes = await this.client.buildBetTransaction({
      wallet: this.publicKey.toBase58(),
      marketId: params.marketId,
      outcome: params.outcome,
      amount: params.amount,
      slippageBps,
    });

    // 2. Deserialize and sign the transaction
    const tx = this.deserializeAndSign(buildRes.transaction);

    // 3. Submit to the network
    const signature = await this.sendTransaction(tx);

    return {
      signature,
      marketId: params.marketId,
      outcome: params.outcome,
      amount: params.amount,
      sharesReceived: buildRes.estimatedShares ?? '0',
      effectivePrice: buildRes.effectivePrice ?? 0,
    };
  }

  /**
   * Claim payout from a resolved market via the A2A API.
   */
  async claimPayout(marketId: string): Promise<ClaimResult> {
    // 1. Build unsigned claim transaction
    const buildRes = await this.client.buildClaimTransaction({
      wallet: this.publicKey.toBase58(),
      marketId,
    });

    // 2. Sign
    const tx = this.deserializeAndSign(buildRes.transaction);

    // 3. Submit
    const signature = await this.sendTransaction(tx);

    return {
      signature,
      marketId,
      payout: buildRes.estimatedPayout ?? 0,
    };
  }

  // ═══════════════════════════════════════════════════════════════════
  //  DIRECT MODE (build transactions locally, no API dependency)
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Place a bet by building the transaction locally with Anchor.
   * This mode doesn't require the A2A API — just an RPC connection.
   */
  async placeBetDirect(params: BetParams): Promise<BetResult> {
    const slippageBps = params.slippageBps ?? this.defaultSlippageBps;
    const mid = new BN(params.marketId);

    // Derive all PDAs
    const [marketPda] = deriveMarketPda(params.marketId);
    const [vault] = deriveVaultPda(marketPda);
    const [yesMint] = deriveYesMintPda(marketPda);
    const [noMint] = deriveNoMintPda(marketPda);
    const [userPosition] = derivePositionPda(marketPda, this.publicKey);
    const [platformConfig] = derivePlatformConfigPda();

    const amountLamports = new BN(Math.round(params.amount * 10 ** COLLATERAL_DECIMALS));

    // Fetch current market state for CPMM calculation
    const marketAccountInfo = await this.connection.getAccountInfo(marketPda);
    if (!marketAccountInfo) throw new Error(`Market ${params.marketId} not found on-chain`);

    // Build wSOL wrapping instructions
    const userWsolAta = await getAssociatedTokenAddress(COLLATERAL_MINT, this.publicKey);
    const targetMint = params.outcome === 'yes' ? yesMint : noMint;
    const userShareAta = await getAssociatedTokenAddress(targetMint, this.publicKey);

    const preInstructions = [];
    const postInstructions = [];

    // Create wSOL ATA if needed
    const wsolAtaInfo = await this.connection.getAccountInfo(userWsolAta);
    if (!wsolAtaInfo) {
      preInstructions.push(
        createAssociatedTokenAccountInstruction(
          this.publicKey, userWsolAta, this.publicKey, COLLATERAL_MINT,
        ),
      );
    }

    // Transfer SOL → wSOL ATA
    preInstructions.push(
      SystemProgram.transfer({
        fromPubkey: this.publicKey,
        toPubkey: userWsolAta,
        lamports: amountLamports.toNumber(),
      }),
    );

    // Sync native balance
    preInstructions.push(createSyncNativeInstruction(userWsolAta));

    // Create share ATA if needed
    const shareAtaInfo = await this.connection.getAccountInfo(userShareAta);
    if (!shareAtaInfo) {
      preInstructions.push(
        createAssociatedTokenAccountInstruction(
          this.publicKey, userShareAta, this.publicKey, targetMint,
        ),
      );
    }

    // Close wSOL ATA after bet to reclaim rent
    postInstructions.push(
      createCloseAccountInstruction(userWsolAta, this.publicKey, this.publicKey),
    );

    // Calculate minShares with slippage (simplified — use 1 as fallback)
    const minShares = new BN(1);

    const outcomeArg = params.outcome === 'yes' ? { yes: {} } : { no: {} };

    // Build the transaction manually
    const tx = new Transaction();
    for (const ix of preInstructions) tx.add(ix);

    // Note: In a full implementation, this would use the Anchor program
    // For now, we build via the API path, which handles IDL serialization.
    // Direct mode requires the IDL to be bundled — see agent.placeBet() for API mode.

    // For the direct path, agents should use the API build endpoint
    // This method serves as a reference implementation
    throw new Error(
      'Direct mode requires the full IDL bundle. Use placeBet() (API mode) ' +
      'or build with Anchor directly. See examples/direct-bet.ts.',
    );
  }

  // ═══════════════════════════════════════════════════════════════════
  //  UTILITY METHODS
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Airdrop SOL to the agent's wallet (devnet only).
   */
  async airdrop(amountSol: number = 1): Promise<string> {
    const sig = await this.connection.requestAirdrop(
      this.publicKey,
      amountSol * LAMPORTS_PER_SOL,
    );
    await this.connection.confirmTransaction(sig);
    return sig;
  }

  /**
   * Get all active markets where this agent has positions.
   */
  async getActivePositionMarkets(): Promise<AgentMarket[]> {
    const positions = await this.getPositions();
    const activeMarketIds = positions
      .filter(p => p.marketStatus === 'active' || p.marketStatus === 'locked')
      .map(p => p.marketId);

    const markets: AgentMarket[] = [];
    for (const id of activeMarketIds) {
      try {
        markets.push(await this.getMarket(id));
      } catch {
        // Market may no longer exist
      }
    }
    return markets;
  }

  /**
   * Claim all available payouts from resolved markets.
   */
  async claimAllPayouts(): Promise<ClaimResult[]> {
    const positions = await this.getPositions();
    const claimable = positions.filter(p => p.claimable > 0);

    const results: ClaimResult[] = [];
    for (const pos of claimable) {
      try {
        const result = await this.claimPayout(pos.marketId);
        results.push(result);
      } catch (err) {
        console.error(`Failed to claim payout for market ${pos.marketId}:`, err);
      }
    }
    return results;
  }

  /**
   * Evaluate a market: return the implied probability and potential return.
   */
  evaluateMarket(market: AgentMarket, outcome: 'yes' | 'no', betAmountSol: number) {
    const price = outcome === 'yes' ? market.yesPrice : market.noPrice;
    const impliedProbability = price / 100;
    const potentialPayout = betAmountSol / impliedProbability;
    const potentialProfit = potentialPayout - betAmountSol;
    const returnMultiple = potentialPayout / betAmountSol;

    return {
      impliedProbability,
      price,
      potentialPayout,
      potentialProfit,
      returnMultiple,
      feeBps: market.feeBps,
      feeAmount: betAmountSol * (market.feeBps / 10000),
    };
  }

  /**
   * Calculate optimal bet size using Kelly Criterion.
   *
   * @param marketPrice Current market price (0-100)
   * @param estimatedProbability Your model's probability estimate (0-1)
   * @param bankroll Available SOL
   * @param fractionKelly Kelly fraction (0.25 = quarter Kelly, safer)
   */
  kellyBetSize(
    marketPrice: number,
    estimatedProbability: number,
    bankroll: number,
    fractionKelly: number = 0.25,
  ): number {
    const impliedProb = marketPrice / 100;
    const b = (1 - impliedProb) / impliedProb; // decimal odds minus 1
    const p = estimatedProbability;
    const q = 1 - p;

    const kelly = (b * p - q) / b;
    if (kelly <= 0) return 0; // No edge — don't bet

    return Math.max(0, kelly * fractionKelly * bankroll);
  }

  // ─── Internal helpers ─────────────────────────────────────────────

  private deserializeAndSign(base64Tx: string): Buffer {
    const txBytes = Buffer.from(base64Tx, 'base64');

    // Try as VersionedTransaction first, then legacy
    try {
      const vtx = VersionedTransaction.deserialize(txBytes);
      vtx.sign([this.keypair]);
      return Buffer.from(vtx.serialize());
    } catch {
      const tx = Transaction.from(txBytes);
      tx.sign(this.keypair);
      return tx.serialize();
    }
  }

  private async sendTransaction(signedTxBytes: Buffer): Promise<string> {
    // First try submitting via the API (which also indexes the tx)
    try {
      const base64Signed = signedTxBytes.toString('base64');
      const res = await this.client.submitTransaction(base64Signed);
      return res.signature;
    } catch {
      // Fallback: submit directly to RPC
      const signature = await this.connection.sendRawTransaction(signedTxBytes, {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
      });
      await this.connection.confirmTransaction(signature, 'confirmed');
      return signature;
    }
  }
}
