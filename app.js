const STORAGE = {
  apiUrl: "wooked420_api_url",
  apiKey: "wooked420_api_key",
  checklist: "wooked420_checklist",
  logs: "wooked420_logs"
};

const defaultChecklist = [
  { id: "c1", text: "1. Scope & ROE: Confirm written authorization and target boundaries", done: false },
  { id: "c2", text: "2. Passive Recon: Enumerate subdomains, ASN, certs, and public leaks", done: false },
  { id: "c3", text: "3. Attack Surface Map: Fingerprint stack, endpoints, and exposed services", done: false },
  { id: "c4", text: "4. Prompt & Context Audit: Test untrusted retrieval handling", done: false },
  { id: "c5", text: "5. Multi-Agent Isolation: Verify privilege separation across sub-agents", done: false },
  { id: "c6", text: "6. Remediation & Patch Verification: Re-test guardrails and log findings", done: false }
];

function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function getApiUrl() {
  return (localStorage.getItem(STORAGE.apiUrl) || "").trim().replace(/\/+$/, "");
}

function getApiKey() {
  return (localStorage.getItem(STORAGE.apiKey) || "").trim();
}

function switchTab(tabName, button) {
  document.querySelectorAll(".section").forEach(section => section.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach(tab => tab.classList.remove("active"));
  document.getElementById(`tab-${tabName}`).classList.add("active");
  button.classList.add("active");
}

async function checkNodeHealth() {
  const url = getApiUrl();
  const pill = document.getElementById("nodeStatus");
  if (!url) {
    pill.textContent = "LOCAL ONLY";
    pill.classList.remove("live");
    return;
  }

  try {
    const response = await fetch(`${url}/health`, { headers: { "Accept": "application/json" } });
    const data = await response.json();
    if (response.ok && data.status === "online") {
      pill.textContent = "NODE LIVE";
      pill.classList.add("live");
    } else {
      pill.textContent = "NODE OFFLINE";
      pill.classList.remove("live");
    }
  } catch {
    pill.textContent = "NODE OFFLINE";
    pill.classList.remove("live");
  }
}

function saveApiUrl() {
  const input = document.getElementById("apiUrlInput");
  const keyInput = document.getElementById("apiKeyInput");
  const value = input.value.trim().replace(/\/+$/, "");
  const apiKey = keyInput.value.trim();

  if (value) {
    try {
      const parsed = new URL(value);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Invalid protocol");
    } catch {
      alert("Enter a valid http:// or https:// backend URL.");
      return;
    }
  }

  localStorage.setItem(STORAGE.apiUrl, value);
  localStorage.setItem(STORAGE.apiKey, apiKey);
  checkNodeHealth();
  alert(value ? "Saved and testing the FastAPI node." : "Backend URL cleared.");
}

async function runBackendScan() {
  const apiUrl = getApiUrl();
  const targetType = document.getElementById("pivotType").value;
  const value = document.getElementById("pivotQuery").value.trim();
  const terminal = document.getElementById("cliTerminal");

  if (!apiUrl) {
    alert('Set a backend URL in the "Node & Logs" tab first.');
    return;
  }
  if (!value) {
    alert("Enter a phone number or username first.");
    return;
  }
  if (!["phone", "username"].includes(targetType)) {
    alert("CLI Node supports phone numbers and usernames. Use Web Pivots for domains, email addresses, and IPs.");
    return;
  }

  terminal.style.display = "block";
  terminal.textContent = `[wooked420tracker-bot] Dispatching ${targetType} scan for "${value}"...`;

  try {
    const response = await fetch(`${apiUrl}/scan`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        ...(getApiKey() ? { "Authorization": `Bearer ${getApiKey()}` } : {})
      },
      body: JSON.stringify({ target_type: targetType, value })
    });
    const data = await response.json();

    if (!response.ok) {
      terminal.textContent = `Error: ${data.detail || "Scan failed"}`;
      return;
    }

    let output = "";
    if (data.metadata) {
      output += `--- METADATA ---\n${JSON.stringify(data.metadata, null, 2)}\n\n`;
    }
    output += `--- CLI OUTPUT ---\n${data.cli_output || "No output returned."}`;
    terminal.textContent = output;
  } catch (error) {
    terminal.textContent = `Connection failed: ${error.message}\nCheck that the backend is running and reachable.`;
  }
}

