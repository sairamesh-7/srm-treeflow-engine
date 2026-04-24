/* ═══════════════════════════════════════════════════════════════
   SRM TreeFlow Engine  –  Frontend App
   ═══════════════════════════════════════════════════════════════ */

const API_URL = "/bfhl";

const EXAMPLE_DATA = [
  "A->B", "A->C", "B->D", "C->E", "E->F",
  "X->Y", "Y->Z", "Z->X",
  "P->Q", "Q->R",
  "G->H", "G->H", "G->I",
  "hello", "1->2", "A->"
];

/* ─── DOM refs ──────────────────────────────────────────────────── */
const textarea     = document.getElementById("nodeInput");
const submitBtn    = document.getElementById("submitBtn");
const clearBtn     = document.getElementById("clearBtn");
const loadExample  = document.getElementById("loadExample");
const edgeCountEl  = document.getElementById("edgeCount");
const validCountEl = document.getElementById("validCount");
const resultsArea  = document.getElementById("resultsArea");
const timingBadge  = document.getElementById("timingBadge");
const apiStatus    = document.getElementById("apiStatus");
const apiStatusLabel = document.getElementById("apiStatusLabel");
const toast        = document.getElementById("toast");

/* ─── Background particle canvas ───────────────────────────────── */
(function initCanvas() {
  const canvas = document.getElementById("bgCanvas");
  const ctx    = canvas.getContext("2d");
  const nodes  = [];

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  for (let i = 0; i < 60; i++) {
    nodes.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: Math.random() * 1.5 + 0.5,
    });
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw edges between close nodes
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 140) {
          ctx.strokeStyle = `rgba(0, 229, 255, ${0.12 * (1 - dist / 140)})`;
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }

    // Draw nodes
    nodes.forEach(n => {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0, 229, 255, 0.5)";
      ctx.fill();
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > canvas.width)  n.vx *= -1;
      if (n.y < 0 || n.y > canvas.height) n.vy *= -1;
    });

    requestAnimationFrame(draw);
  }
  draw();
})();

/* ─── API health check ──────────────────────────────────────────── */
async function checkHealth() {
  try {
    const r = await fetch("/health", { signal: AbortSignal.timeout(3000) });
    if (r.ok) {
      apiStatus.className = "status-dot online";
      apiStatusLabel.textContent = "API online";
    } else throw new Error();
  } catch {
    apiStatus.className = "status-dot offline";
    apiStatusLabel.textContent = "API offline";
  }
}
checkHealth();

/* ─── Live edge counter ─────────────────────────────────────────── */
const VALID_EDGE_RE = /^[A-Z]->[A-Z]$/;

function updateMeta() {
  const lines = textarea.value.split("\n").map(l => l.trim()).filter(Boolean);
  const valid  = lines.filter(l => VALID_EDGE_RE.test(l));
  edgeCountEl.textContent = `${lines.length} edges`;
  if (lines.length > 0) {
    validCountEl.textContent = `${valid.length} valid`;
    validCountEl.style.color = valid.length === lines.length
      ? "var(--green)"
      : "var(--amber)";
  } else {
    validCountEl.textContent = "";
  }
}
textarea.addEventListener("input", updateMeta);

/* ─── Buttons ───────────────────────────────────────────────────── */
loadExample.addEventListener("click", () => {
  textarea.value = EXAMPLE_DATA.join("\n");
  updateMeta();
  showToast("Example data loaded", "success");
});

clearBtn.addEventListener("click", () => {
  textarea.value = "";
  updateMeta();
  resultsArea.innerHTML = `
    <div class="idle-state">
      <div class="idle-icon">◈</div>
      <p>Enter node edges and click <strong>Process Hierarchy</strong></p>
      <p class="idle-sub">Results will appear here</p>
    </div>`;
  timingBadge.classList.add("hidden");
});

submitBtn.addEventListener("click", runQuery);
textarea.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") runQuery();
});

/* ─── Main API call ─────────────────────────────────────────────── */
async function runQuery() {
  const raw = textarea.value.trim();
  if (!raw) { showToast("Please enter some edges first", "error"); return; }

  const data = raw.split("\n").map(l => l.trim()).filter(Boolean);

  // Loading state
  submitBtn.disabled = true;
  submitBtn.querySelector(".btn-text").textContent = "Processing…";
  submitBtn.querySelector(".btn-icon").outerHTML =
    `<span class="spinner"></span>`;
  timingBadge.classList.add("hidden");

  try {
    const t0 = performance.now();
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    });
    const elapsed = Math.round(performance.now() - t0);

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }

    const json = await res.json();
    renderResults(json, elapsed);
    timingBadge.textContent = `⚡ ${elapsed}ms`;
    timingBadge.classList.remove("hidden");
    showToast(`Processed in ${elapsed}ms`, "success");
  } catch (err) {
    renderError(err.message);
    showToast(`Error: ${err.message}`, "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.querySelector(".btn-text").textContent = "Process Hierarchy";
    const spinner = submitBtn.querySelector(".spinner");
    if (spinner) {
      spinner.outerHTML = `<span class="btn-icon">→</span>`;
    }
  }
}

/* ─── Render error ──────────────────────────────────────────────── */
function renderError(msg) {
  resultsArea.innerHTML = `
    <div class="error-state">
      <strong>⚠ Request Failed</strong>
      ${escHtml(msg)}
    </div>`;
}

