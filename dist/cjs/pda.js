"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deriveMarketPda = deriveMarketPda;
exports.deriveVaultPda = deriveVaultPda;
exports.deriveYesMintPda = deriveYesMintPda;
exports.deriveNoMintPda = deriveNoMintPda;
exports.derivePositionPda = derivePositionPda;
exports.derivePlatformConfigPda = derivePlatformConfigPda;
const web3_js_1 = require("@solana/web3.js");
const bn_js_1 = __importDefault(require("bn.js"));
const constants_1 = require("./constants");
/**
 * Derive the Market PDA from a market ID.
 */
function deriveMarketPda(marketId) {
    const mid = new bn_js_1.default(marketId);
    return web3_js_1.PublicKey.findProgramAddressSync([Buffer.from('market'), mid.toArrayLike(Buffer, 'le', 8)], constants_1.PROGRAM_ID);
}
/**
 * Derive the Vault PDA from a market pubkey.
 */
function deriveVaultPda(marketPubkey) {
    return web3_js_1.PublicKey.findProgramAddressSync([Buffer.from('vault'), marketPubkey.toBuffer()], constants_1.PROGRAM_ID);
}
/**
 * Derive the YES Mint PDA from a market pubkey.
 */
function deriveYesMintPda(marketPubkey) {
    return web3_js_1.PublicKey.findProgramAddressSync([Buffer.from('yes_mint'), marketPubkey.toBuffer()], constants_1.PROGRAM_ID);
}
/**
 * Derive the NO Mint PDA from a market pubkey.
 */
function deriveNoMintPda(marketPubkey) {
    return web3_js_1.PublicKey.findProgramAddressSync([Buffer.from('no_mint'), marketPubkey.toBuffer()], constants_1.PROGRAM_ID);
}
/**
 * Derive the UserPosition PDA.
 */
function derivePositionPda(marketPubkey, userPubkey) {
    return web3_js_1.PublicKey.findProgramAddressSync([Buffer.from('position'), marketPubkey.toBuffer(), userPubkey.toBuffer()], constants_1.PROGRAM_ID);
}
/**
 * Derive the PlatformConfig PDA.
 */
function derivePlatformConfigPda() {
    return web3_js_1.PublicKey.findProgramAddressSync([Buffer.from('platform_config')], constants_1.PROGRAM_ID);
}
//# sourceMappingURL=pda.js.map