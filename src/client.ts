import {
  AgentMarket,
  AgentPosition,
  WalletBalance,
  BuildTxResponse,
  MarketQueryParams,
  PaginatedResponse,
} from './types';
import { DEFAULT_API_BASE, DEFAULT_TIMEOUT_MS } from './constants';

/**
 * HTTP client for the Nexsight A2A API.
 * Stateless — no wallet or signing required.
 * Used by NexsightAgent internally, but also usable standalone for read-only queries.
 */
export class NexsightClient {
  private baseUrl: string;
  private timeoutMs: number;

  constructor(options?: { apiBase?: string; timeoutMs?: number }) {
    this.baseUrl = (options?.apiBase ?? DEFAULT_API_BASE).replace(/\/$/, '');
    this.timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  // ─── Markets ──────────────────────────────────────────────────────

  /**
   * List prediction markets with optional filters.
   */
  async listMarkets(params?: MarketQueryParams): Promise<PaginatedResponse<AgentMarket>> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.category) qs.set('category', params.category);
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.page) qs.set('page', String(params.page));

    return this.get<PaginatedResponse<AgentMarket>>(`/markets?${qs}`);
  }

  /**
   * Get detailed info about a single market.
   */
  async getMarket(marketId: string): Promise<AgentMarket> {
    const res = await this.get<{ data: AgentMarket }>(`/markets/${marketId}`);
    return res.data;
  }

  // ─── Positions & Balance ──────────────────────────────────────────

  /**
   * Get all positions for a wallet.
   */
  async getPositions(wallet: string): Promise<AgentPosition[]> {
    const res = await this.get<{ data: AgentPosition[] }>(`/positions?wallet=${wallet}`);
    return res.data;
  }

  /**
   * Get wallet SOL balance and position summary.
   */
  async getBalance(wallet: string): Promise<WalletBalance> {
    const res = await this.get<{ data: WalletBalance }>(`/balance/${wallet}`);
    return res.data;
  }

  // ─── Transaction Building ─────────────────────────────────────────

  /**
   * Build an unsigned create market transaction (permissionless).
   */
  async buildCreateMarketTransaction(params: {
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
  }): Promise<BuildTxResponse & { marketId: string; marketPda: string }> {
    return this.post('/markets/create', params);
  }

  /**
   * Build an unsigned bet transaction.
   */
  async buildBetTransaction(params: {
    wallet: string;
    marketId: string;
    outcome: 'yes' | 'no';
    amount: number;
    slippageBps?: number;
  }): Promise<BuildTxResponse> {
    return this.post<BuildTxResponse>('/bet/build', params);
  }

  /**
   * Build an unsigned claim payout transaction.
   */
  async buildClaimTransaction(params: {
    wallet: string;
    marketId: string;
  }): Promise<BuildTxResponse> {
    return this.post<BuildTxResponse>('/claim/build', params);
  }

  /**
   * Submit a signed transaction to the network.
   */
  async submitTransaction(signedTransaction: string): Promise<{ signature: string; status: string }> {
    return this.post('/tx/submit', { signedTransaction });
  }

  // ─── HTTP primitives ──────────────────────────────────────────────

  private async get<T>(path: string): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const res = await fetch(`${this.baseUrl}${path}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: controller.signal,
      });

      if (!res.ok) {
        const body = await res.text();
        throw new NexsightApiError(res.status, body, path);
      }

      return res.json() as Promise<T>;
    } finally {
      clearTimeout(timeout);
    }
  }

  private async post<T>(path: string, body: unknown): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const res = await fetch(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!res.ok) {
        const responseBody = await res.text();
        throw new NexsightApiError(res.status, responseBody, path);
      }

      return res.json() as Promise<T>;
    } finally {
      clearTimeout(timeout);
    }
  }
}

/**
 * Error thrown by the Nexsight API.
 */
export class NexsightApiError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly body: string,
    public readonly path: string,
  ) {
    super(`Nexsight API error ${statusCode} at ${path}: ${body}`);
    this.name = 'NexsightApiError';
  }
}