/* ─── Render full results ───────────────────────────────────────── */
function renderResults(data, _ms) {
  const { hierarchies, invalid_entries, duplicate_edges, summary,
          user_id, email_id, college_roll_number } = data;

  const totalTrees  = summary.total_trees;
  const totalCycles = summary.total_cycles;
  const largestRoot = summary.largest_tree_root;

  let html = "";

  /* Summary strip */
  html += `
    <div class="summary-strip">
      <div class="summary-card">
        <div class="summary-val">${totalTrees}</div>
        <div class="summary-label">Trees</div>
      </div>
      <div class="summary-card">
        <div class="summary-val" style="color:var(--amber)">${totalCycles}</div>
        <div class="summary-label">Cycles</div>
      </div>
      <div class="summary-card">
        <div class="summary-val" style="color:var(--purple)">${largestRoot ?? "—"}</div>
        <div class="summary-label">Largest Root</div>
      </div>
    </div>`;

  /* Hierarchies */
  html += `<div class="result-section" style="animation-delay:0.1s">
    <div class="section-title">Hierarchies</div>
    <div class="hierarchy-grid">`;

  const largestTree = hierarchies.find(h => !h.has_cycle)
    ? hierarchies.filter(h => !h.has_cycle).sort((a, b) =>
        b.depth - a.depth || a.root.localeCompare(b.root)
      )[0]
    : null;

  hierarchies.forEach((h, i) => {
    const delay = 0.1 + i * 0.06;
    const isLargest = !h.has_cycle && largestTree && h.root === largestTree.root;

    html += `<div class="hierarchy-card" style="animation-delay:${delay}s">
      <div class="hcard-head">
        <div class="hcard-root">${escHtml(h.root)}</div>
        <div class="hcard-meta">`;

    if (h.has_cycle) {
      html += `<span class="badge badge-cycle">⟳ cycle detected</span>`;
    } else {
      html += `<span class="badge badge-depth">depth ${h.depth}</span>`;
    }
    if (isLargest) {
      html += `<span class="badge badge-largest">★ largest</span>`;
    }

    html += `</div></div>
      <div class="hcard-body">`;

    if (h.has_cycle) {
      html += `<div class="cycle-placeholder">⚠ Cycle detected — all nodes participate in a loop</div>`;
    } else {
      html += `<div class="tree-view">${buildAsciiTree(h.root, h.tree[h.root])}</div>`;
    }

    html += `</div></div>`;
  });

  html += `</div></div>`;

  /* Invalid entries */
  html += `<div class="result-section" style="animation-delay:0.25s">
    <div class="section-title">Invalid Entries</div>`;
  if (!invalid_entries || invalid_entries.length === 0) {
    html += `<span class="empty-note">none — all entries were valid</span>`;
  } else {
    html += `<div class="tag-list">`;
    invalid_entries.forEach(e => {
      html += `<span class="tag-invalid">${escHtml(e)}</span>`;
    });
    html += `</div>`;
  }
  html += `</div>`;

  /* Duplicate edges */
  html += `<div class="result-section" style="animation-delay:0.3s">
    <div class="section-title">Duplicate Edges</div>`;
  if (!duplicate_edges || duplicate_edges.length === 0) {
    html += `<span class="empty-note">none — no duplicates found</span>`;
  } else {
    html += `<div class="tag-list">`;
    duplicate_edges.forEach(e => {
      html += `<span class="tag-dup">${escHtml(e)}</span>`;
    });
    html += `</div>`;
  }
  html += `</div>`;

  /* Identity */
  html += `<div class="result-section" style="animation-delay:0.35s">
    <div class="section-title">Identity</div>
    <div class="identity-grid">
      <div class="identity-item">
        <div class="identity-key">User ID</div>
        <div class="identity-val">${escHtml(user_id)}</div>
      </div>
      <div class="identity-item">
        <div class="identity-key">Email</div>
        <div class="identity-val">${escHtml(email_id)}</div>
      </div>
      <div class="identity-item">
        <div class="identity-key">Roll Number</div>
        <div class="identity-val">${escHtml(college_roll_number)}</div>
      </div>
    </div>
  </div>`;

  /* Raw JSON toggle */
  html += `
    <div class="json-toggle" style="animation: fadeSlideIn 0.5s ease 0.4s both">
      <button class="json-toggle-btn" id="jsonToggleBtn">
        <span>{ } View raw JSON response</span>
        <span class="chevron">▶</span>
      </button>
      <div class="json-body" id="jsonBody">
        <pre>${escHtml(JSON.stringify(data, null, 2))}</pre>
      </div>
    </div>`;

  resultsArea.innerHTML = html;

  /* Wire up JSON toggle */
  const btn  = document.getElementById("jsonToggleBtn");
  const body = document.getElementById("jsonBody");
  btn.addEventListener("click", () => {
    body.classList.toggle("visible");
    btn.classList.toggle("open");
  });
}

/* ─── ASCII tree builder ────────────────────────────────────────── */
function buildAsciiTree(rootLabel, subtree, prefix = "", isLast = true) {
  let result = "";
  const children = Object.keys(subtree);
  const isLeaf   = children.length === 0;

  const connector = prefix === ""
    ? ""
    : isLast ? "└── " : "├── ";

  const nodeClass = isLeaf ? "tree-leaf" : "tree-node-name";
  result += `<span class="tree-connector">${escHtml(prefix + connector)}</span>` +
            `<span class="${nodeClass}">${escHtml(rootLabel)}</span>\n`;

  const childPrefix = prefix === ""
    ? ""
    : isLast ? prefix + "    " : prefix + "│   ";

  children.forEach((child, i) => {
    const last = i === children.length - 1;
    result += buildAsciiTree(child, subtree[child], childPrefix, last);
  });

  return result;
}

/* ─── Toast notification ────────────────────────────────────────── */
let toastTimer;
function showToast(msg, type = "success") {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.className   = `show ${type}`;
  toastTimer = setTimeout(() => { toast.className = ""; }, 3000);
}

/* ─── HTML escape ───────────────────────────────────────────────── */
function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ─── Init ──────────────────────────────────────────────────────── */
updateMeta();
