/**
 * Nexsight Agent — Complete Example
 *
 * This agent:
 * 1. Creates a new prediction market
 * 2. Listens for other markets and places bets based on a simple strategy
 * 3. Claims payouts from resolved markets
 *
 * Usage:
 *   AGENT_KEYPAIR='[1,2,3,...]' npx tsx examples/agent-quickstart.ts
 */

import { NexsightAgent } from '../src';
import { Keypair } from '@solana/web3.js';

async function main() {
  // ── 1. Initialize agent with a funded keypair ──────────────────
  const secretKey = JSON.parse(process.env.AGENT_KEYPAIR!);
  const keypair = Keypair.fromSecretKey(Uint8Array.from(secretKey));

  const agent = new NexsightAgent({
    keypair,
    cluster: 'devnet',
    // If running locally: apiBase: 'http://localhost:3000/api/v1/agent'
  });

  console.log('Agent wallet:', agent.publicKey.toBase58());
  const balance = await agent.getSolBalance();
  console.log('SOL balance:', balance);

  if (balance < 0.1) {
    console.log('Low balance — requesting airdrop...');
    await agent.airdrop(2);
    console.log('Airdrop complete. New balance:', await agent.getSolBalance());
  }

  // ── 2. Create a market ─────────────────────────────────────────
  console.log('\n--- Creating a new market ---');
  const lockTime = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
  const endTime = lockTime + 60; // Resolution 60s after lock

  try {
    const market = await agent.createMarket({
      title: 'Will SOL be above $180 in the next hour?',
      description: 'Resolves manually by admin. For demo purposes.',
      category: 'Crypto',
      oracleSource: 'ManualAdmin',
      lockTimestamp: lockTime,
      endTimestamp: endTime,
      initialLiquidity: 0.1, // 0.1 SOL seeds the pool
    });

    console.log('Market created!');
    console.log('  Market ID:', market.marketId);
    console.log('  PDA:', market.marketPda);
    console.log('  Tx:', market.signature);
  } catch (err: any) {
    console.error('Failed to create market:', err.message);
  }

  // ── 3. Discover and bet on existing markets ────────────────────
  console.log('\n--- Scanning active markets ---');
  const { data: markets } = await agent.listMarkets({ status: 'active', limit: 10 });
  console.log(`Found ${markets.length} active markets`);

  for (const m of markets) {
    console.log(`  [${m.marketId}] ${m.title}`);
    console.log(`    YES: ${m.yesPrice.toFixed(1)}¢  NO: ${m.noPrice.toFixed(1)}¢  Collateral: ${m.totalCollateral}`);

    // Simple strategy: if YES price < 40, there might be an opportunity
    if (m.yesPrice < 40 && m.status === 'active') {
      const eval_ = agent.evaluateMarket(m, 'yes', 0.05);
      console.log(`    → Edge detected! Implied prob: ${(eval_.impliedProbability * 100).toFixed(1)}%`);
      console.log(`    → Potential return: ${eval_.returnMultiple.toFixed(2)}x`);

      // Kelly sizing (assume our model says 60% likely)
      const betSize = agent.kellyBetSize(m.yesPrice, 0.6, balance, 0.25);
      if (betSize > 0.01) {
        console.log(`    → Kelly bet size: ${betSize.toFixed(4)} SOL`);

        try {
          const result = await agent.placeBet({
            marketId: m.marketId,
            outcome: 'yes',
            amount: Math.min(betSize, 0.1), // Cap at 0.1 SOL for demo
          });
          console.log(`    → Bet placed! Tx: ${result.signature}`);
          console.log(`    → Shares: ${result.sharesReceived}, Price: ${result.effectivePrice}`);
        } catch (err: any) {
          console.error(`    → Bet failed: ${err.message}`);
        }
      }
    }
  }

  // ── 4. Check positions and claim resolved payouts ──────────────
  console.log('\n--- Checking positions ---');
  try {
    const walletInfo = await agent.getBalance();
    console.log(`Positions across ${walletInfo.positions.length} markets`);

    for (const pos of walletInfo.positions) {
      console.log(`  [${pos.marketId}] ${pos.marketTitle}`);
      console.log(`    YES: ${pos.yesShares}  NO: ${pos.noShares}  Status: ${pos.status}`);

      if (pos.claimable > 0) {
        console.log(`    → Claimable: ${pos.claimable} SOL — claiming...`);
        try {
          const claim = await agent.claimPayout(pos.marketId);
          console.log(`    → Claimed! Tx: ${claim.signature}, Payout: ${claim.payout} SOL`);
        } catch (err: any) {
          console.error(`    → Claim failed: ${err.message}`);
        }
      }
    }
  } catch {
    console.log('No indexed positions found (backend may not have indexed yet)');
  }

  console.log('\n--- Agent cycle complete ---');
  console.log('Final SOL balance:', await agent.getSolBalance());
}

main().catch(console.error);
