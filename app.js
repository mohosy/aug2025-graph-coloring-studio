const nodesEl = document.getElementById("nodes");
const densityEl = document.getElementById("density");
const algorithmEl = document.getElementById("algorithm");
const nodesVal = document.getElementById("nodesVal");
const densityVal = document.getElementById("densityVal");

const chromaticEl = document.getElementById("chromatic");
const edgesEl = document.getElementById("edges");
const conflictsEl = document.getElementById("conflicts");
const timeEl = document.getElementById("time");

const legendEl = document.getElementById("legend");
const canvas = document.getElementById("graph");
const ctx = canvas.getContext("2d");

const palette = [
  "#6ee7ff", "#ff8fb1", "#b4ff7f", "#ffd16c", "#c8a2ff", "#7fffd4", "#ff9f59", "#9ad1ff",
  "#f8a5ff", "#a5ffcc", "#ffe28b", "#a6c8ff"
];

const state = {
  nodes: [],
  edges: [],
  adjacency: [],
  coloring: []
};

function syncLabels() {
  nodesVal.textContent = nodesEl.value;
  densityVal.textContent = Number(densityEl.value).toFixed(2);
}

function generateGraph() {
  const n = Number(nodesEl.value);
  const density = Number(densityEl.value);

  state.nodes = Array.from({ length: n }, (_, i) => {
    const angle = (i / n) * Math.PI * 2;
    const radius = Math.min(canvas.width, canvas.height) * 0.36 + Math.sin(i * 1.7) * 22;
    return {
      id: i,
      x: canvas.width / 2 + Math.cos(angle) * radius,
      y: canvas.height / 2 + Math.sin(angle) * radius
    };
  });

  state.adjacency = Array.from({ length: n }, () => new Set());
  state.edges = [];

  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      if (Math.random() < density) {
        state.edges.push([i, j]);
        state.adjacency[i].add(j);
        state.adjacency[j].add(i);
      }
    }
  }

  state.coloring = Array(n).fill(-1);
  drawGraph();
  updateStats(0, 0, 0);
}

function greedyColoring() {
  const n = state.nodes.length;
  const color = Array(n).fill(-1);

  for (let u = 0; u < n; u += 1) {
    const used = new Set();
    for (const v of state.adjacency[u]) {
      if (color[v] !== -1) used.add(color[v]);
    }

    let c = 0;
    while (used.has(c)) c += 1;
    color[u] = c;
  }

  return color;
}

function dsaturColoring() {
  const n = state.nodes.length;
  const color = Array(n).fill(-1);
  const degree = state.adjacency.map((s) => s.size);
  const sat = Array(n).fill(0);

  for (let step = 0; step < n; step += 1) {
    let u = -1;
    for (let i = 0; i < n; i += 1) {
      if (color[i] !== -1) continue;
      if (
        u === -1 ||
        sat[i] > sat[u] ||
        (sat[i] === sat[u] && degree[i] > degree[u])
      ) {
        u = i;
      }
    }

    const used = new Set();
    for (const v of state.adjacency[u]) {
      if (color[v] !== -1) used.add(color[v]);
    }

    let c = 0;
    while (used.has(c)) c += 1;
    color[u] = c;

    for (const v of state.adjacency[u]) {
      if (color[v] === -1) {
        const neighborColors = new Set();
        for (const w of state.adjacency[v]) {
          if (color[w] !== -1) neighborColors.add(color[w]);
        }
        sat[v] = neighborColors.size;
      }
    }
  }

  return color;
}

function canColor(node, c, color) {
  for (const n of state.adjacency[node]) {
    if (color[n] === c) return false;
  }
  return true;
}

function backtrackingColoring() {
  const n = state.nodes.length;
  const color = Array(n).fill(-1);

  const order = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => state.adjacency[b].size - state.adjacency[a].size
  );

  let best = Array(n).fill(0);
  let bestColors = n;

  function search(idx, maxColorUsed) {
    if (idx === n) {
      if (maxColorUsed + 1 < bestColors) {
        bestColors = maxColorUsed + 1;
        best = [...color];
      }
      return;
    }

    if (maxColorUsed + 1 >= bestColors) return;

    const node = order[idx];
    for (let c = 0; c <= maxColorUsed + 1; c += 1) {
      if (canColor(node, c, color)) {
        color[node] = c;
        search(idx + 1, Math.max(maxColorUsed, c));
        color[node] = -1;
      }
    }
  }

  search(0, -1);
  return best;
}

function countConflicts(coloring) {
  let conflicts = 0;
  for (const [a, b] of state.edges) {
    if (coloring[a] === coloring[b]) conflicts += 1;
  }
  return conflicts;
}

function updateStats(chromatic, edgeCount, conflicts, ms = null) {
  chromaticEl.textContent = chromatic ? String(chromatic) : "--";
  edgesEl.textContent = String(edgeCount);
  conflictsEl.textContent = String(conflicts);
  timeEl.textContent = ms === null ? "--" : `${ms.toFixed(2)} ms`;
}

function drawLegend(chromatic) {
  legendEl.textContent = "";
  for (let i = 0; i < chromatic; i += 1) {
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.innerHTML = `<span class="swatch" style="background:${palette[i % palette.length]}"></span>Color ${i}`;
    legendEl.appendChild(badge);
  }
}

function drawGraph() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#101b2b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#2e4768";
  ctx.lineWidth = 1.4;
  for (const [a, b] of state.edges) {
    const na = state.nodes[a];
    const nb = state.nodes[b];
    ctx.beginPath();
    ctx.moveTo(na.x, na.y);
    ctx.lineTo(nb.x, nb.y);
    ctx.stroke();
  }

  for (const node of state.nodes) {
    const colorIdx = state.coloring[node.id];
    ctx.fillStyle = colorIdx === -1 ? "#94b1d3" : palette[colorIdx % palette.length];
    ctx.beginPath();
    ctx.arc(node.x, node.y, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0b1423";
    ctx.font = "700 11px sans-serif";
    ctx.fillText(String(node.id), node.x - 4, node.y + 4);
  }
}

function solve() {
  const algo = algorithmEl.value;
  const start = performance.now();

  if (algo === "greedy") {
    state.coloring = greedyColoring();
  } else if (algo === "dsatur") {
    state.coloring = dsaturColoring();
  } else {
    state.coloring = backtrackingColoring();
  }

  const ms = performance.now() - start;
  const chromatic = Math.max(...state.coloring) + 1;
  const conflicts = countConflicts(state.coloring);

  drawGraph();
  drawLegend(chromatic);
  updateStats(chromatic, state.edges.length, conflicts, ms);
}

document.getElementById("generate").addEventListener("click", generateGraph);
document.getElementById("solve").addEventListener("click", solve);

for (const el of [nodesEl, densityEl]) {
  el.addEventListener("input", syncLabels);
}

syncLabels();
generateGraph();
