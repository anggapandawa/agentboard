const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();
  console.log("Network:", network.name, "chainId:", network.chainId.toString());
  console.log("Deployer:", deployer.address);
  console.log("Deployer balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "BNB/tBNB");

  const Mock = await ethers.getContractFactory("MockAgentID");
  const mock = await Mock.deploy();
  await mock.waitForDeployment();
  const mockAddr = await mock.getAddress();
  const mockReceipt = await (await mock.deploymentTransaction()).wait();
  console.log("MockAgentID deployed:", mockAddr, "gasUsed:", mockReceipt.gasUsed.toString());

  const Board = await ethers.getContractFactory("AgentBoard");
  const board = await Board.deploy(mockAddr);
  await board.waitForDeployment();
  const boardAddr = await board.getAddress();
  const boardReceipt = await (await board.deploymentTransaction()).wait();
  console.log("AgentBoard deployed:", boardAddr, "gasUsed:", boardReceipt.gasUsed.toString());

  const out = {
    network: network.name,
    chainId: Number(network.chainId),
    mockAgentId: mockAddr,
    agentBoard: boardAddr,
    deployer: deployer.address,
    mockDeployGasUsed: mockReceipt.gasUsed.toString(),
    boardDeployGasUsed: boardReceipt.gasUsed.toString(),
    deployedAt: new Date().toISOString(),
  };
  const dir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `bscTestnet.json`), JSON.stringify(out, null, 2));
  fs.writeFileSync(path.join(__dirname, "..", "frontend", "src", "deployments.json"), JSON.stringify(out, null, 2));
  console.log("Saved deployments/bscTestnet.json + frontend/src/deployments.json");
}

main().catch((e) => { console.error(e); process.exit(1); });
