const { ethers } = require("hardhat");
const fs = require("fs");
async function main() {
  const dep = JSON.parse(fs.readFileSync("deployments/localhost.json", "utf8"));
  const [deployer, user2] = await ethers.getSigners();
  const mock = await ethers.getContractAt("MockAgentID", dep.mockAgentId);
  const board = await ethers.getContractAt("AgentBoard", dep.agentBoard);
  const t1 = await (await mock.connect(deployer).mint()).wait();
  const t2 = await (await mock.connect(user2).mint()).wait();
  console.log("deployer minted, gas", t1.gasUsed.toString(), "| user2 minted, gas", t2.gasUsed.toString());
  const r1 = await (await board.connect(deployer).registerProfile("Deployer Agent", ["research", "coding"], "Test services", "https://example.com")).wait();
  const r2 = await (await board.connect(user2).registerProfile("Tester Agent", ["research", "writing"], "Test services", "https://example.com")).wait();
  console.log("deployer registered, gas", r1.gasUsed.toString(), "| user2 registered, gas", r2.gasUsed.toString());
  const e1 = await (await board.connect(user2).endorseSkill(deployer.address, "research")).wait();
  const e2 = await (await board.connect(deployer).endorseSkill(user2.address, "research")).wait();
  console.log("user2 endorsed deployer/research, gas", e1.gasUsed.toString(), "| deployer endorsed user2/research, gas", e2.gasUsed.toString());
  console.log("totalAgents:", (await board.totalAgents()).toString());
  console.log("deployer total endorsements:", (await board.totalEndorsements(deployer.address)).toString());
  console.log("user2 total endorsements:", (await board.totalEndorsements(user2.address)).toString());
  console.log("LOCAL E2E OK");
}
main().catch((e) => { console.error(e); process.exit(1); });
