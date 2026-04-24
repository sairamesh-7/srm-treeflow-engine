// routes/bfhl.js  –  Core processing logic for the BFHL hierarchy engine

const VALID_EDGE_REGEX = /^[A-Z]->[A-Z]$/;

/**
 * Parse and validate raw entries.
 * Returns { invalidEntries, duplicateEdges, effectiveEdges }
 */
function parseEntries(data) {
  const invalidEntries = [];
  const duplicateEdges = [];
  const seenEdges = new Set();
  const uniqueValidEdges = []; // after dedup

  for (const entry of data) {
    if (typeof entry !== "string" || !VALID_EDGE_REGEX.test(entry)) {
      invalidEntries.push(entry);
      continue;
    }
    if (seenEdges.has(entry)) {
      duplicateEdges.push(entry);
      continue;
    }
    seenEdges.add(entry);
    uniqueValidEdges.push(entry);
  }

  // Apply diamond rule: first parent wins for any child
  const parentMap = {}; // child -> first assigned parent
  const effectiveEdges = []; // edges that actually participate in trees

  for (const edge of uniqueValidEdges) {
    const [parent, child] = edge.split("->");
    if (parentMap[child] === undefined) {
      parentMap[child] = parent;
      effectiveEdges.push([parent, child]);
    }
    // else: diamond case — silently discard
  }

  return { invalidEntries, duplicateEdges, effectiveEdges, parentMap };
}

/**
 * Union-Find (path compression + union by rank).
 */
function makeUF(nodes) {
  const parent = {};
  const rank = {};
  for (const n of nodes) { parent[n] = n; rank[n] = 0; }

  function find(x) {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  }
  function union(x, y) {
    const rx = find(x), ry = find(y);
    if (rx === ry) return;
    if (rank[rx] < rank[ry]) parent[rx] = ry;
    else if (rank[rx] > rank[ry]) parent[ry] = rx;
    else { parent[ry] = rx; rank[rx]++; }
  }
  return { find, union };
}

/**
 * Detect if there is a cycle reachable from `startNode` using DFS.
 */
function detectCycle(startNode, childrenMap) {
  const visited = new Set();
  const stack = new Set();

  function dfs(node) {
    visited.add(node);
    stack.add(node);
    for (const child of (childrenMap[node] || [])) {
      if (!visited.has(child)) {
        if (dfs(child)) return true;
      } else if (stack.has(child)) {
        return true;
      }
    }
    stack.delete(node);
    return false;
  }

  return dfs(startNode);
}

/**
 * Recursively build nested tree object.
 */
function buildNestedTree(node, childrenMap) {
  const children = childrenMap[node] || [];
  const obj = {};
  for (const child of children) {
    obj[child] = buildNestedTree(child, childrenMap);
  }
  return obj;
}

/**
 * Calculate depth (nodes on longest root-to-leaf path).
 */
function calcDepth(node, childrenMap) {
  const children = childrenMap[node] || [];
  if (children.length === 0) return 1;
  return 1 + Math.max(...children.map((c) => calcDepth(c, childrenMap)));
}

/**
 * Main processing function.
 */
function processHierarchy(data) {
  if (!Array.isArray(data)) {
    throw new Error("'data' must be an array of strings.");
  }

  const { invalidEntries, duplicateEdges, effectiveEdges, parentMap } =
    parseEntries(data);

  // Collect all nodes that appear in effective edges
  const allEffectiveNodes = new Set();
  const childrenMap = {};

  for (const [parent, child] of effectiveEdges) {
    allEffectiveNodes.add(parent);
    allEffectiveNodes.add(child);
    if (!childrenMap[parent]) childrenMap[parent] = [];
    childrenMap[parent].push(child);
  }

  // Build groups via Union-Find on effective edges
  const uf = makeUF([...allEffectiveNodes]);
  for (const [parent, child] of effectiveEdges) {
    uf.union(parent, child);
  }

  // Cluster nodes into groups keyed by UF representative
  const groups = {};
  for (const node of allEffectiveNodes) {
    const rep = uf.find(node);
    if (!groups[rep]) groups[rep] = new Set();
    groups[rep].add(node);
  }

  const hierarchies = [];

  for (const groupNodes of Object.values(groups)) {
    const sortedNodes = [...groupNodes].sort();

    // Find roots: nodes with no parent in this group
    const roots = sortedNodes.filter((n) => parentMap[n] === undefined);

    // If no external root → pure cycle group; pick lex-smallest node as root
    const treeRoot = roots.length > 0 ? roots[0] : sortedNodes[0];

    // Cycle detection from the assigned root
    const cycleFound = detectCycle(treeRoot, childrenMap);

    if (cycleFound) {
      hierarchies.push({
        root: treeRoot,
        tree: {},
        has_cycle: true,
      });
    } else {
      const tree = { [treeRoot]: buildNestedTree(treeRoot, childrenMap) };
      const depth = calcDepth(treeRoot, childrenMap);
      hierarchies.push({ root: treeRoot, tree, depth });
    }
  }

  // Sort hierarchies by root label lexicographically
  hierarchies.sort((a, b) => a.root.localeCompare(b.root));

  // Summary
  const nonCyclic = hierarchies.filter((h) => !h.has_cycle);
  const cyclic = hierarchies.filter((h) => h.has_cycle);

  let largestTreeRoot = null;
  if (nonCyclic.length > 0) {
    const best = [...nonCyclic].sort((a, b) => {
      if (b.depth !== a.depth) return b.depth - a.depth;
      return a.root.localeCompare(b.root); // tiebreak: lex smallest
    });
    largestTreeRoot = best[0].root;
  }

  return {
    user_id: "SaiRamesh_7",
    email_id: "sp2610@srmist.edu.in",
    college_roll_number: "RA2311028010045",
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary: {
      total_trees: nonCyclic.length,
      total_cycles: cyclic.length,
      largest_tree_root: largestTreeRoot,
    },
  };
}

module.exports = { processHierarchy };