function generatePivots() {
  const type = document.getElementById("pivotType").value;
  const raw = document.getElementById("pivotQuery").value.trim();
  const box = document.getElementById("pivotResults");

  if (!raw) {
    box.textContent = "Enter a target first.";
    return;
  }

  const q = encodeURIComponent(raw);
  let links = [];

  if (type === "phone") {
    links = [
      { name: "Google Exact", desc: "Exact public mentions", url: `https://www.google.com/search?q=%22${q}%22` },
      { name: "NumLookup", desc: "Carrier and line type", url: `https://www.numlookup.com/search?q=${q}` },
      { name: "Truecaller", desc: "Caller ID search", url: `https://www.truecaller.com/search/${q}` },
      { name: "Sync.me", desc: "Reverse phone lookup", url: `https://sync.me/search/?number=${q}` }
    ];
  } else if (type === "domain") {
    links = [
      { name: "crt.sh", desc: "Certificate history", url: `https://crt.sh/?q=${q}` },
      { name: "SecurityTrails", desc: "DNS and historical records", url: `https://securitytrails.com/domain/${q}/dns` },
      { name: "urlscan", desc: "Live HTTP trace", url: `https://urlscan.io/domain/${q}` },
      { name: "Wayback", desc: "Archived snapshots", url: `https://web.archive.org/web/*/${q}` }
    ];
  } else if (type === "email") {
    links = [
      { name: "Google Exact", desc: "Public mentions", url: `https://www.google.com/search?q=%22${q}%22` },
      { name: "Epieos", desc: "Public account correlation", url: `https://epieos.com/?q=${q}` },
      { name: "HIBP", desc: "Breach exposure check", url: "https://haveibeenpwned.com/" },
      { name: "Gravatar", desc: "Public profile lookup", url: `https://en.gravatar.com/${q}` }
    ];
  } else if (type === "username") {
    links = [
      { name: "WhatsMyName", desc: "Cross-platform handles", url: `https://whatsmyname.app/?q=${q}` },
      { name: "GitHub", desc: "Repositories and commits", url: `https://github.com/${q}` },
      { name: "Reddit", desc: "Public profile", url: `https://www.reddit.com/user/${q}` },
      { name: "Google Exact", desc: "Indexed public profiles", url: `https://www.google.com/search?q=%22${q}%22` }
    ];
  } else if (type === "ip") {
    links = [
      { name: "Shodan", desc: "Open ports and services", url: `https://www.shodan.io/host/${q}` },
      { name: "AbuseIPDB", desc: "Reputation and reports", url: `https://www.abuseipdb.com/check/${q}` },
      { name: "VirusTotal", desc: "Passive detections", url: `https://www.virustotal.com/gui/ip-address/${q}` },
      { name: "BGP.he.net", desc: "ASN and routing", url: `https://bgp.he.net/ip/${q}` }
    ];
  }

  box.replaceChildren(...links.map(link => {
    const anchor = document.createElement("a");
    anchor.className = "tool-chip";
    anchor.href = link.url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";

    const name = document.createElement("strong");
    name.textContent = link.name;
    const desc = document.createElement("span");
    desc.textContent = link.desc;
    anchor.append(name, desc);
    return anchor;
  }));
}

function renderChecklist() {
  const saved = readJson(STORAGE.checklist, defaultChecklist);
  document.getElementById("checklistContainer").replaceChildren(
    ...saved.map((item, index) => {
      const row = document.createElement("div");
      row.className = `checklist-item${item.done ? " done" : ""}`;
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = Boolean(item.done);
      checkbox.addEventListener("change", () => toggleCheck(index));
      const label = document.createElement("label");
      label.textContent = item.text;
      row.append(checkbox, label);
      return row;
    })
  );
}

function toggleCheck(index) {
  const saved = readJson(STORAGE.checklist, defaultChecklist);
  if (!saved[index]) return;
  saved[index].done = !saved[index].done;
  localStorage.setItem(STORAGE.checklist, JSON.stringify(saved));
  renderChecklist();
}

function resetChecklist() {
  localStorage.setItem(STORAGE.checklist, JSON.stringify(defaultChecklist));
  renderChecklist();
}

function renderLogs() {
  const logs = readJson(STORAGE.logs, []);
  const safeLogs = Array.isArray(logs) ? logs : [];
  document.getElementById("logCount").textContent = safeLogs.length;
  const feed = document.getElementById("logFeed");

  if (!safeLogs.length) {
    feed.textContent = "No targets logged yet.";
    return;
  }

  feed.replaceChildren(...safeLogs.map((log, index) => {
    const entry = document.createElement("div");
    entry.className = "log-entry";
    const content = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = log.title || "Untitled";
    const note = document.createElement("div");
    note.textContent = log.note || "";
    const meta = document.createElement("span");
    meta.className = "log-meta";
    meta.textContent = log.time || "";
    content.append(title, note, meta);

    const remove = document.createElement("button");
    remove.className = "del-btn";
    remove.textContent = "✕";
    remove.setAttribute("aria-label", "Delete log entry");
    remove.addEventListener("click", () => deleteLog(index));
    entry.append(content, remove);
    return entry;
  }));
}

function addLog() {
  const title = document.getElementById("logTitle").value.trim();
  const note = document.getElementById("logNote").value.trim();
  if (!title) {
    alert("Enter a target label.");
    return;
  }

  const logs = readJson(STORAGE.logs, []);
  const safeLogs = Array.isArray(logs) ? logs : [];
  safeLogs.unshift({
    title,
    note: note || "Logged via wooked420tracker-bot",
    time: new Date().toLocaleString()
  });
  localStorage.setItem(STORAGE.logs, JSON.stringify(safeLogs));
  document.getElementById("logTitle").value = "";
  document.getElementById("logNote").value = "";
  renderLogs();
}

function deleteLog(index) {
  const logs = readJson(STORAGE.logs, []);
  if (!Array.isArray(logs)) return;
  logs.splice(index, 1);
  localStorage.setItem(STORAGE.logs, JSON.stringify(logs));
  renderLogs();
}

document.querySelectorAll(".tab-btn").forEach(button => {
  button.addEventListener("click", () => switchTab(button.dataset.tab, button));
});
document.getElementById("webPivotBtn").addEventListener("click", generatePivots);
document.getElementById("cliScanBtn").addEventListener("click", runBackendScan);
document.getElementById("saveApiUrlBtn").addEventListener("click", saveApiUrl);
document.getElementById("resetChecklistBtn").addEventListener("click", resetChecklist);
document.getElementById("saveLogBtn").addEventListener("click", addLog);

document.getElementById("apiUrlInput").value = getApiUrl();
document.getElementById("apiKeyInput").value = getApiKey();
checkNodeHealth();
renderChecklist();
renderLogs();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
