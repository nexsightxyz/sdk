import { DEFAULT_API_BASE, DEFAULT_TIMEOUT_MS } from './constants';
/**
 * HTTP client for the Nexsight A2A API.
 * Stateless — no wallet or signing required.
 * Used by NexsightAgent internally, but also usable standalone for read-only queries.
 */
export class NexsightClient {
    baseUrl;
    timeoutMs;
    constructor(options) {
        this.baseUrl = (options?.apiBase ?? DEFAULT_API_BASE).replace(/\/$/, '');
        this.timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    }
    // ─── Markets ──────────────────────────────────────────────────────
    /**
     * List prediction markets with optional filters.
     */
    async listMarkets(params) {
        const qs = new URLSearchParams();
        if (params?.status)
            qs.set('status', params.status);
        if (params?.category)
            qs.set('category', params.category);
        if (params?.limit)
            qs.set('limit', String(params.limit));
        if (params?.page)
            qs.set('page', String(params.page));
        return this.get(`/markets?${qs}`);
    }
    /**
     * Get detailed info about a single market.
     */
    async getMarket(marketId) {
        const res = await this.get(`/markets/${marketId}`);
        return res.data;
    }
    // ─── Positions & Balance ──────────────────────────────────────────
    /**
     * Get all positions for a wallet.
     */
    async getPositions(wallet) {
        const res = await this.get(`/positions?wallet=${wallet}`);
        return res.data;
    }
    /**
     * Get wallet SOL balance and position summary.
     */
    async getBalance(wallet) {
        const res = await this.get(`/balance/${wallet}`);
        return res.data;
    }
    // ─── Transaction Building ─────────────────────────────────────────
    /**
     * Build an unsigned create market transaction (permissionless).
     */
    async buildCreateMarketTransaction(params) {
        return this.post('/markets/create', params);
    }
    /**
     * Build an unsigned bet transaction.
     */
    async buildBetTransaction(params) {
        return this.post('/bet/build', params);
    }
    /**
     * Build an unsigned claim payout transaction.
     */
    async buildClaimTransaction(params) {
        return this.post('/claim/build', params);
    }
    /**
     * Submit a signed transaction to the network.
     */
    async submitTransaction(signedTransaction) {
        return this.post('/tx/submit', { signedTransaction });
    }
    // ─── HTTP primitives ──────────────────────────────────────────────
    async get(path) {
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
            return res.json();
        }
        finally {
            clearTimeout(timeout);
        }
    }
    async post(path, body) {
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
            return res.json();
        }
        finally {
            clearTimeout(timeout);
        }
    }
}
/**
 * Error thrown by the Nexsight API.
 */
export class NexsightApiError extends Error {
    statusCode;
    body;
    path;
    constructor(statusCode, body, path) {
        super(`Nexsight API error ${statusCode} at ${path}: ${body}`);
        this.statusCode = statusCode;
        this.body = body;
        this.path = path;
        this.name = 'NexsightApiError';
    }
}
//# sourceMappingURL=client.js.map