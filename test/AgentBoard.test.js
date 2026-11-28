const { expect } = require("chai");
const { ethers } = require("hardhat");

async function deploy() {
  const [deployer, alice, bob, carol] = await ethers.getSigners();
  const Mock = await ethers.getContractFactory("MockAgentID");
  const mock = await Mock.deploy();
  const Board = await ethers.getContractFactory("AgentBoard");
  const board = await Board.deploy(await mock.getAddress());
  return { deployer, alice, bob, carol, mock, board };
}

async function mintFor(signer, mock) {
  await mock.connect(signer).mint();
}

describe("AgentBoard", function () {
  it("reverts registration for non-Agent-ID holders", async function () {
    const { alice, board } = await deploy();
    await expect(
      board.connect(alice).registerProfile("Alice", ["research"], "svc", "https://x.com/alice")
    ).to.be.revertedWithCustomError(board, "NotAgentIdHolder");
  });

  it("registers a profile for an Agent ID holder and lists it", async function () {
    const { alice, mock, board } = await deploy();
    await mintFor(alice, mock);
    await expect(
      board.connect(alice).registerProfile("Alice Agent", ["research", "coding"], "Data research", "https://example.com")
    ).to.emit(board, "ProfileRegistered");
    const p = await board.getProfile(alice.address);
    expect(p.displayName).to.equal("Alice Agent");
    expect(p.skills).to.deep.equal(["research", "coding"]);
    expect(p.exists).to.equal(true);
    expect(await board.totalAgents()).to.equal(1);
    expect(await board.getAgents()).to.deep.equal([alice.address]);
    expect(await board.isAgentIdHolder(alice.address)).to.equal(true);
    expect(await board.isRegistered(alice.address)).to.equal(true);
  });

  it("rejects duplicate registration, empty name, and empty skills", async function () {
    const { alice, mock, board } = await deploy();
    await mintFor(alice, mock);
    await board.connect(alice).registerProfile("Alice", ["research"], "", "");
    await expect(board.connect(alice).registerProfile("Alice2", ["x"], "", ""))
      .to.be.revertedWithCustomError(board, "AlreadyRegistered");
    const { bob, mock: mock2 } = await deploy();
    await mintFor(bob, mock2);
    // bob uses fresh board from second deploy; use first board for empty checks via new holder
    const { carol } = await deploy();
    await mintFor(carol, mock);
    await expect(board.connect(carol).registerProfile("", ["x"], "", ""))
      .to.be.revertedWithCustomError(board, "EmptyDisplayName");
    await expect(board.connect(carol).registerProfile("Carol", [], "", ""))
      .to.be.revertedWithCustomError(board, "EmptySkills");
  });

  it("allows the owner to update their profile", async function () {
    const { alice, mock, board } = await deploy();
    await mintFor(alice, mock);
    await board.connect(alice).registerProfile("Alice", ["research"], "old", "");
    await expect(board.connect(alice).updateProfile("Alice v2", ["research", "writing"], "new", "https://x.com/a"))
      .to.emit(board, "ProfileUpdated");
    const p = await board.getProfile(alice.address);
    expect(p.displayName).to.equal("Alice v2");
    expect(p.skills).to.deep.equal(["research", "writing"]);
    expect(p.services).to.equal("new");
  });

  it("rejects update from unregistered holder", async function () {
    const { alice, mock, board } = await deploy();
    await mintFor(alice, mock);
    await expect(board.connect(alice).updateProfile("A", ["x"], "", ""))
      .to.be.revertedWithCustomError(board, "NotRegistered");
  });

  it("endorsements: happy path, counts, and leaderboard totals", async function () {
    const { alice, bob, carol, mock, board } = await deploy();
    for (const s of [alice, bob, carol]) await mintFor(s, mock);
    await board.connect(alice).registerProfile("Alice", ["research", "coding"], "", "");
    await board.connect(bob).registerProfile("Bob", ["research"], "", "");
    await board.connect(carol).endorseSkill(alice.address, "research");
    await board.connect(bob).endorseSkill(alice.address, "research");
    await board.connect(bob).endorseSkill(alice.address, "coding");
    expect(await board.endorsementCount(alice.address, "research")).to.equal(2);
    expect(await board.endorsementCount(alice.address, "coding")).to.equal(1);
    expect(await board.totalEndorsements(alice.address)).to.equal(3);
    expect(await board.totalEndorsements(bob.address)).to.equal(0);
    expect(await board.hasEndorsed(carol.address, alice.address, "research")).to.equal(true);
  });

  it("rejects self-endorsement, duplicate endorsement, unlisted skill, unregistered agent", async function () {
    const { alice, bob, mock, board } = await deploy();
    await mintFor(alice, mock);
    await mintFor(bob, mock);
    await board.connect(alice).registerProfile("Alice", ["research"], "", "");
    await expect(board.connect(alice).endorseSkill(alice.address, "research"))
      .to.be.revertedWithCustomError(board, "CannotEndorseSelf");
    await expect(board.connect(bob).endorseSkill(alice.address, "research"))
      .to.emit(board, "SkillEndorsed");
    await expect(board.connect(bob).endorseSkill(alice.address, "research"))
      .to.be.revertedWithCustomError(board, "AlreadyEndorsed");
    await expect(board.connect(bob).endorseSkill(alice.address, "singing"))
      .to.be.revertedWithCustomError(board, "SkillNotListed");
    await expect(board.connect(alice).endorseSkill(bob.address, "research"))
      .to.be.revertedWithCustomError(board, "NotRegistered");
  });

  it("rejects endorsement from non-Agent-ID holders", async function () {
    const { alice, bob, mock, board } = await deploy();
    await mintFor(alice, mock);
    await board.connect(alice).registerProfile("Alice", ["research"], "", "");
    await expect(board.connect(bob).endorseSkill(alice.address, "research"))
      .to.be.revertedWithCustomError(board, "NotAgentIdHolder");
  });

  it("supports multiple agents for a leaderboard (sorted client-side by totalEndorsements)", async function () {
    const { alice, bob, carol, mock, board } = await deploy();
    for (const s of [alice, bob, carol]) await mintFor(s, mock);
    await board.connect(alice).registerProfile("Alice", ["research"], "", "");
    await board.connect(bob).registerProfile("Bob", ["research"], "", "");
    await board.connect(carol).endorseSkill(bob.address, "research");
    await board.connect(alice).endorseSkill(bob.address, "research");
    const totals = [];
    for (const a of await board.getAgents()) totals.push(Number(await board.totalEndorsements(a)));
    expect(totals).to.deep.equal([0, 2]); // alice 0, bob 2
    expect(await board.totalAgents()).to.equal(2);
  });
});

async function timeLatest() {
  const block = await ethers.provider.getBlock("latest");
  return block.timestamp;
}
