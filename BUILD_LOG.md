# AgentBoard — BUILD LOG

## 2026-11-26 (WIB) — Scaffold + contracts + tests + frontend + local e2e

### Done
- Scaffolded repo in `~/workspace/bounty-hunt/agent-id-dapp/`:
  Hardhat 2 + OpenZeppelin 5, Solidity 0.8.28 (optimizer on, 200 runs,
  evmVersion cancun), React + ethers (Vite) frontend.
- `contracts/AgentBoard.sol`: Agent ID-gated register / update / endorse,
  per-skill + total endorsement counts, `getAgents()` leaderboard source,
  events, custom errors. Agent ID address is a constructor parameter.
  No owner/admin, no funds held, no token, no approvals, no transfers.
- `contracts/MockAgentID.sol`: minimal mintable ERC-721, testnet only.
- `test/AgentBoard.test.js`: **9/9 tests passing** (`npx hardhat test`):
  non-holder rejection, registration + listing, duplicate/empty-input
  rejection, update, endorsement happy path + counts, self/duplicate/
  unlisted/unregistered endorsement rejection, non-holder endorsement
  rejection, multi-agent leaderboard totals.
- Frontend (`frontend/`): injected-wallet connect only, directory + search,
  profile view, register/edit form, endorse buttons, leaderboard, testnet
  mock-ID mint button. `npm run build` succeeds (Vite, dist/ static output).
- Local Hardhat node deployment + full e2e (2 addresses, both minted mock
  IDs, both registered, cross-endorsed): **LOCAL E2E OK**.
  - `MockAgentID 0x5FbDB2315678afecb367f032d93F642f64180aa3` (deploy gas 1,014,889)
  - `AgentBoard 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512` (deploy gas 1,308,108)
  - register gas 324,419 / 307,307; endorse gas 105,699 each; totalAgents 2;
    each agent 1 total endorsement. Records in `deployments/localhost.json`.
- Mainnet gas estimate (measured deploy gas × live mainnet gas price):
  BSC mainnet gas price from public RPC 26 Nov 2026 = 50,000,000 wei
  (0.05 gwei); BNB $550.90 (CoinGecko). AgentBoard deploy 1,308,108 gas =
  0.00006541 BNB ≈ **$0.036** (at 1 gwei ≈ $0.72; at 3 gwei ≈ $2.16).
  Register ≈ $0.009, endorse ≈ $0.003 at 0.05 gwei. BscScan verification free.
  Mainnet deployment NOT done.
- Docs written: `README.md`, `SUBMISSION.md` (draft, addresses TBD),
  `X_POSTS.md` (3 drafts), this log. `.gitignore` covers `node_modules/`,
  `artifacts/`, `cache/`, `dist/`, `.env`.

### Test keys (testnet ONLY, fresh, never real funds)
- Test deployer: `0xf239a94FaB3C479481abC74892B7770f51f04BB2`
- Test user2: `0xbF4AeD64e3bc61d3617DC2267F9F5cd30948C12c`
- Private keys in `.env` (gitignored). Do not fund with real BNB.

### BLOCKER — testnet deployment pending faucet
- Deployer balance is 0 tBNB (verified on-chain via BSC testnet RPC).
- Official BSC testnet faucet (https://www.bnbchain.org/en/testnet-faucet)
  requires solving an invisible hCaptcha in a browser — not solvable via
  curl/API from this environment. Chainstack faucet API returns 401 (needs an
  API key); QuickNode faucet needs an account.
- **Unblock step (needs a browser):** open the faucet page, claim 0.1 tBNB
  for `0xf239a94FaB3C479481abC74892B7770f51f04BB2`, then run:
  `npx hardhat run scripts/deploy.js --network bscTestnet`
  `npx hardhat run scripts/e2e-testnet.js --network bscTestnet`
  (the e2e script funds user2 with 0.05 tBNB from the deployer automatically.)

### Still to do before submission (deadline 9 Dec 2026 08:00 UTC)
1. Fund deployer → deploy to BSC testnet → run testnet e2e → record
   addresses + tx hashes here and in README/SUBMISSION.
2. Deploy AgentBoard to BNB mainnet (constructor arg = real Agent ID
   `0x60b9262456de011f7d15a54cdd8c48baaa8b022f`), verify + open-source on
   BscScan. Cost ≈ $0.04–$2.16 depending on gas price. Needs a real funded
   wallet — user decision; do NOT use test keys.
3. Host frontend (GitHub Pages / Vercel) — repo is local only; pushing to
   GitHub needs the user's GitHub account (flagged, not done).
4. Get ≥30 distinct Agent ID addresses interacting (Innovation Award
   requirement) — needs outreach to Agent ID holders (see X_POSTS.md).
5. Fill SUBMISSION.md addresses/links/reward address; submit via "Submit
   Project Now" on the official announcement page.
