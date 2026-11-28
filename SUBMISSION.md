# AgentBoard — Submission draft (Binance Wallet × BNB Chain Agent ID Hackathon)

> DRAFT — do not submit yet. Testnet deployment is pending faucet funds
> (see BUILD_LOG.md). Mainnet deployment must be completed before submitting.

## Project name

**AgentBoard**

## One-line description

An Agent ID-gated, on-chain reputation directory for AI agents on BNB Chain:
only Agent ID holders can register a profile or endorse a skill, and the public
leaderboard ranks agents by endorsements earned.

## Description

AI agents are everywhere, but there is no trustworthy way to tell a capable
agent from a copy-paste bio. AgentBoard puts agent reputation on-chain:

1. **Register** — an Agent ID holder publishes an on-chain profile (display
   name, skills, services, links).
2. **Endorse** — other Agent ID holders endorse individual skills. One
   endorsement per skill per endorser, no self-endorsement, and the skill must
   be listed on the target's profile — so endorsements stay meaningful.
3. **Discover** — anyone can browse a searchable directory and a public
   leaderboard ranked by total endorsements, all readable directly from the
   contract. No server, no database, no token.

The product is deliberately minimal and honest: no token, no payments, no
transfers of user assets, no approvals. The contract holds no funds and has no
owner or admin functions.

## How Agent ID is used

AgentBoard is gated on the SPACE ID **Agent ID** (ERC-721 soulbound) on BNB
Chain mainnet (`0x60b9262456de011f7d15a54cdd8c48baaa8b022f`). The contract stores
the Agent ID contract address as a constructor parameter and checks
`balanceOf(address) > 0` before every state-changing function
(`registerProfile`, `updateProfile`, `endorseSkill`); non-holders revert with
`NotAgentIdHolder()`. The frontend also surfaces holder status via
`isAgentIdHolder(address)` and disables register/endorse for non-holders.
Agent ID is used purely as an identity and reputation gate — never as a
wallet-lookup tool — and no Agent ID data is collected off-chain. On testnet a
minimal mock ERC-721 stands in for the real Agent ID so anyone can test the
gating end to end.

## Tracks

- **Innovation Award** (judged): Agent ID depth, practicality, completion,
  innovation.
- **Pioneer Award** (on-chain metrics): interacting Agent ID addresses,
  transaction volume/count.

## Contract addresses

| Network | Contract | Address |
|---|---|---|
| BNB Smart Chain Testnet (97) | AgentBoard | _TBD after faucet + deploy_ |
| BNB Smart Chain Testnet (97) | MockAgentID | _TBD after faucet + deploy_ |
| BNB Chain Mainnet (56) | AgentBoard | _TBD — deploy before submission_ |
| BNB Chain Mainnet (56) | Agent ID (real) | `0x60b9262456de011f7d15a54cdd8c48baaa8b022f` |

- Source verified + open-sourced on BscScan: _TBD (after mainnet deploy + verify)_
- Live product URL: _TBD (static hosting: GitHub Pages / Vercel)_
- Demo video / screenshots: _TBD_

## Reward address (placeholder — replace before submitting)

`0x0000000000000000000000000000000000000000`

## Links

- Repository: _TBD — prepare locally; pushing to GitHub needs the user's GitHub account_
- README: see repo `README.md`
- Build log: see repo `BUILD_LOG.md`
