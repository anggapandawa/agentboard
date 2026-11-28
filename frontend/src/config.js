import deployments from "./deployments.json";

export const CHAIN_ID = deployments.chainId || 97;
export const BOARD_ADDRESS = deployments.agentBoard || "";
export const AGENT_ID_ADDRESS = deployments.mockAgentId || "";
export const IS_TESTNET = CHAIN_ID === 97;
export const CHAIN_NAME = IS_TESTNET ? "BNB Smart Chain Testnet" : "BNB Smart Chain";
export const EXPLORER = IS_TESTNET
  ? "https://testnet.bscscan.com"
  : "https://bscscan.com";
// Real SPACE ID Agent ID on BNB mainnet (used when deployed to mainnet):
export const MAINNET_AGENT_ID = "0x60b9262456de011f7d15a54cdd8c48baaa8b022f";
