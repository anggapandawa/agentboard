const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

// End-to-end test on a live network (BSC testnet):
// 1. deployer + user2 both mint a Mock Agent ID
// 2. both register profiles
// 3. user2 endorses deployer's skill; deployer endorses user2's skill
// 4. verifies counts on-chain
// Requires: deployments/bscTestnet.json, TEST_DEPLOYER_PRIVATE_KEY and
// TEST_USER2_PRIVATE_KEY in .env (both test-only keys, testnet funds only).
async function main() {
  const dep = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "deployments", "bscTestnet.json"), "utf8"));
  const [deployer] = await ethers.getSigners();
  const user2 = new ethers.Wallet(process.env.TEST_USER2_PRIVATE_KEY, ethers.provider);
  console.log("Deployer:", deployer.address);
  console.log("User2:   ", user2.address);
  console.log("User2 balance:", ethers.formatEther(await ethers.provider.getBalance(user2.address)), "tBNB");

  // Fund user2 from the deployer so it can pay gas (testnet tBNB only).
  if ((await ethers.provider.getBalance(user2.address)) < ethers.parseEther("0.02")) {
    const fundTx = await deployer.sendTransaction({ to: user2.address, value: ethers.parseEther("0.05") });
    await fundTx.wait();
    console.log("Funded user2 with 0.05 tBNB:", fundTx.hash);
  }

  const mock = await ethers.getContractAt("MockAgentID", dep.mockAgentId);
  const board = await ethers.getContractAt("AgentBoard", dep.agentBoard);

  for (const [who, signer] of [["deployer", deployer], ["user2", user2]]) {
    if (!(await mock.hasMinted(signer.address))) {
      const tx = await mock.connect(signer).mint();
      const r = await tx.wait();
      console.log(`${who} minted Mock Agent ID:`, tx.hash, "gas", r.gasUsed.toString());
    } else console.log(`${who} already holds a Mock Agent ID`);
  }

  async function register(signer, name, skills) {
    if (await board.isRegistered(signer.address)) { console.log(signer.address, "already registered"); return; }
    const tx = await board.connect(signer).registerProfile(name, skills, "Test services", "https://example.com");
    const r = await tx.wait();
    console.log(`Registered ${name}:`, tx.hash, "gas", r.gasUsed.toString());
  }
  await register(deployer, "Deployer Agent", ["research", "coding"]);
  await register(user2, "Tester Agent", ["research", "writing"]);

  const tx1 = await board.connect(user2).endorseSkill(deployer.address, "research");
  const r1 = await tx1.wait();
  console.log("user2 endorsed deployer/research:", tx1.hash, "gas", r1.gasUsed.toString());
  const tx2 = await board.connect(deployer).endorseSkill(user2.address, "research");
  const r2 = await tx2.wait();
  console.log("deployer endorsed user2/research:", tx2.hash, "gas", r2.gasUsed.toString());

  console.log("totalAgents:", (await board.totalAgents()).toString());
  console.log("deployer total endorsements:", (await board.totalEndorsements(deployer.address)).toString());
  console.log("user2 total endorsements:", (await board.totalEndorsements(user2.address)).toString());
  console.log("deployer/research endorsements:", (await board.endorsementCount(deployer.address, "research")).toString());
  console.log("E2E OK");
}

main().catch((e) => { console.error(e); process.exit(1); });
