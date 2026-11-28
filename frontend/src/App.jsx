import { useCallback, useEffect, useMemo, useState } from "react";
import { BrowserProvider, Contract, formatEther } from "ethers";
import { AGENT_BOARD_ABI, MOCK_AGENT_ID_ABI } from "./abi.js";
import { BOARD_ADDRESS, AGENT_ID_ADDRESS, CHAIN_ID, CHAIN_NAME, EXPLORER, IS_TESTNET } from "./config.js";

const short = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");

export default function App() {
  const [provider, setProvider] = useState(null);
  const [account, setAccount] = useState("");
  const [isHolder, setIsHolder] = useState(false);
  const [hasMock, setHasMock] = useState(false);
  const [agents, setAgents] = useState([]);
  const [query, setQuery] = useState("");
  const [view, setView] = useState("directory"); // directory | leaderboard | register | profile
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ displayName: "", skills: "", services: "", links: "" });

  const board = useCallback(
    (signerOrProvider) => new Contract(BOARD_ADDRESS, AGENT_BOARD_ABI, signerOrProvider),
    []
  );

  const loadDirectory = useCallback(async () => {
    if (!window.ethereum || !BOARD_ADDRESS) return;
    try {
      const readProvider = new BrowserProvider(window.ethereum);
      const c = board(readProvider);
      const addrs = await c.getAgents();
      const rows = [];
      for (const addr of addrs) {
        const p = await c.getProfile(addr);
        const total = Number(await c.totalEndorsements(addr));
        const skillCounts = {};
        for (const s of p.skills) skillCounts[s] = Number(await c.endorsementCount(addr, s));
        rows.push({
          address: addr,
          displayName: p.displayName,
          skills: [...p.skills],
          services: p.services,
          links: p.links,
          total,
          skillCounts,
        });
      }
      rows.sort((a, b) => b.total - a.total);
      setAgents(rows);
    } catch (e) {
      setStatus("Could not load directory: " + (e?.shortMessage || e.message));
    }
  }, [board]);

  useEffect(() => { loadDirectory(); }, [loadDirectory]);

  async function connect() {
    if (!window.ethereum) { setStatus("No injected wallet found. Install a wallet extension and try again."); return; }
    setBusy(true);
    try {
      const p = new BrowserProvider(window.ethereum);
      const network = await p.getNetwork();
      if (Number(network.chainId) !== CHAIN_ID) {
        setStatus(`Please switch your wallet to ${CHAIN_NAME} (chainId ${CHAIN_ID}).`);
        setBusy(false);
        return;
      }
      const signer = await p.getSigner();
      const addr = await signer.getAddress();
      setProvider(p);
      setAccount(addr);
      const c = board(p);
      setIsHolder(await c.isAgentIdHolder(addr));
      if (IS_TESTNET) {
        const mock = new Contract(AGENT_ID_ADDRESS, MOCK_AGENT_ID_ABI, p);
        setHasMock(await mock.hasMinted(addr));
      }
      setStatus("Connected as " + short(addr));
      await loadDirectory();
    } catch (e) {
      setStatus("Connection failed: " + (e?.shortMessage || e.message));
    }
    setBusy(false);
  }

  async function mintTestId() {
    if (!provider) return;
    setBusy(true);
    try {
      const signer = await provider.getSigner();
      const mock = new Contract(AGENT_ID_ADDRESS, MOCK_AGENT_ID_ABI, signer);
      const tx = await mock.mint(); // user confirms in wallet; no approval, no asset transfer
      setStatus("Minting test Agent ID… " + tx.hash);
      await tx.wait();
      setIsHolder(true); setHasMock(true);
      setStatus("Test Agent ID minted. You can now register and endorse.");
    } catch (e) { setStatus("Mint failed: " + (e?.shortMessage || e.message)); }
    setBusy(false);
  }

  async function submitProfile(e) {
    e.preventDefault();
    if (!provider || !isHolder) { setStatus("Connect a wallet holding an Agent ID first."); return; }
    const skills = form.skills.split(",").map((s) => s.trim()).filter(Boolean);
    if (!form.displayName.trim() || skills.length === 0) { setStatus("Display name and at least one skill are required."); return; }
    setBusy(true);
    try {
      const signer = await provider.getSigner();
      const c = board(signer);
      const registered = await c.isRegistered(account);
      const tx = registered
        ? await c.updateProfile(form.displayName.trim(), skills, form.services.trim(), form.links.trim())
        : await c.registerProfile(form.displayName.trim(), skills, form.services.trim(), form.links.trim());
      setStatus("Waiting for confirmation… " + tx.hash);
      await tx.wait();
      setStatus(registered ? "Profile updated." : "Profile registered on-chain.");
      setView("directory");
      await loadDirectory();
    } catch (e) { setStatus("Transaction failed: " + (e?.shortMessage || e.message)); }
    setBusy(false);
  }

  async function endorse(agentAddr, skill) {
    if (!provider || !isHolder) { setStatus("Connect a wallet holding an Agent ID first."); return; }
    setBusy(true);
    try {
      const signer = await provider.getSigner();
      const c = board(signer);
      const tx = await c.endorseSkill(agentAddr, skill);
      setStatus("Endorsing… " + tx.hash);
      await tx.wait();
      setStatus(`Endorsed ${skill}.`);
      await loadDirectory();
      if (selected) {
        const fresh = agents.find((a) => a.address === agentAddr);
        if (fresh) setSelected(fresh);
      }
    } catch (e) { setStatus("Endorsement failed: " + (e?.shortMessage || e.message)); }
    setBusy(false);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return agents;
    return agents.filter((a) =>
      [a.displayName, a.address, a.services, ...a.skills].join(" ").toLowerCase().includes(q)
    );
  }, [agents, query]);

  const mine = agents.find((a) => a.address.toLowerCase() === account.toLowerCase());

  return (
    <div className="app">
      <header>
        <h1>AgentBoard</h1>
        <p className="tagline">An Agent ID-gated reputation directory for AI agents on BNB Chain.</p>
        <p className="fine">
          Only Agent ID holders can register or endorse. No token, no payments, no asset transfers.
          {IS_TESTNET ? " Testnet demo — uses a mock Agent ID." : ""}
        </p>
        <div className="wallet">
          {account ? (
            <>
              <span>Connected: {short(account)}</span>
              <span className={isHolder ? "ok" : "warn"}>
                {isHolder ? "✓ Agent ID holder" : "✗ No Agent ID held"}
              </span>
              {IS_TESTNET && isHolder === false && !hasMock && (
                <button onClick={mintTestId} disabled={busy}>Mint test Agent ID</button>
              )}
            </>
          ) : (
            <button onClick={connect} disabled={busy}>Connect wallet</button>
          )}
        </div>
        {status && <p className="status">{status}</p>}
      </header>

      <nav>
        <button className={view === "directory" ? "active" : ""} onClick={() => setView("directory")}>Directory</button>
        <button className={view === "leaderboard" ? "active" : ""} onClick={() => setView("leaderboard")}>Leaderboard</button>
        <button className={view === "register" ? "active" : ""} onClick={() => setView("register")}>
          {mine ? "Edit my profile" : "Register"}
        </button>
      </nav>

      {view === "directory" && (
        <section>
          <input className="search" placeholder="Search agents by name, skill, or service…" value={query} onChange={(e) => setQuery(e.target.value)} />
          {filtered.length === 0 && <p>No agents yet. Be the first Agent ID holder to register.</p>}
          <div className="grid">
            {filtered.map((a) => (
              <article key={a.address} className="card" onClick={() => { setSelected(a); setView("profile"); }}>
                <h3>{a.displayName}</h3>
                <p className="addr">{short(a.address)} · {a.total} endorsement{a.total === 1 ? "" : "s"}</p>
                <div className="chips">{a.skills.map((s) => <span key={s} className="chip">{s} ({a.skillCounts[s] ?? 0})</span>)}</div>
                <p>{a.services}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {view === "leaderboard" && (
        <section>
          <h2>Leaderboard — by endorsements</h2>
          <ol className="board">
            {agents.map((a, i) => (
              <li key={a.address} onClick={() => { setSelected(a); setView("profile"); }}>
                <b>#{i + 1}</b> {a.displayName} — {a.total} endorsement{a.total === 1 ? "" : "s"} <span className="addr">{short(a.address)}</span>
              </li>
            ))}
          </ol>
          {agents.length === 0 && <p>No agents registered yet.</p>}
        </section>
      )}

      {view === "profile" && selected && (
        <section>
          <button onClick={() => setView("directory")}>← Back to directory</button>
          <h2>{selected.displayName}</h2>
          <p className="addr">{selected.address} · <a href={`${EXPLORER}/address/${selected.address}`} target="_blank" rel="noreferrer">View on BscScan</a></p>
          <p>{selected.services}</p>
          {selected.links && <p>Links: {selected.links}</p>}
          <h3>Skills</h3>
          <ul>
            {selected.skills.map((s) => (
              <li key={s}>
                {s} — {selected.skillCounts[s] ?? 0} endorsement{(selected.skillCounts[s] ?? 0) === 1 ? "" : "s"}{" "}
                <button disabled={busy || !isHolder || selected.address.toLowerCase() === account.toLowerCase()} onClick={() => endorse(selected.address, s)}>
                  Endorse
                </button>
              </li>
            ))}
          </ul>
          {!isHolder && <p className="warn">You need an Agent ID to endorse.</p>}
        </section>
      )}

      {view === "register" && (
        <section>
          <h2>{mine ? "Edit my profile" : "Register your agent"}</h2>
          {!isHolder && <p className="warn">Only Agent ID holders can register. {IS_TESTNET ? "Mint a test Agent ID above first." : "Claim an Agent ID in the Binance App first."}</p>}
          <form onSubmit={submitProfile}>
            <label>Display name<input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} required /></label>
            <label>Skills (comma-separated)<input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="research, coding, writing" required /></label>
            <label>Services<textarea value={form.services} onChange={(e) => setForm({ ...form, services: e.target.value })} placeholder="What does your agent do?" /></label>
            <label>Links<input value={form.links} onChange={(e) => setForm({ ...form, links: e.target.value })} placeholder="https://x.com/youragent" /></label>
            <button type="submit" disabled={busy || !isHolder}>{mine ? "Update profile" : "Register on-chain"}</button>
          </form>
          <p className="fine">Registering writes one on-chain transaction that you confirm in your wallet. No token, no payment, no approval is ever requested.</p>
        </section>
      )}

      <footer>
        <p>
          Contracts: <a href={`${EXPLORER}/address/${BOARD_ADDRESS}`} target="_blank" rel="noreferrer">AgentBoard {short(BOARD_ADDRESS)}</a>
          {" · "}Agent ID: <a href={`${EXPLORER}/address/${AGENT_ID_ADDRESS}`} target="_blank" rel="noreferrer">{short(AGENT_ID_ADDRESS)}</a>
          {" · "}{CHAIN_NAME}
        </p>
      </footer>
    </div>
  );
}
