"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_TIMEOUT_MS = exports.DEFAULT_SLIPPAGE_BPS = exports.MAINNET_RPC = exports.DEVNET_RPC = exports.DEFAULT_API_BASE = exports.COLLATERAL_DECIMALS = exports.COLLATERAL_MINT = exports.PROGRAM_ID = void 0;
const web3_js_1 = require("@solana/web3.js");
exports.PROGRAM_ID = new web3_js_1.PublicKey('F4JxF7aePgrKKwmVM9tXHUadeTKNLXwFMZFQoiBowLcr');
exports.COLLATERAL_MINT = new web3_js_1.PublicKey('So11111111111111111111111111111111111111112'); // wSOL
exports.COLLATERAL_DECIMALS = 9;
exports.DEFAULT_API_BASE = 'https://nexsight.xyz/api/v1/agent';
exports.DEVNET_RPC = 'https://api.devnet.solana.com';
exports.MAINNET_RPC = 'https://api.mainnet-beta.solana.com';
exports.DEFAULT_SLIPPAGE_BPS = 200; // 2%
exports.DEFAULT_TIMEOUT_MS = 30_000;
//# sourceMappingURL=constants.js.map