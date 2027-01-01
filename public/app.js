// Wagner Family Archive — Interactive Archival Web App (v14)
// Perf: Places (globe.js) and illustrated stories (stories.js) load on demand, not before the Tree paints.
let createArchivalGlobe, GLOBE_PRESETS, MIGRATION_PATHWAYS, listPathways, getPathwayById;
let ILLUSTRATED_STORIES = [];
let _globeModPromise = null;
function loadGlobeModule() {
  if (!_globeModPromise) {
    _globeModPromise = import("./globe.js?v=63").then((m) => {
      ({ createArchivalGlobe, GLOBE_PRESETS, MIGRATION_PATHWAYS, listPathways, getPathwayById } = m);
      return m;
    }).catch((err) => { _globeModPromise = null; throw err; });
  }
  return _globeModPromise;
}
let _storiesModPromise = null;
let _storiesLoaded = false;
function _storiesModPromiseResolved() { return _storiesLoaded; }
function loadStoriesModule() {
  if (!_storiesModPromise) {
    _storiesModPromise = import("./stories.js?v=46").then((m) => {
      ILLUSTRATED_STORIES = m.ILLUSTRATED_STORIES || [];
      _storiesLoaded = true;
      return m;
    }).catch((err) => { _storiesModPromise = null; throw err; });
  }
  return _storiesModPromise;
}

const state = {
  data: null,
  view: "tree",            // tree | artifacts | timeline | places | summary
  branch: "all",           // all | wagner | granny | haas | patricia
  treeLayout: "fan",
  familyFocus: "all",   // all (unified 360) | wagner (Luke & Nate) | brynna | meredith       // fan | pedigree | stories
  treeDepth: 34,
  maxGen: 34,
  selectedPersonId: null,
  lineagePath: [],
  lineageSet: new Set(),
  pedFocusId: null,
  storyChapterId: "omaha-boone-farm",
  storyBeatIdx: 0,
  personTab: "story",      // story | family | sources | notes
  artifactMode: "gallery", // gallery | index
  artifactFilter: "all",   // all | images | obituary | census | burial
  lightboxSourceId: null,
  lightboxList: [],
  lightboxZoomed: false,
  timelineMode: "stories", // legacy
  chronicleKind: "all",     // all | story | milestone
  chronicleEra: "all",      // all | pre1800 | 1800s | 1900-1949 | 1950-1999 | 2000-present
  chronicleBranch: "all",   // all | wagner | granny | haas | patricia | hale | hilgefort
  chronicleWildness: "all", // all | wildest | notable | roots
  chronicleSort: "wildest", // wildest | newest | oldest
  chronicleChapterId: null,
  chronicleBeatIdx: 0,
  chronicleExpanded: new Set(),
  chronicleItems: [],
  placesYearFilter: "all", // all | pre1800 | 1800s | 1900s
  selectedPlaceId: null,
  selectedCluster: null,
  globePreset: "atlantic",
  pathwaysEnabled: true,
  activePathwayId: "haas",
  activeStopIndex: 0,
  pathwayPlaying: false,
  pathwayPlayTimer: null,
  journeyUi: { year: "", place: "", title: "", stopIndex: 0, stopCount: 0, playing: false, mode: "dwell" },
  // v36: Pop's two lines (January & Salladay + Jasper Wagners) always render simultaneously.
  notableChainId: "luke-to-brynna-closest",
  notableSharedSide: "luke",
  activeStoryId: null,
  // Pan/zoom state for Tree view
  tx: 0,
  ty: 0,
  scale: 1,
  fitScale: 1,
  dragging: false,
  dragStartX: 0,
  dragStartY: 0,
  dragOriginX: 0,
  dragOriginY: 0,
  didDrag: false,
  globe: null,
  semLabels: [],
  treeAnim: null,
  activeEra: "full",
  fanCenterId: null,      // v19: "Center Fan Here" re-root
  fanCenterReturn: null,
  peekPersonId: null,
  fanScene: null,         // v20: native Retina HTML5 <canvas> fan scene
  hoveredPersonId: null
};

// Lookups populated on load
const byId = { people: new Map(), places: new Map(), sources: new Map(), branches: new Map(), ahnen: new Map() };

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getBranch(id) {
  return byId.branches.get(id) || { id: "wagner", name: "Wagner", color: "#c8a97e", softColor: "#f3ece1", inkColor: "#785a32" };
}

function lifespan(p) {
  if (!p) return "";
  if (p.living) return "Living";
  const b = p.birthYear ? String(p.birthYear) : "?";
  const d = p.deathYear ? String(p.deathYear) : (p.deathDate || "");
  if (!p.birthYear && !d) return "";
  return d ? `${b} – ${d}` : `b. ${b}`;
}

function initials(name) {
  let clean = String(name || "")
    .replace(/\s*\([^)]*\)/g, " ")
    .split(",")[0]
    .replace(/["“”][^"“”]*["“”]/g, " ")
    .replace(/["“”()]/g, " ")
    .trim();
  let parts = clean.split(/\s+/).filter(Boolean);
  const PREFIXES = /^(sgt|tsgt|rev|sir|dr|1lt|2lt|king|queen|lady|lord|capt|col|maj|pvt|cpl|gen|lt|hon|st|saint)\.?$/i;
  const SUFFIXES = /^(sr|jr|ii|iii|iv|v|esq)\.?$/i;
  while (parts.length > 1 && PREFIXES.test(parts[0])) parts.shift();
  while (parts.length > 1 && SUFFIXES.test(parts[parts.length - 1])) parts.pop();
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function statusBadgeHtml(status) {
  const s = String(status || "compiled").toLowerCase();
  if (s === "documented") return '<span class="badge badge-documented"><span class="badge-dot"></span>Primary Source</span>';
  if (s === "tentative") return '<span class="badge badge-tentative"><span class="badge-dot"></span>Tentative</span>';
  if (s === "family") return '<span class="badge badge-family"><span class="badge-dot"></span>Family Record</span>';
  return '<span class="badge badge-compiled"><span class="badge-dot"></span>Compiled Pedigree</span>';
}

function matchesBranch(branchId) {
  if (state.branch === "all") return true;
  return branchId === state.branch;
}

function personMatchesBranch(p) {
  if (state.branch === "all") return true;
  if (p.id === "p-luke-wagner" || p.id === "p-nate-wagner") return true;
  if (p.id === "p-mike-wagner" && (state.branch === "wagner" || state.branch === "granny")) return true;
  if (p.id === "p-jennifer-haas" && (state.branch === "haas" || state.branch === "patricia")) return true;
  return p.branch === state.branch;
}

const FAMILY_FOCUS = {
  all: { root: "p-luke-wagner", label: "All Together", sub: "Luke & Nate · Brynna Hale · Meredith Hilgefort" },
  wagner: { root: "p-luke-wagner", label: "Luke & Nate Wagner", sub: "Wagner · Brittain/Boger · Haas · Wibbels" },
  brynna: { root: "p-brynna-hale", label: "Brynna Hale & Family", sub: "Mandy (Jones) · Hale · Higginbotham · Mt. Carmel & Robinson, IL" },
  meredith: { root: "p-meredith-hilgefort", label: "Meredith Hilgefort & Family", sub: "Hilgefort · Leinenbach · Friedrich · Nauman" },
};
function fanRootId() {
  if (state.fanCenterId && byId.people.has(state.fanCenterId)) return state.fanCenterId;
  const f = FAMILY_FOCUS[state.familyFocus] || FAMILY_FOCUS.all;
  return byId.people.has(f.root) ? f.root : (state.data.meta.rootPersonId || "p-luke-wagner");
}
function setFamilyFocus(key) {
  if (!FAMILY_FOCUS[key]) return;
  state.fanCenterId = null;
  state.fanCenterReturn = null;
  state.familyFocus = key;
  computeAncestorPaths();
  state.pedFocusId = fanRootId();
  state.lineagePath = [];
  updateBranchButton();
}

const POP_BLOOD_PARENTS = ["p-lawrence-january", "p-sallady-mother"];
const POP_NAME_PARENTS = ["p-alfred-george-wagner", "p-virginia-boyer-wagner"];
const POP_LINE_META = {
  blood: {
    key: "blood",
    short: "January & Salladay",
    title: "January & Salladay",
    banner: "JANUARY & SALLADY",
    bannerCompact: "JANUARY",
    fill: "#CFA05B",
    outerFill: "#C59348",
    ink: "#785a32",
    pillBg: "rgba(252, 247, 236, 0.96)",
    pillStroke: "rgba(197, 147, 72, 0.6)",
    pillInk: "#6b5226",
  },
  name: {
    key: "name",
    short: "Jasper Wagners",
    title: "Jasper Wagners",
    banner: "JASPER WAGNERS",
    bannerCompact: "WAGNERS",
    fill: "#D3A766",
    outerFill: "#C99A50",
    ink: "#785a32",
    pillBg: "rgba(252, 247, 236, 0.96)",
    pillStroke: "rgba(197, 147, 72, 0.6)",
    pillInk: "#6b5226",
  },
};

function effectiveParentsOf(p) {
  if (!p) return [];
  if (p.id === "p-steve-wagner") {
    return [...POP_BLOOD_PARENTS, ...POP_NAME_PARENTS].filter((id) => byId.people.has(id));
  }
  return p.parents || [];
}

function splitParentsForLayout(p, a0, a1, leafCount, inheritedPopBranch) {
  const pars = effectiveParentsOf(p);
  // v36: Pop (Steve Wagner) branches simultaneously into two named sub-arcs:
  // Left sub-arc = January & Salladay, Right sub-arc = Jasper Wagners
  if (p.id === "p-steve-wagner") {
    const bloodIds = POP_BLOOD_PARENTS.filter((id) => byId.people.has(id));
    const nameIds = POP_NAME_PARENTS.filter((id) => byId.people.has(id));
    const span = a1 - a0;
    const gap = span * 0.018;
    const mid = a0 + span * 0.52;
    const out = [];
    const allocPair = (ids, lo, hi, tag, bitPrefix) => {
      if (!ids.length) return;
      if (ids.length === 1) {
        out.push([ids[0], lo, hi, bitPrefix + "0", tag]);
        return;
      }
      const lf = leafCount(ids[0], new Set());
      const lm = leafCount(ids[1], new Set());
      const w = Math.min(0.68, Math.max(0.32, lf / (lf + lm)));
      const m = lo + (hi - lo) * w;
      out.push([ids[0], lo, m, bitPrefix + "0", tag]);
      out.push([ids[1], m, hi, bitPrefix + "1", tag]);
    };
    if (bloodIds.length && nameIds.length) {
      allocPair(bloodIds, a0, mid - gap / 2, "blood", "b");
      allocPair(nameIds, mid + gap / 2, a1, "name", "n");
    } else if (bloodIds.length) {
      allocPair(bloodIds, a0, a1, "blood", "b");
    } else if (nameIds.length) {
      allocPair(nameIds, a0, a1, "name", "n");
    }
    return out;
  }
  const fId = pars[0] && byId.people.has(pars[0]) ? pars[0] : null;
  const mId = pars[1] && byId.people.has(pars[1]) ? pars[1] : null;
  let w = 0.5;
  if (fId && mId) {
    const lf = leafCount(fId, new Set());
    const lm = leafCount(mId, new Set());
    w = Math.min(0.68, Math.max(0.32, lf / (lf + lm)));
  }
  const mid = a0 + (a1 - a0) * w;
  // v19: a lone known parent inherits the child's FULL span (no wasted empty half)
  if (fId && !mId) return [[fId, a0, a1, "0", inheritedPopBranch || null]];
  if (mId && !fId) return [[mId, a0, a1, "1", inheritedPopBranch || null]];
  const res = [];
  if (fId) res.push([fId, a0, mid, "0", inheritedPopBranch || null]);
  if (mId) res.push([mId, mid, a1, "1", inheritedPopBranch || null]);
  return res;
}

function focusPopLines() {
  if (state.view !== "tree") setView("tree");
  if (state.treeLayout === "fan" && state.fanScene) {
    const popW = state.fanScene.byPerson.get("p-steve-wagner");
    if (popW) {
      // Frame Pop + both of his dual-heritage sub-branches cleanly
      const vw = window.innerWidth, vh = window.innerHeight;
      const isMob = vw <= 700;
      const targetS = isMob ? 1.55 : 1.95;
      const focusR = popW.r1 + 26;
      const pt = polar(state.fanScene.cx, state.fanScene.cy, focusR, popW.aMidDeg);
      animateTreeTo(vw / 2 - pt.x * targetS, vh * 0.50 - pt.y * targetS, targetS, 440);
      return;
    }
  }
  if (state.treeLayout === "pedigree") {
    state.pedFocusId = "p-steve-wagner";
    renderTreeView(false);
    return;
  }
  focusPersonInTree("p-steve-wagner");
}

function computeAncestorPaths() {
  byId.paths = new Map();
  byId.byGen = new Map();
  byId.fanSlots = new Map();
  const rootId = fanRootId();
  const leavesMemo = new Map();
  const leafCount = (id, stack) => {
    if (leavesMemo.has(id)) return leavesMemo.get(id);
    const p = byId.people.get(id);
    if (!p || stack.has(id)) return 1;
    stack.add(id);
    let n = 0;
    for (const pid of effectiveParentsOf(p)) {
      if (pid && byId.people.has(pid)) n += leafCount(pid, stack);
    }
    stack.delete(id);
    const v = Math.max(1, n);
    leavesMemo.set(id, v);
    return v;
  };
  const root = byId.people.get(rootId);
  byId.paths.set(rootId, { gen: 0, path: "", frac: 0.5, span: 1, a0: 0, a1: 1, popBranch: null });
  byId.fanSlots.set(rootId, { a0: 0, a1: 1, gen: 0 });
  // Every ancestor of P is strictly trapped inside P's own angular slice.
  const walk = (id, gen, a0, a1, path, popBranch) => {
    const p = byId.people.get(id);
    if (!p || gen >= 60) return;
    const kids = splitParentsForLayout(p, a0, a1, leafCount, popBranch);
    for (const [pid, s0, s1, bit, pBranch] of kids) {
      if (!pid || byId.paths.has(pid)) continue;
      const ngen = gen + 1;
      const rec = { gen: ngen, path: path + bit, frac: (s0 + s1) / 2, span: s1 - s0, a0: s0, a1: s1, popBranch: pBranch };
      byId.paths.set(pid, rec);
      byId.fanSlots.set(pid, { a0: s0, a1: s1, gen: ngen });
      if (!byId.byGen.has(ngen)) byId.byGen.set(ngen, []);
      byId.byGen.get(ngen).push({ person: byId.people.get(pid), ...rec });
      walk(pid, ngen, s0, s1, path + bit, pBranch);
    }
  };
  if (root) walk(rootId, 0, 0, 1, "", null);
  byId.unified = false;
  widenCurrentFan();
}

// v17: unified 360° all-families canvas. Upper arc = Luke & Nate's ancestors,
// lower-left wing = Brynna Hale's family, lower-right wing = Meredith Hilgefort's family.
const UNIFIED_WINGS = {
  wagner: [-185, 5],    // 190° upper arc
  meredith: [15, 85],   // 70° lower-right (below Nate)
  brynna: [95, 165],    // 70° lower-left (below Luke)
};
function isUnifiedFan() { return (state.familyFocus || "all") === "all" && !(state.fanCenterId && byId.people.has(state.fanCenterId)); }
function isCenteredFan() { return !!(state.fanCenterId && byId.people.has(state.fanCenterId)); }

function layoutAncestors(rootId) {
  const leavesMemo = new Map();
  const leafCount = (id, stack) => {
    if (leavesMemo.has(id)) return leavesMemo.get(id);
    const p = byId.people.get(id);
    if (!p || stack.has(id)) return 1;
    stack.add(id);
    let n = 0;
    for (const pid of effectiveParentsOf(p)) if (pid && byId.people.has(pid)) n += leafCount(pid, stack);
    stack.delete(id);
    const v = Math.max(1, n);
    leavesMemo.set(id, v);
    return v;
  };
  const slots = new Map();
  const seen = new Set([rootId]);
  slots.set(rootId, { gen: 0, a0: 0, a1: 1, popBranch: null });
  const walk = (id, gen, a0, a1, popBranch) => {
    const p = byId.people.get(id);
    if (!p || gen >= 60) return;
    const kids = splitParentsForLayout(p, a0, a1, leafCount, popBranch);
    for (const [pid, s0, s1, , pBranch] of kids) {
      if (!pid || seen.has(pid)) continue;
      seen.add(pid);
      slots.set(pid, { gen: gen + 1, a0: s0, a1: s1, popBranch: pBranch });
      walk(pid, gen + 1, s0, s1, pBranch);
    }
  };
  if (byId.people.has(rootId)) walk(rootId, 0, 0, 1, null);
  return slots;
}

const _computeAncestorPathsSolo = computeAncestorPaths;
computeAncestorPaths = function () {
  if (!isUnifiedFan() || !state.data) return _computeAncestorPathsSolo();
  byId.paths = new Map();
  byId.byGen = new Map();
  byId.fanSlots = new Map();
  byId.unified = true;
  const add = (id, gen, deg0, deg1, wing, popBranch) => {
    if (!byId.people.has(id) || byId.paths.has(id)) return;
    const rec = { gen, path: "", frac: 0, span: 0, a0: deg0, a1: deg1, deg0, deg1, wing, popBranch: popBranch || null };
    byId.paths.set(id, rec);
    byId.fanSlots.set(id, { a0: deg0, a1: deg1, gen });
    if (gen === 0) return;
    if (!byId.byGen.has(gen)) byId.byGen.set(gen, []);
    byId.byGen.get(gen).push({ person: byId.people.get(id), ...rec });
  };
  // Upper arc: Luke & Nate share every ancestor
  const [w0, w1] = UNIFIED_WINGS.wagner;
  add("p-luke-wagner", 0, w0, w1, "wagner", null);
  for (const [id, sl] of layoutAncestors("p-luke-wagner")) {
    if (id === "p-luke-wagner") continue;
    add(id, sl.gen, w0 + sl.a0 * (w1 - w0), w0 + sl.a1 * (w1 - w0), "wagner", sl.popBranch);
  }
  if (byId.people.has("p-nate-wagner")) byId.paths.set("p-nate-wagner", byId.paths.get("p-luke-wagner"));
  // Lower wings: partner sits in ring 1, their ancestors radiate outward (ring = gen + 1)
  for (const [wing, rootId] of [["brynna", "p-brynna-hale"], ["meredith", "p-meredith-hilgefort"]]) {
    if (!byId.people.has(rootId)) continue;
    const [d0, d1] = UNIFIED_WINGS[wing];
    for (const [id, sl] of layoutAncestors(rootId)) {
      add(id, sl.gen + 1, d0 + sl.a0 * (d1 - d0), d0 + sl.a1 * (d1 - d0), wing);
    }
  }
  widenCurrentFan();
};


// ===== v19: readable deep-generation ribbons =====
// Ring radii shared by layout + renderer so minimum arc widths match the drawn rings.
function fanRadii(maxGen) {
  const radii = [78];
  for (let g = 1; g <= maxGen; g++) {
    let rw;
    // Keep close generations thick and readable; compress outer rings so long
    // branches don't dominate the default fit (outliers fade instead).
    if (maxGen <= 7) rw = g <= 2 ? 76 : g <= 4 ? 66 : g <= 6 ? 56 : 48;
    else if (maxGen <= 11) rw = g <= 2 ? 68 : g <= 4 ? 58 : g <= 7 ? 44 : 32;
    else rw = g <= 2 ? 62 : g <= 4 ? 52 : g <= 7 ? 36 : g <= 14 ? 20 : g <= 24 ? 12 : 8;
    radii.push(radii[g - 1] + rw);
  }
  return radii;
}
function fanMaxGenForLayout() {
  const deepest = Math.max(1, ...Array.from(byId.byGen.keys()));
  return Math.min(state.maxGen || 34, Math.max(deepest, fanRootId() === "p-luke-wagner" ? (state.maxGen || 44) : 3));
}
// Minimum readable arc width in SVG units, eased in from generation 6 outward.
function fanMinArcPx(g) {
  if (g < 6) return 0;
  const vw = (typeof window !== "undefined" && window.innerWidth) || 390;
  const base = vw <= 430 ? 20 : vw <= 820 ? 22 : 24; // phone-aware target ribbon width
  const t = Math.min(1, (g - 5) / 5);
  return base * (0.55 + 0.45 * t);
}
/*
 * Widen thin populated wedges into FREE angular space only.
 * Pass A (hierarchical): a wedge may grow inside its own parent's span (keeps branch direction).
 * Pass B (ring-level): deep chains still thin may borrow empty gaps on their ring, bounded by
 *   the midpoint to neighbouring wedges, so nothing ever overlaps or crosses a branch.
 * items: [{ id, gen, parent, d0, d1 }] in degrees; bounds: Map wing -> [lo, hi]
 */
function widenRibbons(items, radii, boundsOf) {
  const byGen = new Map();
  const byIdW = new Map();
  for (const it of items) {
    it.od0 = it.d0; it.od1 = it.d1;
    byIdW.set(it.id, it);
    if (!byGen.has(it.gen)) byGen.set(it.gen, []);
    byGen.get(it.gen).push(it);
  }
  const gens = Array.from(byGen.keys()).sort((a, b) => a - b);
  const rMidOf = (g) => ((radii[g - 1] ?? radii[radii.length - 2]) + (radii[g] ?? radii[radii.length - 1])) / 2;
  const minDegOf = (g) => fanMinArcPx(g) / rMidOf(g) * 180 / Math.PI;
  const setSpan = (it, c, w, lo, hi) => {
    w = Math.min(w, hi - lo);
    let a = c - w / 2, b = c + w / 2;
    if (a < lo) { b += lo - a; a = lo; }
    if (b > hi) { a -= b - hi; b = hi; }
    it.d0 = Math.max(lo, a); it.d1 = Math.min(hi, b);
  };
  // Pass A
  for (const g of gens) {
    const minDeg = minDegOf(g);
    if (minDeg <= 0) continue;
    const groups = new Map();
    for (const it of byGen.get(g)) {
      const key = it.parent || "__root";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(it);
    }
    for (const [pid, kids] of groups) {
      const par = byIdW.get(pid);
      kids.sort((a, b) => (a.od0 + a.od1) - (b.od0 + b.od1));
      for (let i = 0; i < kids.length; i++) {
        const it = kids[i];
        const w = it.d1 - it.d0;
        if (w >= minDeg) continue;
        let lo, hi;
        if (par) { lo = par.d0; hi = par.d1; }
        else { const b = boundsOf(it); lo = b[0]; hi = b[1]; }
        if (kids.length > 1) {
          if (i > 0) lo = Math.max(lo, (kids[i - 1].od1 + it.od0) / 2);
          if (i < kids.length - 1) hi = Math.min(hi, (it.od1 + kids[i + 1].od0) / 2);
        }
        const c = (it.d0 + it.d1) / 2;
        lo = Math.min(lo, it.d0); hi = Math.max(hi, it.d1);
        setSpan(it, c, Math.min(minDeg, hi - lo), lo, hi);
      }
    }
  }
  // Pass B
  for (const g of gens) {
    if (g < 7) continue;
    const minDeg = minDegOf(g);
    const arr = byGen.get(g).slice().sort((a, b) => (a.d0 + a.d1) - (b.d0 + b.d1));
    const snap = arr.map((it) => [it.d0, it.d1]);
    const gap = Math.min(0.35, minDeg * 0.08);
    for (let i = 0; i < arr.length; i++) {
      const it = arr[i];
      const w = snap[i][1] - snap[i][0];
      if (w >= minDeg) continue;
      const c = (snap[i][0] + snap[i][1]) / 2;
      const bnd = boundsOf(it);
      let lo = bnd[0], hi = bnd[1];
      if (i > 0) lo = Math.max(lo, (snap[i - 1][1] + snap[i][0]) / 2 + gap / 2);
      if (i < arr.length - 1) hi = Math.min(hi, (snap[i][1] + snap[i + 1][0]) / 2 - gap / 2);
      // neighbours in other wings: bounds already limit; but a wing neighbour may sit outside bounds check
      lo = Math.min(lo, snap[i][0]); hi = Math.max(hi, snap[i][1]);
      setSpan(it, c, Math.min(minDeg, hi - lo), lo, hi);
    }
  }
}
function applyWidenedToRecords(items, toStored) {
  for (const it of items) {
    const [a0, a1] = toStored(it.d0, it.d1);
    const rec = byId.paths.get(it.id);
    if (rec) {
      rec.a0 = a0; rec.a1 = a1;
      if (rec.deg0 !== undefined) { rec.deg0 = it.d0; rec.deg1 = it.d1; }
      rec.span = a1 - a0; rec.frac = (a0 + a1) / 2;
    }
    const fs = byId.fanSlots.get(it.id);
    if (fs) { fs.a0 = a0; fs.a1 = a1; }
    for (const arr of byId.byGen.values()) {
      // handled below via index
    }
  }
  const map = new Map(items.map((it) => [it.id, it]));
  for (const arr of byId.byGen.values()) {
    for (const e of arr) {
      const it = map.get(e.person.id);
      if (!it) continue;
      const [a0, a1] = toStored(it.d0, it.d1);
      e.a0 = a0; e.a1 = a1;
      if (e.deg0 !== undefined) { e.deg0 = it.d0; e.deg1 = it.d1; }
      e.span = a1 - a0; e.frac = (a0 + a1) / 2;
    }
  }
}
function parentInFan(id) {
  // the fan-child's parent is the person whose parents include id and who is on the fan one ring inward
  const rec = byId.paths.get(id);
  if (!rec) return null;
  for (const [pid, pr] of byId.paths) {
    if (pr.gen !== rec.gen - 1) continue;
    const p = byId.people.get(pid);
    if (p && (p.parents || []).includes(id)) return pid;
  }
  return null;
}
function widenCurrentFan() {
  if (!byId.byGen || !byId.byGen.size) return;
  const unified = !!byId.unified && isUnifiedFan();
  const centered = isCenteredFan();
  const startAngle = unified ? -180 : centered ? -180 : -210;
  const endAngle = unified ? 180 : centered ? 180 : 30;
  const totalSpan = endAngle - startAngle;
  const radii = fanRadii(fanMaxGenForLayout());
  const items = [];
  for (const [g, arr] of byId.byGen) {
    for (const e of arr) {
      const d0 = unified ? e.deg0 : startAngle + e.a0 * totalSpan;
      const d1 = unified ? e.deg1 : startAngle + e.a1 * totalSpan;
      items.push({ id: e.person.id, gen: g, wing: e.wing || "solo", d0, d1, parent: null });
    }
  }
  const ids = new Set(items.map((i) => i.id));
  for (const it of items) {
    const pid = parentInFan(it.id);
    it.parent = pid && ids.has(pid) ? pid : null;
  }
  widenRibbons(items, radii, (it) => unified ? (UNIFIED_WINGS[it.wing] || [-180, 180]) : [startAngle, endAngle]);
  applyWidenedToRecords(items, unified ? (d0, d1) => [d0, d1] : (d0, d1) => [(d0 - startAngle) / totalSpan, (d1 - startAngle) / totalSpan]);
}

function getLineagePath(targetId) {
  const rootId = state.data?.meta?.rootPersonId || "p-luke-wagner";
  if (!targetId || !byId.people.has(targetId)) return [];
  if (targetId === rootId) return [rootId];
  // BFS upward through parents first (shortest direct ancestor chain)
  const visited = new Set([rootId]);
  const prev = new Map();
  const q = [rootId];
  while (q.length) {
    const cur = q.shift();
    if (cur === targetId) break;
    const p = byId.people.get(cur);
    if (!p) continue;
    for (const parId of effectiveParentsOf(p)) {
      if (parId && byId.people.has(parId) && !visited.has(parId)) {
        visited.add(parId);
        prev.set(parId, cur);
        q.push(parId);
      }
    }
  }
  if (!prev.has(targetId)) {
    // Fallback BFS across all family edges (siblings/spouses/children)
    const visited2 = new Set([rootId]);
    const prev2 = new Map();
    const q2 = [rootId];
    while (q2.length) {
      const cur = q2.shift();
      if (cur === targetId) break;
      const p = byId.people.get(cur);
      if (!p) continue;
      const neighbors = [...(p.parents || []), ...(p.children || []), ...(p.spouses || []), ...(p.partners || [])];
      for (const nid of neighbors) {
        if (nid && byId.people.has(nid) && !visited2.has(nid)) {
          visited2.add(nid);
          prev2.set(nid, cur);
          q2.push(nid);
        }
      }
    }
    if (!prev2.has(targetId)) return [rootId, targetId];
    const path = [];
    let c = targetId;
    while (c) { path.push(c); c = prev2.get(c); }
    return path.reverse();
  }
  const path = [];
  let c = targetId;
  while (c) { path.push(c); c = prev.get(c); }
  return path.reverse();
}

function applyLineageHighlight() {
  const hasLineage = state.lineagePath.length > 0;
  const targetId = state.lineagePath[state.lineagePath.length - 1] || state.selectedPersonId;
  const wedges = document.querySelectorAll(".fan-wedge");
  wedges.forEach((w) => {
    const pid = w.dataset.person;
    const onPath = hasLineage && state.lineageSet.has(pid);
    w.classList.toggle("is-selected", pid === targetId);
    w.classList.toggle("is-on-path", onPath);
    w.classList.toggle("is-off-path", hasLineage && !onPath);
  });
  if (state.view === "tree" && state.treeLayout === "fan") {
    requestFanRender();
  }
}

function clearLineageHighlight() {
  state.lineagePath = [];
  state.lineageSet = new Set();
  applyLineageHighlight();
}

function normalizeAdditionalImage(item) {
  if (!item) return null;
  if (typeof item === "string") {
    return { image: item, caption: "", kind: "" };
  }
  if (typeof item === "object" && item.image) {
    return { image: String(item.image), caption: String(item.caption || ""), kind: String(item.kind || "") };
  }
  return null;
}

/** Explicit curated face photos only — verified by eye. portraitKind in data is unreliable. */
const CURATED_FACE_BY_PERSON = {
  "p-jennifer-haas": "/artifacts/parents/jennifer-wagner-inspirivity-2018.jpg",
  // bifma crops cleaner on the face than the wide DCFP office shot
  "p-mike-wagner": "/artifacts/parents/mike-wagner-bifma.jpg",
  "p-willie-haas": "/artifacts/portraits/charles-willie-haas-obit.jpg",
  "p-marilyn-haas": "/artifacts/portraits/marilyn-rose-haas-gutgsell-vinson-obit.jpg",
  "p-patricia-haas": "/artifacts/portraits/patricia-v-haas-obit-portrait.jpg",
  "p-john-g-wibbels": "/artifacts/portraits/john-george-wibbels-memorial-portrait-findagrave.jpg",
  "p-mary-ann-jerger": "/artifacts/portraits/mary-ann-jerger-haas-portrait-findagrave.jpg",
  // Verified by eye: nate-tree records are clear people portraits (not documents).
  "p-glen-brock-brittain": "/nate-tree/assets/records/glen.jpg",
  "p-betty-nadine-boger": "/nate-tree/assets/records/betty.jpg",
  "p-charles-january": "/artifacts/portraits/charles-haston-january-portrait-findagrave.jpg",
  "p-lois-hale": "/assets/brynna-paternal/lois-bernice-pollard-hale-portrait.jpg",
  "p-darla-ann-pavey-higginbotham": "/assets/brynna-maternal/fg-188196036-darla-ann-higginbotham.jpg",
  "p-frances-wagner-bauer": "/assets/steve-mom/frances-m-bauer-wagner.jpg",
  // Tagged gravestone in data — these are real people photos (looked at).
  "p-mary-ann-thompson-lewis": "/assets/brynna-maternal/fg-25284576-mary-ann-thompson-lewis.jpg",
  "p-john-calvin-lewis": "/assets/brynna-maternal/fg-25284649-john-calvin-lewis.jpg",
  "p-amy-adelia-lewis-higginbotham": "/assets/brynna-maternal/fg-25289534-amy-adelia-lewis.jpg",
  "p-john-william-higginbotham": "/assets/brynna-maternal/fg-25290087-john-william-higginbotham.jpg",
  "p-william-otto-higginbotham": "/assets/brynna-maternal/fg-25331513-william-otto-higginbotham.jpg",
  "p-hobart-junior-sanders": "/assets/brynna-maternal/fg-84757771-hobart-junior-sanders.jpg",
};

const CURATED_FACE_URLS = new Set(Object.values(CURATED_FACE_BY_PERSON));

function isGraveOrMarkerImage(url, kind = "", sourceType = "") {
  const u = String(url || "").toLowerCase();
  const k = String(kind || "").toLowerCase();
  const t = String(sourceType || "").toLowerCase();
  if (CURATED_FACE_URLS.has(String(url || ""))) return false;
  if (k === "gravestone" || k === "grave" || k === "marker" || k === "headstone") return true;
  if (/gravestone|headstone|tombstone|grave-marker|memorial-marker/.test(k)) return true;
  if (/burial|gravestone|headstone/.test(t)) return true;
  if (/gravestone|grave-marker|headstone|tombstone/.test(u)) return true;
  // Most Find-a-Grave fg-* assets in this archive are stones; curated faces are allowlisted above.
  if (/\/fg-\d+/.test(u) && !CURATED_FACE_URLS.has(String(url || ""))) return true;
  if (/\/nate-tree\/assets\/records\/(pocket_|census|draft|baptism|b\d+)/.test(u)) return true;
  if (/census|draft-card|certificate|passenger|courthouse|deed|index-card|pocket_/.test(u)) return true;
  return false;
}

/** Avatar/face surface: curated list only. */
function personFaceImage(p) {
  if (!p) return null;
  return CURATED_FACE_BY_PERSON[p.id] || null;
}

function avatarCropClass(personId, img) {
  if (!img) return "";
  if (personId === "p-mike-wagner") return " avatar-crop-mike";
  if (personId === "p-amy-adelia-lewis-higginbotham") return " avatar-crop-amy";
  if (personId === "p-john-william-higginbotham") return " avatar-crop-jwh";
  if (personId === "p-mary-ann-thompson-lewis") return " avatar-crop-mat";
  return "";
}

function personAvatarHtml(p, sizeClass = "", { faceOnly = true } = {}) {
  const b = getBranch(p.branch);
  const img = faceOnly ? personFaceImage(p) : (personFaceImage(p) || p.portrait || p.photo || "");
  const cropClass = avatarCropClass(p.id, img);
  const cls = "person-avatar" + (sizeClass ? " " + sizeClass : "") + cropClass + (img ? " has-photo" : "");
  if (img) {
    return `<div class="${cls}" data-init="${esc(initials(p.name))}" data-bg="${b.softColor}" data-ink="${b.inkColor}"><img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy" decoding="async" onerror="var w=this.parentElement;if(w){w.classList.remove('has-photo');w.style.background=w.dataset.bg;w.style.color=w.dataset.ink;w.textContent=w.dataset.init;}" /></div>`;
  }
  return `<div class="${cls}" style="background:${b.softColor};color:${b.inkColor};">${esc(initials(p.name))}</div>`;
}

function placeLabelOf(idOrObj) {
  if (!idOrObj) return "";
  if (typeof idOrObj === "string" && !idOrObj.startsWith("pl-")) return idOrObj;
  const pl = typeof idOrObj === "string" ? byId.places.get(idOrObj) : idOrObj;
  return pl ? (pl.shortName || pl.name || "") : "";
}

function storyYearOf(st) {
  if (!st) return null;
  if (Number.isFinite(st.year)) return st.year;
  const m = String(st.dateLabel || "").match(/(\d{3,4})/);
  return m ? Number(m[1]) : null;
}

/** Silent living-birth floor for story filtering only — never shown in the UI. */
function livingStoryYearFloor(p) {
  const now = new Date().getFullYear();
  const centuryFloor = now - 100;
  let parentFloor = null;
  for (const id of p.parents || []) {
    const par = byId.people.get(id);
    if (par && Number.isFinite(par.birthYear)) {
      const cand = par.birthYear + 15;
      if (parentFloor == null || cand > parentFloor) parentFloor = cand;
    }
  }
  if (parentFloor == null) return centuryFloor;
  return Math.max(centuryFloor, parentFloor);
}

function personLifeWindow(p) {
  const now = new Date().getFullYear();
  if (p.living) {
    // Prefer a real birth year. Otherwise use a silent estimate:
    // max(currentYear - 100, parentBirthYear + 15) — never displayed.
    const start = p.birthYear || livingStoryYearFloor(p);
    return { start, end: now + 1 };
  }
  const start = p.birthYear || 0;
  let end = p.deathYear || now;
  if (!p.deathYear && p.deathDate) {
    const m = String(p.deathDate).match(/(\d{4})/);
    if (m) end = Number(m[1]);
  }
  return { start, end };
}

function personNameMentions(p, text) {
  const hay = String(text || "");
  if (!hay) return false;
  const given = String(p.givenName || "").split(/\s+/)[0] || String(p.name || "").split(/\s+/)[0] || "";
  const nick = String(p.nickname || "").trim();
  const sur = String(p.surname || "").trim();
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (given && given.length > 2 && new RegExp("\\b" + escRe(given) + "\\b", "i").test(hay)) return true;
  if (nick && nick.length > 1 && hay.toLowerCase().includes(nick.toLowerCase())) return true;
  // "Nana's Roots" style possessives
  if (nick && new RegExp("\\b" + escRe(nick) + "'s\\b", "i").test(hay)) return true;
  if (given && given.length > 2 && sur && new RegExp("\\b" + escRe(given) + "\\b[\\s\\S]{0,24}\\b" + escRe(sur) + "\\b", "i").test(hay)) return true;
  return false;
}

/** True when this person is only tagged as the living/descendant pack anchor. */
function isDescendantStoryAnchorOnly(st, personId) {
  const pe = st.people || [];
  if (!pe.includes(personId)) return true;
  if (pe.length <= 1) return false;
  const p = byId.people.get(personId);
  if (!p) return true;
  const hay = [st.title, st.summary, st.subtitle, st.uniqueHook].filter(Boolean).join(" ");
  const named = personNameMentions(p, hay);
  // First-of-many with no name in the copy = lineage packaging, not a personal story.
  if (pe[0] === personId && !named) return true;
  const origin = String(st.origin || "");
  if (pe[0] === personId && /brynna-|deep|ancestors|thin-bridge|medieval/i.test(origin) && !named) return true;
  return false;
}

/** Stories actually about this person (named in title, or primary subject). Max 3. */
function storiesAboutPerson(p, limit = 3) {
  if (!p) return [];
  const life = personLifeWindow(p);
  const scored = [];
  for (const st of state.data.stories || []) {
    if (!(st.people || []).includes(p.id)) continue;
    if (isDescendantStoryAnchorOnly(st, p.id)) continue;
    const y = storyYearOf(st);
    if (y != null) {
      if (life.start != null && y < life.start) continue;
      if (y > life.end + 1) continue;
    }
    const namedTitle = personNameMentions(p, st.title || "");
    const namedBody = personNameMentions(p, [st.summary, st.subtitle, st.uniqueHook].filter(Boolean).join(" "));
    const first = (st.people || [])[0] === p.id;
    // Must be primary subject or named in the title — body-only parentheticals don't count
    // (e.g. Nana must not get "Two Jasper Families… Mike & Jennifer").
    if (!first && !namedTitle) continue;
    let score = 0;
    if (namedTitle && first) score += 44;
    else if (namedTitle) score += 32;
    else if (first && namedBody) score += 24;
    else if (first) score += 14;
    if (y != null && life.start != null) score += Math.min(12, Math.max(0, (y - life.start) / 8));
    else if (y != null) score += 4;
    scored.push({ st, score, y: y || 0 });
  }
  scored.sort((a, b) => b.score - a.score || b.y - a.y);
  return scored.slice(0, limit).map((x) => x.st);
}

function personFactsHtml(p) {
  const rows = [];
  const push = (label, value) => {
    if (!value) return;
    rows.push('<div class="life-fact"><span class="life-fact-label">' + esc(label) + '</span><span class="life-fact-value">' + value + "</span></div>");
  };
  if (p.living) {
    const locs = (p.places || []).map((id) => placeLabelOf(id)).filter(Boolean);
    // Living: never birth dates/ages. Place once here as "Places" (not "Lives" —
    // linked places can be hometowns, not current residence).
    if (locs.length) push("Places", esc(locs.join(" · ")));
  } else {
    const bornPlace = placeLabelOf(p.birthPlace) || p.birthPlaceName || "";
    const diedPlace = placeLabelOf(p.deathPlace) || p.deathPlaceName || "";
    const born = [p.birthDate || (p.birthYear ? String(p.birthYear) : ""), bornPlace].filter(Boolean).join(" · ");
    const died = [p.deathDate || (p.deathYear ? String(p.deathYear) : ""), diedPlace].filter(Boolean).join(" · ");
    push("Born", esc(born));
    push("Died", esc(died));
    if (p.burialPlace) push("Burial", esc(p.burialPlace));
    const used = new Set([p.birthPlace, p.deathPlace].filter(Boolean));
    const lived = (p.places || [])
      .filter((id) => !used.has(id))
      .map((id) => placeLabelOf(id))
      .filter(Boolean);
    if (lived.length) push("Places", esc(lived.join(" · ")));
  }
  if (!rows.length) return "";
  return '<section class="life-facts" aria-label="Vital facts">' + rows.join("") + "</section>";
}

function bioPreviewText(summary, maxChars = 120) {
  const text = String(summary || "").trim();
  if (!text) return { preview: "", truncated: false };
  if (text.length <= maxChars) return { preview: text, truncated: false };
  let cut = text.slice(0, maxChars);
  // Prefer a word boundary; keep at least ~70% of the budget so short words don't over-trim.
  const soft = cut.replace(/\s+\S*$/, "");
  if (soft.length >= Math.floor(maxChars * 0.7)) cut = soft;
  // Don't leave a dangling 1–2 character token ("Mt", "A") before the ellipsis.
  cut = cut.replace(/\s+\S{1,2}$/, "");
  // Strip trailing punctuation/spaces so we never show "Jasper,…"
  cut = cut.replace(/[\s.,;:!?…]+$/u, "");
  return { preview: cut + "…", truncated: true };
}

function personBioHtml(p) {
  const summary = String(p.summary || "").trim();
  if (!summary) return "";
  const { preview, truncated } = bioPreviewText(summary, 118);
  return '<section class="dossier-bio-block">'
    + '<p class="dossier-bio is-collapsed" data-bio-full="' + esc(summary) + '" data-bio-short="' + esc(preview) + '">' + esc(preview) + "</p>"
    + (truncated ? '<button type="button" class="bio-more" data-bio-toggle="1">Read more</button>' : "")
    + "</section>";
}

function imageBasename(url) {
  return String(url || "").split("?")[0].split("/").pop() || "";
}
function sameArchiveImage(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const ba = imageBasename(a), bb = imageBasename(b);
  return !!(ba && bb && ba === bb);
}

function personExtraPhotosHtml(p, excludeUrl = "") {
  const extras = Array.isArray(p?.additionalImages) ? p.additionalImages : [];
  const items = extras.map(normalizeAdditionalImage).filter((x) => x?.image);
  const face = personFaceImage(p);
  const primary = face || p.portrait || p.photo || "";
  const seen = new Set();
  const seenBase = new Set();
  const markSeen = (url) => {
    if (!url) return;
    seen.add(url);
    const base = imageBasename(url);
    if (base) seenBase.add(base);
  };
  if (excludeUrl) markSeen(excludeUrl);
  if (face) markSeen(face);
  const ordered = [];
  const pushUnique = (imgObj, preferFront = false) => {
    if (!imgObj?.image) return;
    if (seen.has(imgObj.image) || sameArchiveImage(imgObj.image, excludeUrl) || sameArchiveImage(imgObj.image, face)) return;
    const base = imageBasename(imgObj.image);
    if (base && seenBase.has(base)) return;
    markSeen(imgObj.image);
    if (preferFront) ordered.unshift(imgObj);
    else ordered.push(imgObj);
  };
  // Archival plates only here — face/hero already shown above. Never pull another person's curated face.
  items.forEach((item) => {
    if (CURATED_FACE_URLS.has(item.image) && !sameArchiveImage(item.image, face)) return;
    pushUnique(item, !isGraveOrMarkerImage(item.image, item.kind));
  });
  // Own linked source images as archival plates — skip other people's face photos / hero dupes.
  (p.sources || []).map((id) => byId.sources.get(id)).filter((s) => s && s.image).forEach((s) => {
    if (CURATED_FACE_URLS.has(s.image) && !sameArchiveImage(s.image, face)) return;
    const about = s.people || [];
    if (about.length && !about.includes(p.id)) return;
    if (about.length > 1 && about[0] !== p.id) return;
    pushUnique({ image: s.image, caption: s.title || "", kind: s.type || "" }, false);
  });
  const final = ordered.slice(0, 8);
  if (!final.length) return "";
  const mixesRecords = final.some((imgObj) =>
    isGraveOrMarkerImage(imgObj.image, imgObj.kind) ||
    /record|census|draft|certificate|document|scan|newspaper|obit|clipping/i.test(String(imgObj.kind || "") + " " + String(imgObj.image || ""))
  );
  const stripLabel = mixesRecords ? "Photos & records" : "Photos";
  return '<section class="dossier-photos-wrap"><div class="dossier-section-eyebrow">' + stripLabel + "</div>"
    + '<div class="person-extra-photos">'
    + final.map((imgObj) => {
      const srcMatch = state.data.sources.find((s) => s.image === imgObj.image || sameArchiveImage(s.image, imgObj.image));
      const openAttr = srcMatch
        ? ' data-open-source="' + esc(srcMatch.id) + '"'
        : ' data-open-image="' + esc(imgObj.image) + '" data-open-title="' + esc(imgObj.caption || p.name) + '"';
      return '<button type="button" class="place-photo-thumb"' + openAttr + '>'
        + '<img src="' + esc(imgObj.image) + '" alt="' + esc(imgObj.caption || p.name) + '" loading="lazy" decoding="async" />'
        + (imgObj.caption ? '<span class="place-photo-cap">' + esc(imgObj.caption) + "</span>" : "")
        + "</button>";
    }).join("")
    + "</div></section>";
}

// Perf: the archive is split into archive-core.json (Tree/Search/Places) and archive-extra.json
// (profile notes, source write-ups, stories, book chapters). Extra loads right after first paint.
let archiveDetailsReady = false;
let archiveDetailsPromise = null;
const ARCHIVE_V = "68";

function indexArchiveData() {
  byId.branches.clear(); byId.places.clear(); byId.sources.clear(); byId.people.clear(); byId.ahnen.clear();
  state.data.branches.forEach((b) => byId.branches.set(b.id, b));
  state.data.places.forEach((pl) => byId.places.set(pl.id, pl));
  state.data.sources.forEach((s) => byId.sources.set(s.id, s));
  byId.stories = new Map();
  (state.data.stories || []).forEach((st) => byId.stories.set(st.id, st));
  byId.sharedAncestors = new Set(state.data.sharedAncestorIds || []);
  byId.thinBridgeIds = new Set();
  (state.data.notableChains || []).forEach((ch) => {
    (ch.thinBridgePersonIds || []).forEach((id) => byId.thinBridgeIds.add(id));
  });
  state.data.people.forEach((p) => {
    byId.people.set(p.id, p);
    if (p.ahnen) byId.ahnen.set(p.ahnen, p);
  });
}

function mergeArchiveExtra(extra) {
  for (const p of state.data.people) {
    const d = extra.people && extra.people[p.id];
    if (d) Object.assign(p, d);
  }
  for (const s of state.data.sources) {
    const d = extra.sources && extra.sources[s.id];
    if (d) Object.assign(s, d);
  }
  state.data.stories = extra.stories || [];
  state.data.chapters = extra.chapters || [];
  byId.stories = new Map();
  state.data.stories.forEach((st) => byId.stories.set(st.id, st));
  state.chronicleItems = buildUnifiedChronicle();
}

async function fetchFullArchive() {
  const res = await fetch("/data/archive.json?v=" + ARCHIVE_V);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

function loadArchiveDetails() {
  if (archiveDetailsPromise) return archiveDetailsPromise;
  archiveDetailsPromise = (async () => {
    try {
      const res = await fetch("/data/archive-extra.json?v=" + ARCHIVE_V);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const extra = await res.json();
      if (state.data.__split && extra.hash && state.data.__split !== extra.hash) throw new Error("split mismatch");
      mergeArchiveExtra(extra);
    } catch (err) {
      // Split files missing or out of date: fall back to the full archive so nothing is lost.
      console.warn("Archive details fallback:", err && err.message);
      const full = await fetchFullArchive();
      state.data = full;
      indexArchiveData();
      state.data.people.forEach((p) => { p._haystack = personSearchHaystack(p); });
      state.chronicleItems = buildUnifiedChronicle();
    }
    archiveDetailsReady = true;
  })();
  return archiveDetailsPromise;
}

function whenArchiveDetails(fn) {
  if (archiveDetailsReady) { fn(); return; }
  loadArchiveDetails().then(fn, fn);
}

async function init() {
  let core = null;
  try {
    const res = await fetch("/data/archive-core.json?v=" + ARCHIVE_V);
    if (res.ok) core = await res.json();
  } catch (e) { core = null; }
  if (core && core.__split) {
    state.data = core;
  } else {
    state.data = await fetchFullArchive();
    archiveDetailsReady = true;
  }

  indexArchiveData();
  state.maxGen = state.data.meta?.maxGeneration || 34;
  state.data.people.forEach((p) => { p._haystack = personSearchHaystack(p); });
  state.chronicleItems = buildUnifiedChronicle();
  state.treeDepth = state.maxGen;
  computeAncestorPaths();
  state.pedFocusId = state.data.meta.rootPersonId || "p-luke-wagner";

  const statEl = document.getElementById("archive-stat-pill");
  if (statEl) {
    const gens = (state.maxGen || 34) + 1;
    const earliest = state.data.meta.earliestYear || 1025;
    statEl.textContent = state.data.people.length + " people · " + gens + " gens · " + earliest + "–present";
  }

  bindGlobalChrome();
  renderBranchMenu();
  render();

  if (!archiveDetailsReady) {
    const startDetails = () => loadArchiveDetails().then(() => {
      // Refresh only views that show deferred text; the Tree itself does not change.
      if (state.view !== "tree") render();
      const pd = document.getElementById("person-drawer");
      if (pd && pd.getAttribute("aria-hidden") === "false") renderPersonDrawer();
    }).catch(() => {});
    if ("requestIdleCallback" in window) requestIdleCallback(startDetails, { timeout: 1500 });
    else setTimeout(startDetails, 200);
  }
  // Warm the on-demand modules once the Tree is up, so tabs open instantly.
  const warm = () => { loadGlobeModule().catch(() => {}); loadStoriesModule().catch(() => {}); };
  if ("requestIdleCallback" in window) requestIdleCallback(warm, { timeout: 4000 });
  else setTimeout(warm, 1500);
}

// ===== GLOBAL CHROME =====
function bindGlobalChrome() {
  const branchBtn = document.getElementById("branch-btn");
  const branchDrop = document.getElementById("branch-dropdown");
  branchBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = !branchDrop.hidden;
    branchDrop.hidden = open;
    branchBtn.setAttribute("aria-expanded", String(!open));
  });
  document.addEventListener("click", () => {
    branchDrop.hidden = true;
    branchBtn.setAttribute("aria-expanded", "false");
  });

  // View switcher
  document.querySelectorAll("#view-switcher [data-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setView(btn.dataset.view);
    });
  });

  // Search modal
  document.getElementById("search-btn").addEventListener("click", openSearch);
  document.getElementById("search-close").addEventListener("click", closeSearch);
  document.getElementById("search-modal").addEventListener("click", (e) => {
    if (e.target.id === "search-modal") closeSearch();
  });
  let _searchTimer = null;
  document.getElementById("search-input").addEventListener("input", (e) => {
    const val = e.target.value;
    clearTimeout(_searchTimer);
    _searchTimer = setTimeout(() => renderSearchResults(val), 65);
  });

  // About modal
  document.getElementById("about-btn").addEventListener("click", openAbout);
  document.getElementById("notable-btn")?.addEventListener("click", () => openNotableDrawer());
  document.getElementById("notable-backdrop")?.addEventListener("click", closeNotableDrawer);
  document.getElementById("story-reader-backdrop")?.addEventListener("click", closeStoryReader);
  document.getElementById("about-modal").addEventListener("click", (e) => {
    if (e.target.id === "about-modal") closeAbout();
  });

  // Person drawer backdrop
  document.getElementById("person-backdrop").addEventListener("click", closePerson);

  // Zoom controls
  document.getElementById("zoom-in").addEventListener("click", () => {
    if (state.view === "tree") zoomTreeBy(1.22);
    else if (state.view === "places") pmZoomBy(1.35);
  });
  document.getElementById("zoom-out").addEventListener("click", () => {
    if (state.view === "tree") zoomTreeBy(0.82);
    else if (state.view === "places") pmZoomBy(1 / 1.35);
  });
  document.getElementById("zoom-fit").addEventListener("click", () => {
    if (state.view === "tree") fitTree(true);
    else if (state.view === "places") fitPlacesMap();
  });
  document.getElementById("mobile-zoom-reset")?.addEventListener("click", () => {
    if (state.view === "tree") fitTree(true);
    else if (state.view === "places") fitPlacesMap();
  });
  document.getElementById("fullscreen-btn").addEventListener("click", () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  });

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSearch();
      return;
    }
    if (e.key === "Escape") {
      if (state.lightboxSourceId) { closeLightbox(); return; }
      if (document.getElementById("search-modal").getAttribute("aria-hidden") === "false") { closeSearch(); return; }
      if (document.getElementById("about-modal").getAttribute("aria-hidden") === "false") { closeAbout(); return; }
      const peek = document.getElementById("peek-card");
      if (peek?.classList.contains("visible")) { hidePeekCard(true); return; }
      if (state.selectedPersonId) { closePerson(); return; }
      if (state.selectedPlaceId) { state.selectedPlaceId = null; renderPlaceDrawer(); }
    }
    if (state.lightboxSourceId) {
      if (e.key === "ArrowRight") stepLightbox(1);
      if (e.key === "ArrowLeft") stepLightbox(-1);
    }
  });
}

function renderBranchMenu() {
  const wrap = document.getElementById("branch-options");
  const allCount = state.data.people.length;
  const focusOpts = Object.entries(FAMILY_FOCUS).filter(([, f]) => byId.people.has(f.root)).map(([k, f]) => {
    const save = state.familyFocus;
    return { key: k, name: f.label, sub: f.sub, active: save === k };
  });
  const focusHtml = '<div class="dropdown-head">Family focus</div>' + focusOpts.map((o) => `
    <button class="branch-opt focus-opt ${o.active ? "active" : ""}" data-focus="${o.key}">
      <span class="branch-dot" style="background:${o.key === "brynna" ? "#b5657a" : o.key === "meredith" ? "#7A6FA3" : o.key === "all" ? "#8a6a36" : "#b89458"}"></span>
      <span class="b-meta"><span class="b-name">${esc(o.name)}</span><span class="b-sub">${esc(o.sub)}</span></span>
    </button>`).join("") + '<div class="dropdown-head dropdown-head-sub">Highlight a branch</div>';
  const opts = [
    { id: "all", name: "All branches", sub: "Every family together", color: "", count: allCount },
    ...state.data.branches.map((b) => ({
      id: b.id,
      name: b.name,
      sub: b.side,
      color: b.color,
      count: state.data.people.filter((p) => p.branch === b.id).length
    }))
  ];
  wrap.innerHTML = focusHtml + opts.map((o) => `
    <button class="branch-opt ${state.branch === o.id ? "active" : ""}" data-branch="${o.id}">
      <span class="branch-dot" style="${o.color ? "background:" + o.color : ""}"></span>
      <span class="b-meta">
        <span class="b-name">${esc(o.name)}</span>
        <span class="b-sub">${esc(o.sub)}</span>
      </span>
      <span class="b-count">${o.count}</span>
    </button>
  `).join("");

  wrap.querySelectorAll(".focus-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      setFamilyFocus(btn.dataset.focus);
      document.getElementById("branch-dropdown").hidden = true;
      if (state.view !== "tree") state.view = "tree";
      if (state.treeLayout === "stories") state.treeLayout = "fan";
      render();
    });
  });
  wrap.querySelectorAll(".branch-opt:not(.focus-opt)").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.branch = btn.dataset.branch;
      updateBranchButton();
      renderBranchMenu();
      document.getElementById("branch-dropdown").hidden = true;
      render();
    });
  });
  updateBranchButton();
}

function updateBranchButton() {
  const lbl = document.getElementById("branch-btn-label");
  const dot = document.getElementById("branch-btn-dot");
  if (state.familyFocus && state.familyFocus !== "wagner" && state.familyFocus !== "all") {
    lbl.textContent = state.familyFocus === "brynna" ? "Brynna Hale" : "Meredith Hilgefort";
    dot.style.background = state.familyFocus === "brynna" ? "#b5657a" : "#7A6FA3";
  } else if (state.branch === "all") {
    lbl.textContent = "Wagner Archive";
    dot.style.background = "";
  } else {
    const b = getBranch(state.branch);
    lbl.textContent = b.shortName;
    dot.style.background = b.color;
  }
}

function setView(v) {
  if (v === "timeline") v = "chronicle";
  if (v !== "tree" && !archiveDetailsReady) {
    whenArchiveDetails(() => setView(v));
    return;
  }
  if (v === "places" && !listPathways) {
    loadGlobeModule().then(() => setView(v)).catch(() => {});
    return;
  }
  if ((v === "chronicle" || v === "summary") && !_storiesModPromiseResolved()) {
    loadStoriesModule().then(() => setView(v)).catch(() => {});
    return;
  }
  if (v !== "places" && state.globe) {
    state.globe.destroy();
    state.globe = null;
  }
  cancelTreeAnim();
  stopTreeInertia();
  state.dragging = false;
  state.view = v;
  document.querySelectorAll("#view-switcher [data-view]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === v);
  });
  render();
  if (v !== "places" && !(v === "tree" && state.treeLayout === "fan")) {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }
}

function render() {
  const zoomWrap = document.getElementById("zoom-controls");
  const isMobilePed = state.view === "tree" && state.treeLayout === "pedigree" && window.innerWidth <= 768;
  const showZoom = (state.view === "tree" && state.treeLayout !== "stories" && !isMobilePed) || state.view === "places";
  zoomWrap.style.display = showZoom ? "flex" : "none";
  if (!showZoom) updateMobileZoomReset(false);
  renderContextControls();

  if (state.view === "tree") renderTreeView();
  else if (state.view === "artifacts") renderArtifactsView();
  else if (state.view === "chronicle" || state.view === "timeline") renderChronicleView();
  else if (state.view === "places") renderPlacesView();
  else if (state.view === "summary") renderSummaryView();
  updateCenterBackPill();
  updateTreeBackChip(false);
  if (state.peekPersonId && state.view === "tree" && state.treeLayout === "fan") highlightPersonOnFan(state.peekPersonId);
  else if (state.view !== "tree") hidePeekCard(false);
}

function renderContextControls() {
  const ctx = document.getElementById("context-controls");
  // Tree is the 360° wheel only (no Fan/Pedigree toggle). Places owns its dock.
  ctx.innerHTML = "";
  ctx.hidden = true;
}

function updateMobileZoomReset(show) {
  const btn = document.getElementById("mobile-zoom-reset");
  if (btn) btn.classList.toggle("visible", !!show);
}

// ===== VIEW 1: TREE (FAN CHART + PEDIGREE + ILLUSTRATED STORIES) =====
const STORY_HIGHLIGHTS = [
  { id: "p-glen-brock-brittain", year: "1944", title: "SGT Glen Brittain", img: "/nate-tree/assets/records/glen.jpg" },
  { id: "p-patricia-haas", year: "1940", title: "Grandma Pat", img: "/artifacts/portraits/patricia-v-haas-obit-portrait.jpg" },
  { id: "p-william-marshal", year: "1219", title: "William Marshal", img: "/artifacts/william-marshal-effigy-temple-church.jpg" },
  { id: "p-betty-nadine-boger", year: "1950", title: "Betty Brittain", img: "/nate-tree/assets/records/betty.jpg" },
  { id: "p-james-scott-brenton-sr", year: "1782", title: "Battle of Blue Licks", img: "/artifacts/battle-of-blue-licks-1782.jpg" },
  { id: "p-capt-john-english-1612", year: "1659", title: "House of Burgesses", img: "/artifacts/colonial-virginia-williamsburg.jpg" },
  { id: "p-peter-brenton-sr", year: "1817", title: "Petersburg Founder", img: "/artifacts/pike-county-courthouse-in.jpg" },
  { id: "p-edward-of-salisbury", year: "1025", title: "Sheriff Edward", img: "/artifacts/pembroke-castle-wales.jpg" }
];

function jumpToHighlight(personId) {
  const p = byId.people.get(personId);
  if (!p) return;
  if (state.view !== "tree") setView("tree");
  if (state.treeLayout === "stories") {
    state.treeLayout = "fan";
    render();
  }
  openPerson(personId);
  focusPersonInTree(personId);
}

function jumpToPlaceOnGlobe(placeId) {
  const pl = byId.places.get(placeId);
  if (!pl) return;
  state.selectedPlaceId = pl.id;
  state.selectedCluster = {
    items: [{ pl }],
    multi: false,
    totalPeople: placePeople(pl.id).length,
    label: pl.shortName || pl.name,
  };
  if (state.view !== "places") {
    setView("places");
  }
  setTimeout(() => {
    state.globe?.flyTo(pl.lng, pl.lat, 9.2, 720);
    renderPlaceDrawer();
  }, 80);
}

function familyDockHtml() {
  const items = [];
  if (state.familyFocus === "brynna") {
    items.push({ id: "p-luke-wagner", label: "Luke Wagner", sub: "Fiancé", focus: "wagner" });
    if (byId.people.has("p-amanda-hale")) items.push({ id: "p-amanda-hale", label: "Mandy", sub: "Brynna’s mother · Jones", focus: "brynna" });
    if (byId.people.has("p-donna-jones")) items.push({ id: "p-donna-jones", label: "Donna Jones", sub: "Mandy’s mother · Robinson, IL", focus: "brynna" });
  } else if (state.familyFocus === "meredith") {
    items.push({ id: "p-nate-wagner", label: "Nate Wagner", sub: "Husband", focus: "wagner" });
  } else {
    if (byId.people.has("p-brynna-hale")) items.push({ id: "p-brynna-hale", label: "Brynna Hale", sub: "Luke’s fiancée", focus: "brynna" });
    if (byId.people.has("p-amanda-hale")) items.push({ id: "p-amanda-hale", label: "Mandy", sub: "Brynna’s mother", focus: "brynna" });
    if (byId.people.has("p-meredith-hilgefort")) items.push({ id: "p-meredith-hilgefort", label: "Meredith Hilgefort", sub: "Nate’s wife", focus: "meredith" });
  }
  if (!items.length) return "";
  return '<div class="family-dock" id="family-dock">' + items.map((it) => {
    const p = byId.people.get(it.id);
    const b = getBranch(p.branch);
    return '<div class="family-pill" style="--branch-c:' + b.color + '">'
      + '<button class="family-pill-main" data-dock-person="' + it.id + '"><span class="family-pill-name">' + esc(it.label) + '</span><span class="family-pill-sub">' + it.sub + '</span></button>'
      + '<button class="family-pill-tree" data-dock-focus="' + it.focus + '" aria-label="Show ' + esc(it.label) + ' family tree">' + (it.focus === "wagner" ? "Luke &amp; Nate" : "Family") + ' ↗</button>'
      + '</div>';
  }).join("") + '</div>';
}

function bindFamilyDock(stage) {
  stage.querySelectorAll("[data-dock-person]").forEach((btn) => btn.addEventListener("click", () => openPerson(btn.dataset.dockPerson, "story")));
  stage.querySelectorAll("[data-dock-focus]").forEach((btn) => btn.addEventListener("click", () => {
    setFamilyFocus(btn.dataset.dockFocus);
    render();
  }));
}

function renderTreeView(autoFrame = true) {
  const stage = document.getElementById("stage");
  if (state.treeLayout === "stories") {
    renderStoriesView();
    return;
  }
  // Tree is the 360° wheel — never fall back to the old mobile pedigree as default.
  if (state.treeLayout !== "fan") state.treeLayout = "fan";

  const maxG = state.maxGen || 34;
  const earliest = state.data?.meta?.earliestYear || 1025;
  const legendHtml = state.data.branches.map((b) => '<span class="fan-legend-item"><span class="fan-legend-dot" style="background:' + b.color + '"></span>' + esc(b.shortName) + '</span>').join("")
    + '<span class="fan-legend-meta">' + (maxG + 1) + ' generations · ' + earliest + '–2026</span>';

  if (state.treeLayout === "fan") {
    state.fanScene = buildFanScene();
    stage.innerHTML = '<div class="tree-viewport fan-canvas-viewport" id="tree-viewport">'
      + '<canvas id="fan-canvas" class="fan-canvas"></canvas>'
      + '</div>'
      + '<div class="fan-legend fan-legend-corner">' + legendHtml + '</div>';
    setupFanCanvasSize();
  } else {
    // Tree is always the 360° wheel; pedigree path kept only as a non-default escape hatch.
    state.treeLayout = "fan";
    state.fanScene = buildFanScene();
    stage.innerHTML = '<div class="tree-viewport fan-canvas-viewport" id="tree-viewport">'
      + '<canvas id="fan-canvas" class="fan-canvas"></canvas>'
      + '</div>'
      + '<div class="fan-legend fan-legend-corner">' + legendHtml + '</div>';
    setupFanCanvasSize();
  }

  // Cache semantic zoom label elements for 60fps zoom updates
  state.semLabels = Array.from(stage.querySelectorAll(".sem-label")).map((el) => ({
    el,
    gen: parseInt(el.dataset.gen, 10) || 1,
    availW: parseFloat(el.dataset.aw) || 0,
    availH: parseFloat(el.dataset.ah) || 0,
    nameFs: parseFloat(el.dataset.nfs) || 8,
    dateFs: parseFloat(el.dataset.dfs) || 6,
    placeFs: parseFloat(el.dataset.pfs) || 5,
    nameEl: el.querySelector(".sem-name"),
    datesEl: el.querySelector(".sem-dates"),
    placeEl: el.querySelector(".sem-place"),
  }));

  stage.querySelectorAll("[data-jump-person]").forEach((btn) => {
    btn.addEventListener("click", () => jumpToHighlight(btn.dataset.jumpPerson));
  });
  stage.querySelectorAll("[data-era]").forEach((btn) => {
    btn.addEventListener("click", () => jumpToEra(btn.dataset.era));
  });

  bindTreeInteractions();
  applyLineageHighlight();
  if (autoFrame) {
    state.activeEra = "full";
    fitTree(false);
    // Refit after topbar layout so the wheel uses the reclaimed bottom space.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (state.view === "tree" && state.treeLayout === "fan") fitTree(false);
    }));
  } else {
    applyTreeTransform();
  }
}


function familyStripHtml(p) {
  const card = (id, role, sub) => {
    const r = byId.people.get(id);
    if (!r) return "";
    const b = getBranch(r.branch);
    return '<button class="mped-family-card" data-ped-focus="' + r.id + '" style="--branch-c:' + b.color + '">'
      + '<div class="mped-family-role">' + role + '</div>'
      + '<div class="mped-family-name">' + esc(r.name) + '</div>'
      + '<div class="mped-family-sub">' + esc(sub) + '</div></button>';
  };
  let html = "";
  if (p.id === "p-luke-wagner" || p.id === "p-nate-wagner") {
    html = '<div class="mped-section-label">Luke &amp; Nate &amp; their partners</div><div class="mped-family-strip">'
      + card("p-luke-wagner", "Brother", "Fianc\u00e9 of Brynna Hale")
      + card("p-nate-wagner", "Brother", "Husband of Meredith Hilgefort")
      + card("p-brynna-hale", "Luke\u2019s fianc\u00e9e", "Bryan & Amanda Hale \u00b7 Donna Jones \u00b7 Lois Hale")
      + card("p-meredith-hilgefort", "Nate\u2019s wife", "John Hilgefort & Stacy Leinenbach")
      + '</div>';
  } else if (p.id === "p-brynna-hale") {
    html = '<div class="mped-family-strip">' + card("p-luke-wagner", "Fianc\u00e9", "Luke & Nate Wagner") + card("p-donna-jones", "Grandmother", "Amanda\u2019s mother \u00b7 Robinson, IL") + card("p-lois-hale", "Grandmother", "Bryan\u2019s mother \u00b7 Mt. Carmel, IL") + '</div>';
  } else if (p.id === "p-meredith-hilgefort") {
    html = '<div class="mped-family-strip">' + card("p-nate-wagner", "Husband", "Luke & Nate Wagner") + card("p-john-hilgefort", "Father", "Hilgefort line") + card("p-stacy-hilgefort", "Mother", "Leinenbach line") + '</div>';
  }
  return html;
}

function renderMobilePedigreeView() {
  const stage = document.getElementById("stage");
  const focusId = (state.pedFocusId && byId.people.has(state.pedFocusId)) ? state.pedFocusId : state.data.meta.rootPersonId;
  state.pedFocusId = focusId;
  const p = byId.people.get(focusId);
  const b = getBranch(p.branch);
  const trail = getLineagePath(focusId);
  const dates = lifespan(p);
  const firstPl = (p.places || []).map((id) => byId.places.get(id)).find(Boolean);

  const pars = p.parents || [null, null];
  const father = pars[0] ? byId.people.get(pars[0]) : null;
  const mother = pars[1] ? byId.people.get(pars[1]) : null;
  const children = (p.children || []).map((id) => byId.people.get(id)).filter(Boolean);
  const spouses = (p.spouses || []).map((id) => byId.people.get(id)).filter(Boolean);
  const siblings = state.data.people.filter((o) => o.id !== p.id && p.parents?.some((pid) => pid && o.parents?.includes(pid)));
  const partners = (p.partners || []).map((id) => byId.people.get(id)).filter(Boolean);
  const partnerLabel = partners.length && partners.every((r) => r.sex === "M") ? "Fiancé" : "Fiancée";

  const parentCard = (role, par) => {
    if (!par) {
      return `<div class="mped-parent-card is-empty">
        <div class="mped-role">${role}</div>
        <div class="mped-empty-txt">Not yet documented</div>
      </div>`;
    }
    const pb = getBranch(par.branch);
    const pd = lifespan(par);
    const hasMore = (par.parents || []).some((id) => id && byId.people.has(id));
    return `<button class="mped-parent-card" data-ped-focus="${par.id}" style="--branch-c:${pb.color}">
      <div class="mped-parent-top">
        <span class="mped-role">${role} · Gen ${par.generation}</span>
        <span class="mped-step-up">${hasMore ? "Step up ↑" : "Inspect ↑"}</span>
      </div>
      <div class="mped-parent-row">
        ${personAvatarHtml(par, "avatar-sm")}
        <div class="mped-parent-info">
          <div class="mped-parent-name">${esc(par.name)}</div>
          <div class="mped-parent-meta">${esc(pd || par.relationship)}</div>
        </div>
      </div>
    </button>`;
  };

  const chipGroup = (label, list) => !list.length ? "" : `
    <div class="mped-chips-block">
      <div class="mped-chips-label">${label}</div>
      <div class="mped-chips-row">
        ${list.map((r) => `<button class="mped-chip" data-ped-focus="${r.id}"><span class="fan-legend-dot" style="background:${getBranch(r.branch).color}"></span>${esc(r.givenName || r.name)}</button>`).join("")}
      </div>
    </div>
  `;

  stage.innerHTML = `
    <div class="mped-wrap">
      <div class="mped-crumb-bar" id="mped-crumb-bar" aria-label="Lineage breadcrumb">
        ${trail.map((id, idx) => {
          const tp = byId.people.get(id);
          const lbl = idx === 0 ? "You" : (tp.givenName ? tp.givenName.split(" ")[0] : tp.name);
          const active = id === focusId;
          return (idx > 0 ? '<span class="crumb-sep">→</span>' : '') +
            `<button class="crumb-pill ${active ? "active" : ""}" data-ped-focus="${id}">${esc(lbl)}</button>`;
        }).join("")}
      </div>

      <article class="mped-focus-card is-tappable" style="--branch-c:${b.color}" id="mped-focus-open" tabindex="0" role="button" aria-label="Open ${esc(p.name)} profile">
        <div class="mped-focus-eyebrow">GEN ${p.generation} · ${esc(b.shortName)}${dates ? " · " + esc(dates) : ""}</div>
        <div class="mped-focus-head">
          ${personAvatarHtml(p, "avatar-lg")}
          <div class="mped-focus-titles">
            <h2 class="mped-focus-name">${esc(p.name)}</h2>
            <div class="mped-focus-rel">${esc(p.relationship)}</div>
            ${firstPl ? `<div class="mped-focus-place">${esc(firstPl.shortName || firstPl.name)}</div>` : ""}
          </div>
        </div>
        ${p.summary ? `<p class="mped-focus-summary">${esc(p.summary)}</p>` : ""}
        <div class="mped-focus-actions">
          ${firstPl ? `<button class="pill pill-sm" id="mped-show-globe">Show on Globe</button>` : ""}
        </div>
      </article>

      ${p.id === "p-steve-wagner" ? `<div class="mped-section-label">Parents · January &amp; Sallady — Tap to climb ↑</div>
      <div class="mped-parents-stack">
        ${parentCard("Father", byId.people.get("p-lawrence-january"))}
        ${parentCard("Mother", byId.people.get("p-sallady-mother"))}
      </div>
      <div class="mped-section-label" style="margin-top:12px;">Parents · Wagner &amp; Boyer — Tap to climb ↑</div>
      <div class="mped-parents-stack">
        ${parentCard("Father", byId.people.get("p-alfred-george-wagner"))}
        ${parentCard("Mother", byId.people.get("p-virginia-boyer-wagner"))}
      </div>` : (father || mother || p.id === state.data.meta.rootPersonId) ? `<div class="mped-section-label">Parents — Tap to climb a generation ↑</div>
      <div class="mped-parents-stack">
        ${parentCard("Father", father)}
        ${parentCard("Mother", mother)}
      </div>` : ""}

      ${familyStripHtml(p)}
      ${partners.length ? `
    <div class="mped-chips-block">
      <div class="mped-chips-label">${partnerLabel}</div>
      <div class="mped-chips-row">
        ${partners.map((r) => `<button class="mped-chip mped-chip-partner" data-ped-focus="${r.id}"><span class="mped-partner-ring">♥</span>${esc(r.name)}</button>`).join("")}
      </div>
    </div>` : ""}
      ${chipGroup("Children", children)}
      ${chipGroup("Spouses", spouses)}
      ${chipGroup("Siblings", siblings)}
    </div>
  `;

  const bar = document.getElementById("mped-crumb-bar");
  if (bar) bar.scrollLeft = bar.scrollWidth;

  stage.querySelectorAll("[data-ped-focus]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.pedFocusId = btn.dataset.pedFocus;
      renderMobilePedigreeView();
    });
  });
  const mpedFocus = document.getElementById("mped-focus-open");
  const openMpedProfile = () => openPerson(focusId, "story");
  mpedFocus?.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    openMpedProfile();
  });
  mpedFocus?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openMpedProfile(); }
  });
  document.getElementById("mped-show-globe")?.addEventListener("click", () => firstPl && jumpToPlaceOnGlobe(firstPl.id));
}

function renderArchiveStories(stage) {
  const view = stage.querySelector(".stories-view");
  const all = (state.data.stories || []).filter((st) => matchesBranch(st.branch));
  if (!view || !all.length) return;
  const sec = document.createElement("section");
  sec.className = "archive-stories";
  sec.innerHTML = `
    <header class="archive-stories-head">
      <div class="view-eyebrow">Family Stories</div>
      <h2 class="archive-stories-title">${all.length} stories from the family archive</h2>
      <p class="archive-stories-sub">Sourced stories gathered from the Wagner, Brittain, Haas, Wibbels, Hale, and Hilgefort family records.</p>
    </header>
    <div class="archive-stories-list">
      ${all.map((st) => {
        const sb = getBranch(st.branch);
        const ppl = (st.people || []).map((id) => byId.people.get(id)).filter(Boolean);
        const srcs = (st.sources || []).map((id) => byId.sources.get(id)).filter(Boolean);
        return `<article class="archive-story-card" data-story="${esc(st.id)}">
          <div class="archive-story-meta"><span class="fan-legend-dot" style="background:${sb.color}"></span><span>${esc(sb.shortName)}</span></div>
          <h3 class="archive-story-title">${esc(st.title)}</h3>
          <p class="archive-story-text">${esc(st.summary)}</p>
          ${(ppl.length || srcs.length) ? `<div class="chip-row archive-story-chips">
            ${ppl.map((pp) => `<button class="mped-chip" data-story-person="${pp.id}">${esc(pp.name)}</button>`).join("")}
            ${srcs.slice(0, 3).map((sc) => `<button class="chip archive-story-src" data-story-source="${sc.id}">${esc(sc.type)}</button>`).join("")}
          </div>` : ""}
        </article>`;
      }).join("")}
    </div>`;
  view.appendChild(sec);
  sec.querySelectorAll("[data-story-person]").forEach((btn) => btn.addEventListener("click", () => openPerson(btn.dataset.storyPerson, "story")));
  sec.querySelectorAll("[data-story-source]").forEach((btn) => btn.addEventListener("click", () => openLightbox(btn.dataset.storySource)));
}

function renderStoriesView() {
  const stage = document.getElementById("stage");
  const ch = ILLUSTRATED_STORIES.find((c) => c.id === state.storyChapterId) || ILLUSTRATED_STORIES[0];
  state.storyChapterId = ch.id;
  if (state.storyBeatIdx >= ch.beats.length) state.storyBeatIdx = 0;
  if (state.storyBeatIdx < 0) state.storyBeatIdx = ch.beats.length - 1;
  const beat = ch.beats[state.storyBeatIdx];
  const b = getBranch(ch.branch);
  const person = beat.personId ? byId.people.get(beat.personId) : null;
  const place = beat.placeId ? byId.places.get(beat.placeId) : null;

  stage.innerHTML = `
    <div class="stories-view">
      <div class="stories-chapters" id="stories-chapters">
        ${ILLUSTRATED_STORIES.map((c) => {
          const cb = getBranch(c.branch);
          const active = c.id === ch.id;
          return `<button class="story-ch-pill ${active ? "active" : ""}" data-ch="${c.id}">
            <span class="fan-legend-dot" style="background:${cb.color}"></span>
            <span class="story-ch-meta">
              <span class="story-ch-num">${esc(c.chapterNum)} · ${esc(c.era)}</span>
              <span class="story-ch-name">${esc(c.title)}</span>
            </span>
          </button>`;
        }).join("")}
      </div>

      <article class="story-reader-card" id="story-reader-card">
        <div class="story-plate-wrap">
          <img class="story-plate-img" src="${esc(beat.image)}" alt="${esc(beat.headline)}" />
          <div class="story-plate-vignette"></div>
          <div class="story-plate-badge" style="--branch-c:${b.color}">${esc(ch.chapterNum)} · ${state.storyBeatIdx + 1} of ${ch.beats.length}</div>
          <div class="story-plate-caption">${esc(beat.caption)}</div>
        </div>

        <div class="story-reader-body">
          <div class="story-beat-eyebrow">${esc(beat.eyebrow)}</div>
          <h2 class="story-beat-headline">${esc(beat.headline)}</h2>
          <p class="story-beat-text">${esc(beat.body)}</p>

          <div class="story-beat-actions">
            ${person ? `<button class="pill story-act-primary" id="story-inspect-person">Inspect ${esc(person.givenName || person.name)}</button>` : ""}
            ${place ? `<button class="pill pill-sm" id="story-show-globe">Show on Globe</button>` : ""}
          </div>

          <div class="story-nav-bar">
            <button class="pill pill-sm" id="story-prev" aria-label="Previous slide">← Prev</button>
            <div class="story-dots" aria-label="Slide progress">
              ${ch.beats.map((_, i) => `<button class="story-dot ${i === state.storyBeatIdx ? "active" : ""}" data-beat="${i}" aria-label="Slide ${i + 1}"></button>`).join("")}
            </div>
            <button class="pill pill-sm" id="story-next" aria-label="Next slide">${state.storyBeatIdx < ch.beats.length - 1 ? "Next →" : "Next Chapter →"}</button>
          </div>
        </div>
      </article>
    </div>
  `;

  stage.querySelectorAll("[data-ch]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.storyChapterId = btn.dataset.ch;
      state.storyBeatIdx = 0;
      renderStoriesView();
    });
  });
  stage.querySelectorAll("[data-beat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.storyBeatIdx = parseInt(btn.dataset.beat, 10);
      renderStoriesView();
    });
  });

  const stepStory = (delta) => {
    const nextIdx = state.storyBeatIdx + delta;
    if (nextIdx >= 0 && nextIdx < ch.beats.length) {
      state.storyBeatIdx = nextIdx;
    } else {
      const ci = ILLUSTRATED_STORIES.findIndex((c) => c.id === ch.id);
      const nextCi = (ci + (delta > 0 ? 1 : -1) + ILLUSTRATED_STORIES.length) % ILLUSTRATED_STORIES.length;
      state.storyChapterId = ILLUSTRATED_STORIES[nextCi].id;
      state.storyBeatIdx = delta > 0 ? 0 : ILLUSTRATED_STORIES[nextCi].beats.length - 1;
    }
    renderStoriesView();
  };

  document.getElementById("story-prev")?.addEventListener("click", () => stepStory(-1));
  document.getElementById("story-next")?.addEventListener("click", () => stepStory(1));
  document.getElementById("story-inspect-person")?.addEventListener("click", () => person && openPerson(person.id, "story"));
  document.getElementById("story-show-globe")?.addEventListener("click", () => place && jumpToPlaceOnGlobe(place.id));

  renderArchiveStories(stage);

  // Touch swipe left/right on the story reader card
  const card = document.getElementById("story-reader-card");
  let sx = 0, sy = 0;
  card?.addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
  }, { passive: true });
  card?.addEventListener("touchend", (e) => {
    if (!e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      stepStory(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
}

function focusMobileHero() {
  const sc = state.treeLayout === "fan" ? state.fanScene : null;
  const svg = sc ? null : document.getElementById("tree-svg");
  if (!sc && !svg) return;
  const cx = sc ? sc.cx : parseFloat(svg.dataset.cx || svg.dataset.w / 2);
  const cy = sc ? sc.cy : parseFloat(svg.dataset.cy || svg.dataset.h * 0.85);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const s = Math.max(0.56, Math.min(0.84, vw / 640));
  state.scale = s;
  state.tx = vw / 2 - cx * s;
  state.ty = vh * 0.72 - cy * s;
  applyTreeTransform();
}

function focusDesktopHero() {
  const sc = state.treeLayout === "fan" ? state.fanScene : null;
  const svg = sc ? null : document.getElementById("tree-svg");
  if (!sc && !svg) return;
  const cx = sc ? sc.cx : parseFloat(svg.dataset.cx || svg.dataset.w / 2);
  const cy = sc ? sc.cy : parseFloat(svg.dataset.cy || svg.dataset.h * 0.85);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const s = Math.min(0.82, Math.max(0.56, (vh - 180) / (cy * 0.92)));
  state.scale = s;
  state.tx = vw / 2 - cx * s;
  state.ty = vh * 0.77 - cy * s;
  applyTreeTransform();
}

function polar(cx, cy, r, deg) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function wedgePath(cx, cy, r0, r1, a0, a1) {
  const p0 = polar(cx, cy, r1, a0);
  const p1 = polar(cx, cy, r1, a1);
  const p2 = polar(cx, cy, r0, a1);
  const p3 = polar(cx, cy, r0, a0);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A ${r1} ${r1} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} L ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} A ${r0} ${r0} 0 ${large} 0 ${p3.x.toFixed(2)} ${p3.y.toFixed(2)} Z`;
}

function ahnenBranchId(ahnen) {
  let n = ahnen;
  while (n > 7) n = Math.floor(n / 2);
  if (n === 4) return "wagner";
  if (n === 5) return "granny";
  if (n === 6) return "haas";
  if (n === 7) return "patricia";
  if (n === 2) return "wagner";
  if (n === 3) return "haas";
  return "wagner";
}

// ===================== v20: Native Retina HTML5 <canvas> 360° Fan Chart Engine =====================
let fanRenderPending = false;
let fanResizeBound = false;
let fanFontsReadyBound = false;
let fanHatchPattern = null;
const fanPerf = { lastMs: 0, avgMs: 0, frames: 0, drawnWedges: 0, totalWedges: 0 };
window.__fanPerf = fanPerf;

function makeWedgePath2D(cx, cy, r0, r1, a0Rad, a1Rad) {
  const p = new Path2D();
  p.arc(cx, cy, r1, a0Rad, a1Rad, false);
  p.arc(cx, cy, r0, a1Rad, a0Rad, true);
  p.closePath();
  return p;
}

function wedgeBBox(cx, cy, r0, r1, a0Deg, a1Deg) {
  const a0 = (a0Deg * Math.PI) / 180;
  const a1 = (a1Deg * Math.PI) / 180;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const addPt = (r, rad) => {
    const x = cx + r * Math.cos(rad);
    const y = cy + r * Math.sin(rad);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  addPt(r0, a0); addPt(r0, a1);
  addPt(r1, a0); addPt(r1, a1);
  // Check cardinal angles inside [a0Deg, a1Deg] so wide arcs get tight AABBs
  const firstCard = Math.ceil(a0Deg / 90) * 90;
  for (let deg = firstCard; deg <= a1Deg; deg += 90) {
    const rad = (deg * Math.PI) / 180;
    addPt(r1, rad);
    addPt(r0, rad);
  }
  return { minX, maxX, minY, maxY };
}

function angleInDegRange(deg, a0, a1) {
  let d = deg;
  while (d < a0) d += 360;
  while (d >= a0 + 360) d -= 360;
  return d >= a0 && d <= a1;
}

function buildFanScene() {
  const deepest = Math.max(1, ...Array.from(byId.byGen.keys()));
  const maxGen = Math.min(state.maxGen || 34, Math.max(deepest, fanRootId() === "p-luke-wagner" ? (state.maxGen || 44) : 3));
  const unified = !!byId.unified && isUnifiedFan();
  const centered = isCenteredFan();
  const fullCircle = unified || centered;
  const startAngle = fullCircle ? -180 : -210;
  const endAngle = fullCircle ? 180 : 30;
  const totalSpan = endAngle - startAngle;

  const radii = fanRadii(maxGen);
  const outerR = radii[maxGen];
  const pad = 34;
  const cx = outerR + pad;
  const cy = outerR + pad;

  const milestones = new Map([[3,"1900s"],[6,"1800s"],[9,"1700s"],[11,"1600s"],[15,"1508"],[20,"1450"],[26,"1300"],[31,"1200"],[34,"1025"],[38,"900"],[41,"750"],[44,"580"]]);
  const bgRings = [];
  const eraMarkers = [];

  // Occupied angular ranges per generation (merged), so empty outer rings never draw as bare circles
  const occupied = new Map();
  for (let g = 1; g <= maxGen; g++) {
    const ranges = (byId.byGen.get(g) || [])
      .map((it) => unified ? [it.deg0, it.deg1] : [startAngle + it.a0 * totalSpan, startAngle + it.a1 * totalSpan])
      .sort((x, y) => x[0] - y[0]);
    const merged = [];
    for (const rg of ranges) {
      const last = merged[merged.length - 1];
      if (last && rg[0] - last[1] < 0.012) last[1] = Math.max(last[1], rg[1]);
      else merged.push([rg[0], rg[1]]);
    }
    occupied.set(g, merged);
  }

  for (let g = 1; g <= maxGen; g++) {
    const r = radii[g];
    const isMajor = milestones.has(g) || g === maxGen;
    const ranges = occupied.get(g) || [];
    for (const [f0, f1] of ranges) {
      if (f1 - f0 < 0.05) continue;
      // Don't outline nearly-full circles — they read as the thick outer rings.
      if ((f1 - f0) > totalSpan * 0.92 && g > 6) continue;
      const padF = Math.min(0.003 * totalSpan, (f1 - f0) * 0.03);
      bgRings.push({
        r,
        a0Rad: ((f0 - padF) * Math.PI) / 180,
        a1Rad: ((f1 + padF) * Math.PI) / 180,
        stroke: isMajor ? "rgba(138,106,54,0.28)" : "rgba(140,122,92,0.14)",
        sw: isMajor ? 0.9 : 0.55
      });
    }
    if (milestones.has(g) && ranges.length) {
      const edge = ranges[ranges.length - 1][1];
      const t0 = polar(cx, cy, r - 5, edge + 0.6);
      const t1 = polar(cx, cy, r + 5, edge + 0.6);
      const lblPt = polar(cx, cy, r, edge + 2.4);
      const anchor = Math.cos((edge * Math.PI) / 180) < -0.2 ? "right" : "left";
      eraMarkers.push({
        r, t0x: t0.x, t0y: t0.y, t1x: t1.x, t1y: t1.y,
        lblX: lblPt.x, lblY: lblPt.y, anchor, label: milestones.get(g)
      });
    }
  }

  const emptyWedges = [];
  for (let g = 1; g <= Math.min(maxGen, 4); g++) {
    const r0 = radii[g - 1] + 2;
    const r1 = radii[g] - 2;
    const parentRing = g === 1
      ? (unified ? [] : [{ person: byId.people.get(state.data.meta.rootPersonId), path: "", a0: 0, a1: 1 }])
      : (byId.byGen.get(g - 1) || []);
    for (const item of parentRing) {
      if (item.person && item.person.id === "p-steve-wagner") continue;
      const pars = effectiveParentsOf(item.person);
      for (let side = 0; side < 2; side++) {
        if (pars[side] && byId.people.has(pars[side])) continue;
        const lo = side === 0 ? item.a0 : item.a0 + (item.a1 - item.a0) * 0.5;
        const hi = side === 0 ? item.a0 + (item.a1 - item.a0) * 0.5 : item.a1;
        const a0Deg = (unified ? lo : startAngle + lo * totalSpan) + 0.18;
        const a1Deg = (unified ? hi : startAngle + hi * totalSpan) - 0.18;
        if (a1Deg <= a0Deg) continue;
        const a0Rad = (a0Deg * Math.PI) / 180;
        const a1Rad = (a1Deg * Math.PI) / 180;
        const bb = wedgeBBox(cx, cy, r0, r1, a0Deg, a1Deg);
        emptyWedges.push({
          r0, r1, a0Rad, a1Rad,
          path2D: makeWedgePath2D(cx, cy, r0, r1, a0Rad, a1Rad),
          ...bb
        });
      }
    }
  }

  const wedges = [];
  const byPerson = new Map();
  const byGen = new Map();
  // Fit bbox covers only close gens so Luke/Nate stay large; outer rings fade instead of shrinking the wheel.
  const coreMaxGen = unified ? 4 : 5;
  let coreX0 = cx - 72, coreY0 = cy - 72, coreX1 = cx + 72, coreY1 = cy + 72;
  let fullX0 = coreX0, fullY0 = coreY0, fullX1 = coreX1, fullY1 = coreY1;

  const popRec = byId.paths.get("p-steve-wagner");
  const popParentGen = popRec ? popRec.gen + 1 : -1;
  const popBannerSpan = { blood: null, name: null };

  for (let g = 1; g <= maxGen; g++) {
    const items = (byId.byGen.get(g) || []).slice().sort((a, b) => a.frac - b.frac);
    if (!items.length) continue;
    // Keep a slim separator between gens — thick radial gaps read as the "ring" glitch.
    const baseR0 = radii[g - 1] + (g <= 6 ? 1.05 : 0.65);
    const r1 = radii[g] - (g <= 6 ? 1.05 : 0.65);
    const genList = [];

    for (const it of items) {
      const popMeta = it.popBranch ? POP_LINE_META[it.popBranch] : null;
      // Reserve an 11.5-unit curved Heritage Banner Ring right between Pop and his two parent pairs
      const isPopDirectParent = !!popMeta && g === popParentGen;
      const r0 = baseR0; // v37: flush against Pop's outer arc like every other ring
      const rMid = (r0 + r1) / 2;
      const ringThick = r1 - r0;

      const rawA0 = unified ? it.deg0 : startAngle + it.a0 * totalSpan;
      const rawA1 = unified ? it.deg1 : startAngle + it.a1 * totalSpan;
      if (isPopDirectParent) {
        const cur = popBannerSpan[it.popBranch];
        popBannerSpan[it.popBranch] = cur ? [Math.min(cur[0], rawA0), Math.max(cur[1], rawA1)] : [rawA0, rawA1];
      }
      const spanDeg = rawA1 - rawA0;
      if (!(spanDeg > 0)) continue;
      // Never expand or invert: padding must stay well below half the span.
      // (A forced minimum span used to widen tiny outer wedges until they overlapped into solid rings.)
      const padDeg = spanDeg < 0.45 ? 0 : Math.min(0.08, spanDeg * 0.03, spanDeg * 0.18);
      let a0Deg = rawA0 + padDeg;
      let a1Deg = rawA1 - padDeg;
      if (a1Deg <= a0Deg) {
        a0Deg = rawA0;
        a1Deg = rawA1;
      }
      const a0Rad = (a0Deg * Math.PI) / 180;
      const a1Rad = (a1Deg * Math.PI) / 180;
      const aMidDeg = (rawA0 + rawA1) / 2;
      const pt = polar(cx, cy, rMid, aMidDeg);
      const arcPx = ((spanDeg * Math.PI) / 180) * rMid;

      const person = it.person;
      const b = getBranch(person.branch);
      const isTentative = person.status === "tentative";
      const dimmed = !personMatchesBranch(person);
      const baseOp = g <= 2 ? 0.86 : g <= 4 ? 0.82 : g <= 9 ? 0.84 : g <= 18 ? 0.88 : 0.93;
      const fillOpacity = isTentative ? 0.28 : baseOp;
      const fill = popMeta
        ? (g >= 5 ? popMeta.outerFill : popMeta.fill)
        : ((g >= 5 && b.outerColor) ? b.outerColor : b.color);
      // Skip edge strokes on hairline wedges — stroking them stacks into dark concentric rings.
      const strokeWidth = arcPx < 1.2 ? 0 : g <= 6 ? 0.95 : g <= 12 ? 0.55 : 0.35;

      let dates = lifespan(person);
      if (person.nickname) {
        dates = dates ? ("\u201C" + person.nickname + "\u201D \u00B7 " + dates) : ("\u201C" + person.nickname + "\u201D" + (person.living ? " \u00B7 Living" : ""));
      }
      const placeObj = person.birthPlace
        ? byId.places.get(person.birthPlace)
        : (person.places || []).map((id) => byId.places.get(id)).find(Boolean);
      const placeLbl = placeObj ? (placeObj.shortName || placeObj.name) : "";

      const isTangential = g <= 4 || arcPx >= ringThick * 1.05;
      let rotDeg;
      if (isTangential) {
        rotDeg = aMidDeg + 90;
        while (rotDeg > 90) rotDeg -= 180;
        while (rotDeg < -90) rotDeg += 180;
      } else {
        rotDeg = aMidDeg < -90 ? aMidDeg + 180 : aMidDeg;
        while (rotDeg > 90) rotDeg -= 180;
        while (rotDeg < -90) rotDeg += 180;
      }
      const rotRad = (rotDeg * Math.PI) / 180;
      const availW = (isTangential ? arcPx : ringThick) * 0.88;
      const availH = (isTangential ? ringThick : arcPx) * 0.86;

      const first = (person.givenName || "").split(" ")[0];
      const sur = (person.surname || "").trim();
      let displayName = (first && sur) ? (first + " " + sur) : (person.name || sur || first);
      if (person.id === "p-glenda-wagner") displayName = "Glenda Wagner";
      if (person.id === "p-sallady-mother") displayName = "Margaret Sallady";
      // Fit the label to the wedge: prefer first+surname, then first, then a short clip.
      const charBudget = g <= 4 ? 3.35 : g <= 8 ? 2.85 : 2.45;
      const maxChars = Math.max(4, Math.floor(availW / charBudget));
      if (displayName.length > maxChars) {
        if (first && first.length <= maxChars) displayName = first;
        else if (sur && sur.length <= maxChars && sur.length >= 3) displayName = sur;
        else displayName = displayName.slice(0, Math.max(4, maxChars - 1)).replace(/\s+\S*$/, "") || displayName.slice(0, maxChars);
      }

      const maxFsForHeight = g <= 2 ? 16 : g <= 4 ? 13 : Math.min(10.5, availH * 0.4);
      const maxFsForWidth = availW / Math.max(4.4, displayName.length * 0.5);
      const crossThick = isTangential ? ringThick : arcPx;
      const alongLen = isTangential ? arcPx : ringThick;
      const baseFont = Math.min(maxFsForHeight, maxFsForWidth);
      const fitFont = Math.min(baseFont, crossThick * 0.68, (alongLen * 0.92) / Math.max(3, displayName.length * 0.46));
      const nameFs = Math.max(Math.min(0.9, crossThick * 0.66), fitFont);
      const dateFs = Math.min(Math.max(1.1, nameFs * 0.72), nameFs * 0.8);
      const placeFs = Math.min(Math.max(0.9, nameFs * 0.56), nameFs * 0.66);

      const hasDates = !!dates && crossThick >= nameFs * 1.05 + dateFs * 1.15;
      const hasPlace = !!placeLbl && g >= 3 && hasDates && crossThick >= nameFs * 1.05 + dateFs * 1.15 + placeFs * 1.15;
      const soloPlace = !!placeLbl && g >= 3 && !hasDates && crossThick >= nameFs * 1.05 + placeFs * 1.15;
      const nameY = hasDates ? -nameFs * 0.35 : 0;
      const dateY = nameFs * 0.52;
      const placeY = hasDates ? dateY + (dateFs + placeFs) * 0.5 + nameFs * 0.04 : nameFs * 0.8;
      const showPlace = hasPlace || soloPlace;

      const bb = wedgeBBox(cx, cy, r0, r1, a0Deg, a1Deg);
      if (bb.minX < fullX0) fullX0 = bb.minX;
      if (bb.minY < fullY0) fullY0 = bb.minY;
      if (bb.maxX > fullX1) fullX1 = bb.maxX;
      if (bb.maxY > fullY1) fullY1 = bb.maxY;
      if (g <= coreMaxGen) {
        if (bb.minX < coreX0) coreX0 = bb.minX;
        if (bb.minY < coreY0) coreY0 = bb.minY;
        if (bb.maxX > coreX1) coreX1 = bb.maxX;
        if (bb.maxY > coreY1) coreY1 = bb.maxY;
      }

      const isCompiledOuter = (person.status === "compiled" || person.status === "tentative") && g >= 6;
      const isThinBridgeWedge = byId.thinBridgeIds?.has(person.id) || false;
      const wObj = {
        id: person.id,
        person,
        gen: g,
        isCompiledOuter,
        isThinBridgeWedge,
        r0, r1, rMid, ringThick,
        a0Deg, a1Deg, rawA0, rawA1, aMidDeg, a0Rad, a1Rad,
        px: pt.x, py: pt.y, arcPx,
        fill, fillOpacity, strokeWidth, isTentative, inkColor: (popMeta && popMeta.ink) || b.inkColor || "#785a32", popBranch: it.popBranch || null,
        dimmed,
        isTangential, rotRad, availW, availH,
        displayName, dates, placeLbl,
        nameFs, dateFs, placeFs,
        hasDates, showPlace, nameY, dateY, placeY,
        minX: bb.minX, maxX: bb.maxX, minY: bb.minY, maxY: bb.maxY,
        path2D: makeWedgePath2D(cx, cy, r0, r1, a0Rad, a1Rad)
      };
      wedges.push(wObj);
      genList.push(wObj);
      if (!byPerson.has(person.id)) byPerson.set(person.id, wObj);
    }
    byGen.set(g, genList);
  }

  const root = byId.people.get(fanRootId());
  const earliest = state.data.meta.earliestYear || 1025;
  const isSplit = (root.id === "p-luke-wagner" || unified) && !centered && byId.people.has("p-nate-wagner");
  const partnerLinks = [];
  if (isSplit && unified) {
    for (const [pid, ang, stroke] of [["p-brynna-hale", 130, "#9E5268"], ["p-meredith-hilgefort", 50, "#5E5288"]]) {
      if (!byId.people.has(pid)) continue;
      const e0 = polar(cx, cy, 69, ang);
      const e1 = polar(cx, cy, 77, ang);
      const hm = polar(cx, cy, 62, ang);
      partnerLinks.push({ pid, ang, stroke, e0x: e0.x, e0y: e0.y, e1x: e1.x, e1y: e1.y, hmx: hm.x, hmy: hm.y });
    }
  }
  const nm = root.givenName || root.name.split(" ")[0];
  const sn = root.surname || "";
  const subText = centered
    ? "ancestors of " + nm
    : root.id === "p-meredith-hilgefort" ? "Nate’s wife"
    : root.id === "p-brynna-hale" ? "Luke’s fiancée"
    : earliest + " – 2026";

  const hub = {
    cx, cy, rOuter: 70, rInner: 63,
    isSplit, rootId: root.id, nm, sn, subText,
    partnerLinks
  };

  const w = cx * 2 + 12;
  const lowerExtent = Math.max(0, Math.sin((endAngle * Math.PI) / 180), Math.sin((startAngle * Math.PI) / 180)) * (outerR + 10);
  const h = fullCircle ? cy + outerR + pad : cy + Math.max(88, Math.round(lowerExtent + 26));

  // v37: clean thin divider between Pop's two family lines (January & Sallady | Wagner & Boyer)
  let popSplitLine = null;
  if (popRec && popParentGen >= 1 && popParentGen <= maxGen && popBannerSpan.blood && popBannerSpan.name) {
    const splitDeg = (popBannerSpan.blood[1] + popBannerSpan.name[0]) / 2;
    const p0 = polar(cx, cy, radii[popParentGen - 1] + 0.5, splitDeg);
    const p1 = polar(cx, cy, radii[Math.min(maxGen, popParentGen + 1)] - 1, splitDeg);
    popSplitLine = { x0: p0.x, y0: p0.y, x1: p1.x, y1: p1.y };
  }

  fanPerf.totalWedges = wedges.length;
  return {
    cx, cy, w, h, outerR, maxGen,
    unified, centered, fullCircle, startAngle, endAngle, totalSpan,
    radii, bgRings, eraMarkers, emptyWedges, wedges, popSplitLine, byPerson, byGen, hub,
    coreBBox: { x: coreX0, y: coreY0, width: coreX1 - coreX0, height: coreY1 - coreY0 },
    fullBBox: { x: fullX0, y: fullY0, width: fullX1 - fullX0, height: fullY1 - fullY0 }
  };
}

function setupFanCanvasSize() {
  const canvas = document.getElementById("fan-canvas");
  const vp = document.getElementById("tree-viewport");
  if (!canvas || !vp) return false;
  // Keep DPR at 2 — sharper than 1 without the cost of full Retina 3× paints on phones.
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = Math.max(1, vp.clientWidth || window.innerWidth);
  const cssH = Math.max(1, vp.clientHeight || window.innerHeight);
  const targetW = Math.round(cssW * dpr);
  const targetH = Math.round(cssH * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    // Avoid reallocating the backing store mid-gesture (causes flash/lag).
    if (fanGestureActive || fanAnimActive || treeVel?.raf) {
      canvas._cssW = cssW;
      canvas._cssH = cssH;
      return false;
    }
    canvas.width = targetW;
    canvas.height = targetH;
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    canvas._dpr = dpr;
    canvas._cssW = cssW;
    canvas._cssH = cssH;
    return true;
  }
  canvas._dpr = dpr;
  canvas._cssW = cssW;
  canvas._cssH = cssH;
  return false;
}

function requestFanRender() {
  if (fanRenderPending) return;
  fanRenderPending = true;
  requestAnimationFrame(() => {
    fanRenderPending = false;
    renderFanCanvas();
  });
}

/** Paint in the same frame during gestures — avoid a second rAF of lag. */
function paintFanNow() {
  fanRenderPending = false;
  renderFanCanvas();
}

function getFanHatchPattern(ctx) {
  if (fanHatchPattern) return fanHatchPattern;
  const off = document.createElement("canvas");
  off.width = 6;
  off.height = 6;
  const octx = off.getContext("2d");
  octx.strokeStyle = "rgba(31,29,26,0.18)";
  octx.lineWidth = 1.2;
  octx.beginPath();
  octx.moveTo(0, 6);
  octx.lineTo(6, 0);
  octx.stroke();
  fanHatchPattern = ctx.createPattern(off, "repeat");
  return fanHatchPattern;
}

function renderFanCanvas() {
  const scene = state.fanScene;
  const canvas = document.getElementById("fan-canvas");
  if (!scene || !canvas || state.view !== "tree" || state.treeLayout !== "fan") return;
  const t0 = performance.now();
  setupFanCanvasSize();
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = canvas._dpr || Math.min(window.devicePixelRatio || 1, 2);
  const cssW = canvas._cssW || canvas.clientWidth || window.innerWidth;
  const cssH = canvas._cssH || canvas.clientHeight || window.innerHeight;
  const s = state.scale;
  const tx = state.tx;
  const ty = state.ty;

  // Clear transparent canvas so parchment radial background on .tree-viewport shows through
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  // Camera transform: world -> screen (with Retina dpr)
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty);

  // Visible world rectangle with small margin for viewport culling
  const padW = 14 / s;
  const visMinX = -tx / s - padW;
  const visMaxX = (cssW - tx) / s + padW;
  const visMinY = -ty / s - padW;
  const visMaxY = (cssH - ty) / s + padW;

  const { cx, cy } = scene;

  // 1. Background generation rings (only those intersecting visible viewport)
  ctx.lineCap = "butt";
  for (let i = 0; i < scene.bgRings.length; i++) {
    const rg = scene.bgRings[i];
    if (cx + rg.r < visMinX || cx - rg.r > visMaxX || cy + rg.r < visMinY || cy - rg.r > visMaxY) continue;
    ctx.beginPath();
    ctx.arc(cx, cy, rg.r, rg.a0Rad, rg.a1Rad, false);
    ctx.strokeStyle = rg.stroke;
    ctx.lineWidth = rg.sw / s;
    ctx.stroke();
  }

  // 2. Empty dashed placeholder slots (Gens 1-4)
  if (scene.emptyWedges.length) {
    ctx.save();
    ctx.fillStyle = "rgba(243,237,226,0.45)";
    ctx.strokeStyle = "#d6ccb9";
    ctx.lineWidth = 0.75 / s;
    ctx.setLineDash([3 / s, 3 / s]);
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < scene.emptyWedges.length; i++) {
      const ew = scene.emptyWedges[i];
      if (ew.maxX < visMinX || ew.minX > visMaxX || ew.maxY < visMinY || ew.minY > visMaxY) continue;
      ctx.fill(ew.path2D);
      ctx.stroke(ew.path2D);
    }
    ctx.restore();
  }

  // 3. Visible ancestor wedges (culled by AABB!)
  const hasLineage = state.lineagePath.length > 0;
  const targetId = state.lineagePath[state.lineagePath.length - 1] || state.selectedPersonId;
  const hoveredId = state.hoveredPersonId;
  const highlighted = [];
  const labelQueue = [];
  let drawnCount = 0;

  ctx.lineJoin = "miter";
  for (let i = 0; i < scene.wedges.length; i++) {
    const w = scene.wedges[i];
    if (w.maxX < visMinX || w.minX > visMaxX || w.maxY < visMinY || w.minY > visMaxY) continue;
    drawnCount++;

    const onPath = hasLineage && state.lineageSet.has(w.id);
    const isTarget = w.id === targetId;
    const isHovered = w.id === hoveredId;

    let alphaMul = 1;
    if (w.dimmed) alphaMul = 0.14;
    else if (hasLineage && !onPath) alphaMul = 0.36;
    // Soften deep outer rings at the default fit, but keep them visible (every gen still paints).
    if (!onPath && !isTarget && !isHovered && w.gen > 10) {
      const fit = state.fitScale || 0.3;
      const zoomBoost = Math.min(1, Math.max(0, (s / fit - 1.05) / 2.2));
      const fade = Math.max(0.28, 1 - (w.gen - 10) * 0.055);
      alphaMul *= fade + (1 - fade) * zoomBoost;
    }

    const baseOp = w.isCompiledOuter ? (w.fillOpacity * 0.72) : w.fillOpacity;
    const fillAlpha = (onPath || isTarget) ? Math.min(0.96, baseOp + 0.1) : (baseOp * alphaMul);

    ctx.globalAlpha = fillAlpha;
    ctx.fillStyle = w.fill;
    ctx.fill(w.path2D);

    if (w.isCompiledOuter || w.isThinBridgeWedge) {
      ctx.save();
      ctx.globalAlpha = (w.isThinBridgeWedge ? 0.24 : 0.16) * alphaMul;
      ctx.fillStyle = "#faf6ee";
      ctx.fill(w.path2D);
      ctx.globalAlpha = (w.isThinBridgeWedge ? 0.88 : 0.52) * alphaMul;
      ctx.strokeStyle = w.isThinBridgeWedge ? "#D97706" : "#b89f78";
      ctx.lineWidth = (w.isThinBridgeWedge ? 1.25 : 0.7) / s;
      ctx.setLineDash([3.2 / s, 2.2 / s]);
      ctx.stroke(w.path2D);
      ctx.restore();
    }

    if (w.isTentative) {
      const pat = getFanHatchPattern(ctx);
      if (pat) {
        ctx.save();
        ctx.globalAlpha = alphaMul;
        ctx.fillStyle = pat;
        ctx.fill(w.path2D);
        ctx.strokeStyle = w.inkColor;
        ctx.lineWidth = 0.8 / s;
        ctx.setLineDash([3 / s, 2 / s]);
        ctx.stroke(w.path2D);
        ctx.restore();
      }
    }

    if (!w.isCompiledOuter && !w.isThinBridgeWedge && w.strokeWidth > 0) {
      ctx.globalAlpha = alphaMul;
      ctx.strokeStyle = "#f7f2e8";
      ctx.lineWidth = w.strokeWidth / s;
      ctx.lineJoin = "round";
      ctx.lineCap = "butt";
      ctx.stroke(w.path2D);
    }

    if (onPath || isTarget || isHovered) {
      highlighted.push({ w, onPath, isTarget, isHovered });
    }

    // Queue live crisp text for visible wedges meeting screen readability threshold.
    // Focused lineage always gets labels; outer gens stay quieter at the default fit.
    const sw = w.availW * s;
    const sh = w.availH * s;
    const nfs = w.nameFs * s;
    const scrCross = (w.isTangential ? w.ringThick : w.arcPx) * s;
    const scrAlong = (w.isTangential ? w.arcPx : w.ringThick) * s;
    const forceLabel = onPath || isTarget || isHovered;
    const mobileQuiet = window.innerWidth < 700 && w.gen > 5 && !forceLabel;
    const closeGen = w.gen <= 4 || forceLabel;
    // Gentler thresholds so names fade in earlier and stay readable in their wedges.
    const crossNeed = closeGen ? 4.0 : mobileQuiet ? 8 : 5.5;
    const alongNeed = closeGen ? 6.5 : mobileQuiet ? 12 : 9;
    const swNeed = closeGen ? 11 : mobileQuiet ? 24 : 16;
    const nfsNeed = closeGen ? 3.1 : mobileQuiet ? 5.0 : 4.2;
    if (forceLabel || (w.gen <= 3 && nfs >= 3.0) || (scrCross >= crossNeed && scrAlong >= alongNeed && sw >= swNeed && sh >= 6.5 && nfs >= nfsNeed)) {
      labelQueue.push({ w, alphaMul: forceLabel ? Math.max(alphaMul, 0.9) : alphaMul, sw, sh, nfs, forceLabel });
    }
  }

  // 4. Highlighted lineage stroke + active/hover crisp borders ON TOP (no shadowBlur blur)
  if (highlighted.length) {
    ctx.globalAlpha = 1;
    for (let i = 0; i < highlighted.length; i++) {
      const { w, onPath, isTarget, isHovered } = highlighted[i];
      if (onPath) {
        ctx.strokeStyle = "rgba(212, 154, 42, 0.38)";
        ctx.lineWidth = 4.2 / s;
        ctx.stroke(w.path2D);
        ctx.strokeStyle = "#d49a2a";
        ctx.lineWidth = 2.2 / s;
        ctx.stroke(w.path2D);
      }
      if (isTarget || isHovered) {
        ctx.strokeStyle = "#1f1d1a";
        ctx.lineWidth = (isTarget ? 2.0 : 1.35) / s;
        ctx.stroke(w.path2D);
      }
    }
  }

  // 5. Crisp live typography at EVERY frame (ZERO blur while pinching!)
  if (labelQueue.length) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < labelQueue.length; i++) {
      const { w, alphaMul, sw, sh, nfs, forceLabel } = labelQueue[i];
      let nameOp = 0;
      if (forceLabel) {
        nameOp = Math.min(1, Math.max(0.62, nfs / 5.5, sw / 28));
      } else if (w.gen <= 3) {
        nameOp = Math.min(1, Math.max(0.55, nfs / 4.8, sw / 18));
      } else if (sw >= 18 && sh >= 7 && nfs >= 4.4) {
        nameOp = Math.min(1, (sw - 16) / 14, (sh - 6.5) / 6, (nfs - 4.2) / 3.0);
      }
      if (nameOp <= 0.02) continue;

      ctx.save();
      ctx.translate(w.px, w.py);
      ctx.rotate(w.rotRad);

      ctx.globalAlpha = nameOp * alphaMul;
      ctx.fillStyle = "#1b1711";
      ctx.font = "500 " + w.nameFs.toFixed(2) + 'px "Newsreader", Georgia, serif';
      ctx.fillText(w.displayName, 0, w.nameY, w.availW);

      if (w.hasDates) {
        const dfs = w.dateFs * s;
        let dop = 0;
        if (w.gen <= 2 && sh >= 18) dop = 0.85;
        else if (sw >= 40 && sh >= 18 && dfs >= 5.0) {
          dop = Math.min(0.88, (sw - 38) / 18, (sh - 17) / 9, (dfs - 4.8) / 2.6);
        }
        if (dop > 0.02) {
          ctx.globalAlpha = dop * alphaMul;
          ctx.fillStyle = "rgba(27, 23, 17, 0.78)";
          ctx.font = "400 " + w.dateFs.toFixed(2) + 'px "JetBrains Mono", ui-monospace, monospace';
          ctx.fillText(w.dates, 0, w.dateY, w.availW);
        }
      }

      if (w.showPlace) {
        const pfs = w.placeFs * s;
        let pop = 0;
        if (sw >= 54 && sh >= 27 && pfs >= 4.8) {
          pop = Math.min(0.78, (sw - 52) / 20, (sh - 26) / 11, (pfs - 4.6) / 2.4);
        }
        if (pop > 0.02) {
          ctx.globalAlpha = pop * alphaMul;
          ctx.fillStyle = "rgba(27, 23, 17, 0.66)";
          ctx.font = "500 " + w.placeFs.toFixed(2) + 'px "Inter", -apple-system, sans-serif';
          ctx.fillText(w.placeLbl, 0, w.placeY, w.availW);
        }
      }
      ctx.restore();
    }
  }

  // 5b. v37: Pop's two family lines share one warm gold; a clean thin divider keeps them separate
  if (scene.popSplitLine) {
    const sl = scene.popSplitLine;
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = "#f7f2e8";
    ctx.lineWidth = 1.6 / s;
    ctx.beginPath();
    ctx.moveTo(sl.x0, sl.y0);
    ctx.lineTo(sl.x1, sl.y1);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Outer era/year markers (fade smoothly to 0 above 3.5x fitScale)
  const eraRatio = s / (state.fitScale || s || 1);
  const eraOp = eraRatio <= 3.5 ? 1 : Math.max(0, 1 - (eraRatio - 3.5) / 2.5);
  if (eraOp > 0.01 && scene.eraMarkers.length) {
    ctx.save();
    ctx.font = '400 5.4px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = "middle";
    for (let i = 0; i < scene.eraMarkers.length; i++) {
      const m = scene.eraMarkers[i];
      if (m.lblX < visMinX - 40 || m.lblX > visMaxX + 40 || m.lblY < visMinY - 20 || m.lblY > visMaxY + 20) continue;
      ctx.globalAlpha = 0.45 * eraOp;
      ctx.strokeStyle = "rgba(138,106,54,0.85)";
      ctx.lineWidth = 0.8 / s;
      ctx.beginPath();
      ctx.moveTo(m.t0x, m.t0y);
      ctx.lineTo(m.t1x, m.t1y);
      ctx.stroke();

      ctx.fillStyle = "#858077";
      ctx.textAlign = m.anchor;
      ctx.fillText(m.label, m.lblX, m.lblY);
    }
    ctx.restore();
  }

  // 7. Center Hub (Luke | Nate split or solo/centered root)
  const hub = scene.hub;
  if (cx + 80 >= visMinX && cx - 80 <= visMaxX && cy + 80 >= visMinY && cy - 80 <= visMaxY) {
    ctx.save();
    ctx.globalAlpha = 1;
    const grad = ctx.createRadialGradient(cx, cy - 5, 4, cx, cy, hub.rOuter);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(1, "#f7f2e8");

    ctx.beginPath();
    ctx.arc(cx, cy, hub.rOuter, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = "#b89458";
    ctx.lineWidth = 1.5 / s;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, hub.rInner, 0, Math.PI * 2);
    ctx.strokeStyle = "#e6dfd3";
    ctx.lineWidth = 0.75 / s;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (hub.isSplit) {
      // Subtle highlight on hovered/selected brother half
      const lukeHot = hoveredId === "p-luke-wagner" || targetId === "p-luke-wagner";
      const nateHot = hoveredId === "p-nate-wagner" || targetId === "p-nate-wagner";
      if (lukeHot || nateHot) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, hub.rInner - 1, lukeHot ? Math.PI / 2 : -Math.PI / 2, lukeHot ? (3 * Math.PI) / 2 : Math.PI / 2);
        ctx.closePath();
        ctx.fillStyle = "rgba(200, 169, 126, 0.14)";
        ctx.fill();
        ctx.restore();
      }

      // Vertical divider
      ctx.beginPath();
      ctx.moveTo(cx, cy - 40);
      ctx.lineTo(cx, cy + 30);
      ctx.strokeStyle = "#d9cdb6";
      ctx.lineWidth = 1 / s;
      ctx.stroke();

      // Luke (left) & Nate (right)
      ctx.fillStyle = "#232320";
      ctx.font = '500 22px "Instrument Serif", "Newsreader", Georgia, serif';
      ctx.fillText("Luke", cx - 31, cy - 10);
      ctx.fillText("Nate", cx + 31, cy - 10);

      ctx.fillStyle = "#57544d";
      ctx.font = '500 9.5px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText("Wagner", cx - 31, cy + 12);
      ctx.fillText("Wagner", cx + 31, cy + 12);

      ctx.fillStyle = "#858077";
      ctx.font = '500 8.6px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText("brothers", cx, cy + 38);

      // Partner link ticks to Brynna & Meredith
      ctx.lineCap = "round";
      for (let i = 0; i < hub.partnerLinks.length; i++) {
        const lk = hub.partnerLinks[i];
        ctx.beginPath();
        ctx.moveTo(lk.e0x, lk.e0y);
        ctx.lineTo(lk.e1x, lk.e1y);
        ctx.strokeStyle = lk.stroke;
        ctx.lineWidth = 2 / s;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(lk.hmx, lk.hmy, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = lk.stroke;
        ctx.fill();
      }
    } else {
      const rootHot = hoveredId === hub.rootId || targetId === hub.rootId;
      if (rootHot) {
        ctx.beginPath();
        ctx.arc(cx, cy, hub.rOuter, 0, Math.PI * 2);
        ctx.strokeStyle = "#1f1d1a";
        ctx.lineWidth = 1.8 / s;
        ctx.stroke();
      }
      ctx.fillStyle = "#232320";
      ctx.font = '500 27px "Instrument Serif", "Newsreader", Georgia, serif';
      ctx.fillText(hub.nm, cx, cy - 12, 118);
      ctx.font = '500 26px "Instrument Serif", "Newsreader", Georgia, serif';
      ctx.fillText(hub.sn, cx, cy + 13, 118);
      ctx.fillStyle = "#57544d";
      ctx.font = '500 10.8px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(hub.subText, cx, cy + 34, 112);
    }
    ctx.restore();
  }

  const dt = performance.now() - t0;
  fanPerf.lastMs = dt;
  fanPerf.frames++;
  fanPerf.avgMs = fanPerf.frames === 1 ? dt : fanPerf.avgMs * 0.85 + dt * 0.15;
  fanPerf.drawnWedges = drawnCount;
}

// Instant O(1) polar hit-test: screen (clientX, clientY) -> { id, gen, wedge } | null
function hitTestFan(clientX, clientY) {
  const scene = state.fanScene;
  const canvas = document.getElementById("fan-canvas");
  if (!scene || !canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const sx = clientX - rect.left;
  const sy = clientY - rect.top;
  const wx = (sx - state.tx) / state.scale;
  const wy = (sy - state.ty) / state.scale;
  const dx = wx - scene.cx;
  const dy = wy - scene.cy;
  const r = Math.hypot(dx, dy);

  if (r <= scene.hub.rOuter) {
    if (scene.hub.isSplit) {
      return { id: dx < 0 ? "p-luke-wagner" : "p-nate-wagner", gen: 0, wedge: null };
    }
    return { id: scene.hub.rootId, gen: 0, wedge: null };
  }

  const radii = scene.radii;
  if (r < radii[0] || r > radii[scene.maxGen]) return null;

  // Binary search generation ring
  let lo = 1, hi = scene.maxGen, g = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (r < radii[mid - 1]) hi = mid - 1;
    else if (r > radii[mid]) lo = mid + 1;
    else { g = mid; break; }
  }
  if (g === -1) return null;

  const list = scene.byGen.get(g);
  if (!list || !list.length) return null;
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  for (let i = 0; i < list.length; i++) {
    const w = list[i];
    if (r >= w.r0 - 2 && r <= w.r1 + 2 && angleInDegRange(deg, w.rawA0, w.rawA1)) {
      return { id: w.id, gen: w.gen, wedge: w };
    }
  }
  return null;
}

if (!fanResizeBound) {
  fanResizeBound = true;
  let _fanResizeRaf = null;
  let _lastResizeW = window.innerWidth;
  let _lastResizeH = window.innerHeight;
  window.addEventListener("resize", () => {
    const w = window.innerWidth, h = window.innerHeight;
    if (Math.abs(w - _lastResizeW) < 2 && Math.abs(h - _lastResizeH) < 4) return;
    _lastResizeW = w; _lastResizeH = h;
    if (_fanResizeRaf) cancelAnimationFrame(_fanResizeRaf);
    _fanResizeRaf = requestAnimationFrame(() => {
      _fanResizeRaf = null;
      if (state.view === "tree" && state.treeLayout === "fan" && state.fanScene) {
        if (setupFanCanvasSize()) requestFanRender();
      }
    });
  }, { passive: true });
}
if (!fanFontsReadyBound && document.fonts && document.fonts.ready) {
  fanFontsReadyBound = true;
  document.fonts.ready.then(() => {
    if (state.view === "tree" && state.treeLayout === "fan" && state.fanScene) {
      requestFanRender();
    }
  });
}

function buildPedigreeSvg() {
  const maxGen = state.maxGen || 34;
  const colW = 216, nodeW = 178, nodeH = 46;
  const nodes = [], edges = [], visited = new Set();
  let leafY = 40;
  const gapY = 56;

  const popGroupLabels = [];
  function place(personId, gen) {
    if (!personId || gen > maxGen || visited.has(personId)) return null;
    const person = byId.people.get(personId);
    if (!person) return null;
    visited.add(personId);
    const x = 40 + gen * colW;
    const pars = effectiveParentsOf(person);
    const pNodes = [];
    for (const pid of pars) {
      const pn = place(pid, gen + 1);
      if (pn) pNodes.push(pn);
    }
    let y;
    if (pNodes.length >= 2) y = (pNodes[0].y + pNodes[pNodes.length - 1].y) / 2;
    else if (pNodes.length === 1) y = pNodes[0].y;
    else { y = leafY; leafY += gapY; }
    const node = { person, x, y };
    nodes.push(node);
    for (const pn of pNodes) {
      let edgeColor = "#d4cbb9";
      if (person.id === "p-steve-wagner") {
        edgeColor = POP_BLOOD_PARENTS.includes(pn.person.id) ? POP_LINE_META.blood.fill : POP_LINE_META.name.fill;
      }
      edges.push([node, pn, edgeColor]);
    }
    if (person.id === "p-steve-wagner" && pNodes.length) {
      const bloodNodes = pNodes.filter((n) => POP_BLOOD_PARENTS.includes(n.person.id));
      const nameNodes = pNodes.filter((n) => POP_NAME_PARENTS.includes(n.person.id));
      if (bloodNodes.length) {
        const yMid = (bloodNodes[0].y + bloodNodes[bloodNodes.length - 1].y) / 2 + nodeH / 2;
        popGroupLabels.push({ x: x + nodeW + 10, y: yMid, label: "January & Sallady", meta: POP_LINE_META.blood });
      }
      if (nameNodes.length) {
        const yMid = (nameNodes[0].y + nameNodes[nameNodes.length - 1].y) / 2 + nodeH / 2;
        popGroupLabels.push({ x: x + nodeW + 10, y: yMid, label: "Wagner & Boyer", meta: POP_LINE_META.name });
      }
    }
    return node;
  }

  place(fanRootId(), 0);
  const maxX = Math.max(...nodes.map((n) => n.x)) + nodeW + 60;
  const maxY = Math.max(...nodes.map((n) => n.y)) + nodeH + 60;
  const edgeSvg = edges.map(([c, p, col]) => {
    const x1 = c.x + nodeW, y1 = c.y + nodeH / 2, x2 = p.x, y2 = p.y + nodeH / 2, xm = (x1 + x2) / 2;
    const sw = col === "#d4cbb9" ? 1.2 : 1.75;
    return '<path d="M ' + x1 + ' ' + y1 + ' H ' + xm + ' V ' + y2 + ' H ' + x2 + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '" />';
  }).join("") + popGroupLabels.map((gl) => {
    const w = Math.max(126, gl.label.length * 6.1 + 14);
    return '<g class="ped-pop-badge" transform="translate(' + (gl.x - 4) + ',' + (gl.y - 10) + ')">'
      + '<rect width="' + w.toFixed(0) + '" height="18" rx="9" fill="' + gl.meta.pillBg + '" stroke="' + gl.meta.pillStroke + '" stroke-width="1" />'
      + '<text x="8" y="12.5" font-family="JetBrains Mono, ui-monospace, monospace" font-size="9.2" font-weight="600" fill="' + gl.meta.pillInk + '">' + esc(gl.label) + '</text></g>';
  }).join("");
  const nodeSvg = nodes.map(({ person, x, y }) => {
    const b = getBranch(person.branch);
    const dimmed = !personMatchesBranch(person);
    const dates = lifespan(person);
    const nm = person.name.length > 22 ? person.name.slice(0, 21) + "…" : person.name;
    return '<g class="ped-node ' + (dimmed ? "is-dimmed" : "") + '" data-person="' + person.id + '" transform="translate(' + x + ', ' + y + ')">'
      + '<rect width="' + nodeW + '" height="' + nodeH + '" rx="9" fill="#ffffff" stroke="' + (state.selectedPersonId === person.id ? "#1f1d1a" : "#e6dfd3") + '" stroke-width="' + (state.selectedPersonId === person.id ? 1.8 : 1) + '" />'
      + '<rect width="4.5" height="' + nodeH + '" rx="2" fill="' + b.color + '" />'
      + '<text x="13" y="19" class="fan-label-name" font-size="15.5">' + esc(nm) + '</text>'
      + '<text x="13" y="35" class="fan-label-dates" font-size="12">' + esc(dates || person.relationship) + '</text></g>';
  }).join("");
  let partnerSvg = "";
  const rootNode = nodes.find((n) => n.person.id === fanRootId());
  if (rootNode) {
    (rootNode.person.partners || []).map((id) => byId.people.get(id)).filter(Boolean).forEach((pt, i) => {
      const px = rootNode.x, py = rootNode.y + nodeH + 22 + i * (nodeH + 10);
      partnerSvg += '<path d="M ' + (px + 22) + ' ' + (rootNode.y + nodeH) + ' V ' + py + ' H ' + px + '" fill="none" stroke="#d9a3a0" stroke-width="1.2" stroke-dasharray="3 3" />'
        + '<g class="ped-node ped-partner" data-person="' + pt.id + '" transform="translate(' + px + ', ' + py + ')">'
        + '<rect width="' + nodeW + '" height="' + nodeH + '" rx="23" fill="#fdf1ef" stroke="#d98c86" stroke-width="1.2" />'
        + '<text x="16" y="19" class="fan-label-name" font-size="15.5">' + esc(pt.name) + '</text>'
        + '<text x="16" y="35" class="fan-label-dates" font-size="12">' + esc(pt.sex === "M" ? "Fiancé" : "Fiancée") + ' ♥</text></g>';
    });
  }
  const allMaxY = Math.max(maxY, ...nodes.filter(() => partnerSvg).map(() => (rootNode ? rootNode.y + nodeH + 22 + nodeH + 40 : 0)));
  return '<svg class="pedigree-svg" id="tree-svg" width="' + maxX + '" height="' + allMaxY + '" viewBox="0 0 ' + maxX + ' ' + allMaxY + '" data-w="' + maxX + '" data-h="' + allMaxY + '">' + edgeSvg + nodeSvg + partnerSvg + '</svg>';
}

var treeWindowMouseBound = false;
var lastTreeTouchAt = -1e9;
var fanGestureActive = false;
var fanAnimActive = false;
var fanWheelTimer = null;
var fanCommitPending = false;
var fanCommitted = { svg: null, scale: 1, tx: 0, ty: 0, vw: 0, vh: 0 };
var fanLodTier = -1;
const MIN_TREE_SCALE = 0.14;
const MAX_TREE_SCALE = 80.0;

function cancelTreeAnim() {
  fanAnimActive = false; // v18
  if (state.treeAnim) {
    cancelAnimationFrame(state.treeAnim);
    state.treeAnim = null;
  }
}

function animateTreeTo(targetTx, targetTy, targetScale, dur = 320) {
  cancelTreeAnim();
  if (!Number.isFinite(targetTx) || !Number.isFinite(targetTy) || !Number.isFinite(targetScale)) return;
  fanAnimActive = true; // v18: GPU preview during eased fly-to, crisp commit at the end
  const s0 = state.scale, x0 = state.tx, y0 = state.ty;
  const s1 = Math.max(MIN_TREE_SCALE, Math.min(MAX_TREE_SCALE, targetScale));
  // Slightly longer zooms feel smoother on phones; keep short hops snappy.
  const dist = Math.hypot(targetTx - x0, targetTy - y0) + Math.abs(Math.log((s1 + 0.01) / (s0 + 0.01))) * 180;
  const useDur = Math.max(dur, Math.min(720, dur + dist * 0.18));
  const t0 = performance.now();
  function step(now) {
    const u = Math.min(1, (now - t0) / useDur);
    // Ease-in-out cubic — soft start/stop for zoom transitions.
    const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    state.scale = s0 + (s1 - s0) * ease;
    state.tx = x0 + (targetTx - x0) * ease;
    state.ty = y0 + (targetTy - y0) * ease;
    applyTreeTransform();
    if (u < 1) {
      state.treeAnim = requestAnimationFrame(step);
    } else {
      state.treeAnim = null;
      fanAnimActive = false;
      commitFanSoon();
    }
  }
  state.treeAnim = requestAnimationFrame(step);
}

function setActiveEraPill(era) {
  state.activeEra = era;
  document.querySelectorAll("[data-era]").forEach((el) => {
    el.classList.toggle("active", el.dataset.era === era);
  });
}

function zoomToFanHit(hit, dur = 320) {
  if (!hit) return;
  const scene = state.fanScene;
  if (!scene) return;
  const g = hit.gen || 0;
  const vw = window.innerWidth, vh = window.innerHeight;
  const isMob = vw < 700;
  let targetS = g <= 2 ? (isMob ? 1.25 : 1.55)
    : g <= 4 ? (isMob ? 2.1 : 2.6)
    : g <= 7 ? (isMob ? 5.2 : 6.2)
    : g <= 14 ? (isMob ? 5.5 : 7.5)
    : g <= 24 ? (isMob ? 7.5 : 10)
    : (isMob ? 9.5 : 12.5);
  if (state.scale >= targetS * 0.72) {
    setActiveEraPill("full");
    fitTree(true);
    return;
  }
  const px = hit.wedge ? hit.wedge.px : scene.cx;
  const py = hit.wedge ? hit.wedge.py : scene.cy;
  setActiveEraPill("");
  animateTreeTo(vw / 2 - px * targetS, vh * 0.48 - py * targetS, targetS, dur);
}

function zoomToWedge(wedgeEl, dur = 320) {
  const pathEl = wedgeEl?.querySelector(".wedge-path, rect") || wedgeEl;
  if (!pathEl || typeof pathEl.getBBox !== "function") return;
  const bb = pathEl.getBBox();
  const g = parseInt(wedgeEl.dataset.gen, 10) || 1;
  const vw = window.innerWidth, vh = window.innerHeight;
  const isMob = vw < 700;
  let targetS = g <= 2 ? (isMob ? 1.25 : 1.55)
    : g <= 4 ? (isMob ? 2.1 : 2.6)
    : g <= 7 ? (isMob ? 5.2 : 6.2)
    : g <= 14 ? (isMob ? 5.5 : 7.5)
    : g <= 24 ? (isMob ? 7.5 : 10)
    : (isMob ? 9.5 : 12.5);
  if (state.scale >= targetS * 0.72) {
    setActiveEraPill("full");
    fitTree(true);
    return;
  }
  const px = bb.x + bb.width / 2;
  const py = bb.y + bb.height / 2;
  setActiveEraPill("");
  animateTreeTo(vw / 2 - px * targetS, vh * 0.48 - py * targetS, targetS, dur);
}

function jumpToEra(era) {
  const sc = state.treeLayout === "fan" ? state.fanScene : null;
  const svg = sc ? null : document.getElementById("tree-svg");
  if (!sc && !svg) return;
  setActiveEraPill(era);
  if (era === "full") {
    fitTree(true);
    return;
  }
  const vw = window.innerWidth, vh = window.innerHeight;
  const isMob = vw < 700;
  const cx = sc ? sc.cx : (parseFloat(svg.dataset.cx) || 0);
  const cy = sc ? sc.cy : (parseFloat(svg.dataset.cy) || 0);
  if (era === "grandparents") {
    const s = isMob ? 1.05 : 1.38;
    animateTreeTo(vw / 2 - cx * s, vh * 0.56 - (cy - 110) * s, s, 400);
    return;
  }
  if (era === "1700s") {
    if (sc) {
      const w = sc.byPerson.get("p-james-scott-brenton-sr") || (sc.byGen.get(9) || [])[0] || (sc.byGen.get(8) || [])[0];
      if (w) {
        const s = isMob ? 6.2 : 7.2;
        animateTreeTo(vw / 2 - w.px * s, vh * 0.48 - w.py * s, s, 440);
      }
    } else {
      const targetEl = document.querySelector('[data-person="p-james-scott-brenton-sr"]')
        || document.querySelector('.fan-wedge[data-gen="9"]')
        || document.querySelector('.fan-wedge[data-gen="8"]');
      if (targetEl) {
        const bb = targetEl.querySelector(".wedge-path").getBBox();
        const s = isMob ? 6.2 : 7.2;
        animateTreeTo(vw / 2 - (bb.x + bb.width / 2) * s, vh * 0.48 - (bb.y + bb.height / 2) * s, s, 440);
      }
    }
    return;
  }
  if (era === "1100s") {
    if (sc) {
      const w = sc.byPerson.get("p-william-marshal") || sc.byPerson.get("p-richard-strongbow-clare") || (sc.byGen.get(31) || [])[0];
      if (w) {
        const s = isMob ? 7.5 : 10.5;
        animateTreeTo(vw / 2 - w.px * s, vh * 0.48 - w.py * s, s, 480);
      }
    } else {
      const targetEl = document.querySelector('[data-person="p-william-marshal"]')
        || document.querySelector('[data-person="p-richard-strongbow-clare"]')
        || document.querySelector('.fan-wedge[data-gen="31"]');
      if (targetEl) {
        const bb = targetEl.querySelector(".wedge-path").getBBox();
        const s = isMob ? 7.5 : 10.5;
        animateTreeTo(vw / 2 - (bb.x + bb.width / 2) * s, vh * 0.48 - (bb.y + bb.height / 2) * s, s, 480);
      }
    }
  }
}

function bindTreeInteractions() {
  const vp = document.getElementById("tree-viewport");
  const tooltip = document.getElementById("tree-tooltip");
  let lastTapTime = 0, lastTapX = 0, lastTapY = 0;
  let tapTimer = null;

  const fanCanvas = document.getElementById("fan-canvas");
  if (fanCanvas && state.treeLayout === "fan") {
    // Desktop hover via O(1) polar hit-testing
    fanCanvas.addEventListener("mousemove", (e) => {
      if (state.dragging) return;
      if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return;
      const hit = hitTestFan(e.clientX, e.clientY);
      const nextId = hit ? hit.id : null;
      if (nextId !== state.hoveredPersonId) {
        state.hoveredPersonId = nextId;
        fanCanvas.style.cursor = nextId ? "pointer" : "grab";
        requestFanRender();
      }
      if (hit) {
        const p = byId.people.get(hit.id);
        if (p) {
          const dates = lifespan(p);
          const b = getBranch(p.branch);
          tooltip.innerHTML = `
            <div class="tt-name">${esc(p.name)}</div>
            <div class="tt-meta">${esc(p.relationship)}${dates ? " · " + esc(dates) : ""} · ${esc(b.shortName)}</div>
          `;
          tooltip.hidden = false;
          positionTooltip(e);
        }
      } else {
        tooltip.hidden = true;
      }
    });
    fanCanvas.addEventListener("mouseleave", () => {
      tooltip.hidden = true;
      if (state.hoveredPersonId) {
        state.hoveredPersonId = null;
        requestFanRender();
      }
    });
    fanCanvas.addEventListener("dblclick", (e) => {
      e.preventDefault();
      if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
      const hit = hitTestFan(e.clientX, e.clientY);
      if (hit) zoomToFanHit(hit, 350);
    });
    fanCanvas.addEventListener("click", (e) => {
      if (state.didDrag) return;
      const hit = hitTestFan(e.clientX, e.clientY);
      if (!hit) {
        if (state.lineagePath.length || state.peekPersonId) {
          hidePeekCard(true);
        }
        return;
      }
      const now = performance.now();
      const isDoubleTap = (now - lastTapTime < 310) && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 28;
      lastTapTime = now;
      lastTapX = e.clientX;
      lastTapY = e.clientY;
      if (isDoubleTap) {
        if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
        zoomToFanHit(hit, 350);
        return;
      }
      // Tap a person/branch: highlight immediately, then fly once the peek is painted.
      if (tapTimer) clearTimeout(tapTimer);
      highlightPersonOnFan(hit.id);
      showPeekCard(hit.id);
      updateTreeBackChip(true);
      tapTimer = setTimeout(() => {
        tapTimer = null;
        requestAnimationFrame(() => flyToPersonWedge(hit.id, 420));
      }, 40);
    });
  } else {
    // Pedigree SVG: DOM-based hover & click
    vp.querySelectorAll("[data-person]").forEach((el) => {
      el.addEventListener("mouseenter", (e) => {
        if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return;
        const p = byId.people.get(el.dataset.person);
        if (!p) return;
        const dates = lifespan(p);
        const b = getBranch(p.branch);
        tooltip.innerHTML = `
          <div class="tt-name">${esc(p.name)}</div>
          <div class="tt-meta">${esc(p.relationship)}${dates ? " · " + esc(dates) : ""} · ${esc(b.shortName)}</div>
        `;
        tooltip.hidden = false;
        positionTooltip(e);
      });
      el.addEventListener("mousemove", positionTooltip);
      el.addEventListener("mouseleave", () => { tooltip.hidden = true; });
      el.addEventListener("dblclick", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
        zoomToWedge(el, 350);
      });
      el.addEventListener("click", (e) => {
        if (state.didDrag) return;
        e.stopPropagation();
        const now = performance.now();
        const isDoubleTap = (now - lastTapTime < 310) && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 28;
        lastTapTime = now;
        lastTapX = e.clientX;
        lastTapY = e.clientY;
        if (isDoubleTap) {
          if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
          zoomToWedge(el, 350);
          return;
        }
        const isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
        if (isCoarse) {
          if (tapTimer) clearTimeout(tapTimer);
          tapTimer = setTimeout(() => {
            tapTimer = null;
            openPerson(el.dataset.person);
          }, 210);
        } else {
          openPerson(el.dataset.person);
        }
      });
    });

    vp.addEventListener("click", (e) => {
      if (state.didDrag) return;
      if (!e.target.closest("[data-person]") && state.lineagePath.length) {
        clearLineageHighlight();
      }
    });
  }

  // Mouse pan
  vp.addEventListener("mousedown", (e) => {
    if (performance.now() - lastTreeTouchAt < 900) return; // v18: ignore iOS compatibility mouse events after touch
    if (e.button !== 0) return;
    cancelTreeAnim();
    stopTreeInertia();
    state.dragging = true;
    state.didDrag = false;
    state.dragStartX = e.clientX;
    state.dragStartY = e.clientY;
    state.dragOriginX = state.tx;
    state.dragOriginY = state.ty;
    vp.classList.add("dragging");
  });
  if (!treeWindowMouseBound) {
    treeWindowMouseBound = true;
    window.addEventListener("mousemove", onTreeMouseMove);
    window.addEventListener("mouseup", onTreeMouseUp);
  }

  // Smooth focal-point wheel zoom around cursor
  vp.addEventListener("wheel", (e) => {
    if (e.target && e.target.closest && e.target.closest(".peek-card, .fan-era-bar, .family-dock, .story-strip-wrap, .drawer, .modal-overlay, .place-drawer, .dropdown-panel")) return;
    e.preventDefault();
    cancelTreeAnim();
    const dy = Math.max(-180, Math.min(180, e.deltaY));
    const factor = Math.pow(1.0022, -dy);
    if (!Number.isFinite(factor) || factor <= 0) return;
    setActiveEraPill("");
    fanGestureActive = true; // v18: GPU preview while wheeling
    zoomTreeAt(factor, e.clientX, e.clientY);
    clearTimeout(fanWheelTimer);
    fanWheelTimer = setTimeout(() => { fanWheelTimer = null; fanGestureActive = false; commitFanSoon(); }, 140);
  }, { passive: false });

  // v18: single-input-system touch state machine (Touch Events only on touch screens).
  // Tracks every finger by identifier so 2->1 handoffs and stray touches never jump.
  const tpts = new Map(); // identifier -> {x, y}
  let tMode = "none"; // none | drag | pinch
  let pinchDist = 0, pinchMidX = 0, pinchMidY = 0;
  const syncTouches = (e) => {
    tpts.clear();
    for (let i = 0; i < e.touches.length; i++) {
      const t = e.touches[i];
      tpts.set(t.identifier, { x: t.clientX, y: t.clientY });
    }
  };
  const twoPts = () => Array.from(tpts.values());
  const beginDrag = (p) => {
    tMode = "drag";
    state.dragging = true;
    state.dragStartX = p.x;
    state.dragStartY = p.y;
    state.dragOriginX = state.tx;
    state.dragOriginY = state.ty;
    treeVel.t = 0; treeVel.vx = 0; treeVel.vy = 0;
    trackTreeVelocity(p.x, p.y);
  };
  const beginPinch = () => {
    tMode = "pinch";
    state.dragging = false;
    state.didDrag = true;
    const [a, b] = twoPts();
    pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    pinchMidX = (a.x + b.x) / 2;
    pinchMidY = (a.y + b.y) / 2;
    treeVel.vx = 0; treeVel.vy = 0;
  };
  vp.addEventListener("touchstart", (e) => {
    lastTreeTouchAt = performance.now();
    cancelTreeAnim();
    stopTreeInertia();
    fanGestureActive = true;
    syncTouches(e);
    if (tpts.size === 1) {
      state.didDrag = false;
      beginDrag(twoPts()[0]);
    } else if (tpts.size >= 2) {
      beginPinch();
    }
  }, { passive: true });

  vp.addEventListener("touchmove", (e) => {
    if (e.target && e.target.closest && e.target.closest(".peek-card, .fan-era-bar, .family-dock, .story-strip-wrap, .drawer, .modal-overlay, .place-drawer, .dropdown-panel")) return;
    lastTreeTouchAt = performance.now();
    if (e.cancelable) e.preventDefault();
    syncTouches(e);
    if (tpts.size === 1) {
      const p = twoPts()[0];
      if (tMode !== "drag") { beginDrag(p); state.didDrag = true; return; }
      const dx = p.x - state.dragStartX;
      const dy = p.y - state.dragStartY;
      if (Math.hypot(dx, dy) > 8) state.didDrag = true;
      state.tx = state.dragOriginX + dx;
      state.ty = state.dragOriginY + dy;
      trackTreeVelocity(p.x, p.y);
      scheduleTreeTransform();
    } else if (tpts.size >= 2) {
      if (tMode !== "pinch") beginPinch();
      const [a, b] = twoPts();
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      state.didDrag = true;
      if (Number.isFinite(midX) && Number.isFinite(midY)) {
        state.tx += (midX - pinchMidX);
        state.ty += (midY - pinchMidY);
      }
      if (pinchDist > 6 && dist > 6 && Number.isFinite(dist)) {
        setActiveEraPill("");
        zoomTreeAt(dist / pinchDist, midX, midY, true);
      } else {
        scheduleTreeTransform();
      }
      if (dist > 6) pinchDist = dist;
      pinchMidX = midX;
      pinchMidY = midY;
    }
  }, { passive: false });

  const onTouchFinish = (e) => {
    lastTreeTouchAt = performance.now();
    syncTouches(e);
    if (tpts.size >= 2) {
      beginPinch();
      return;
    }
    if (tpts.size === 1) {
      // Seamless 2->1 handoff: re-anchor to the remaining finger, zero inertia
      const wasPinch = tMode === "pinch";
      beginDrag(twoPts()[0]);
      if (wasPinch) state.didDrag = true;
      treeVel.vx = 0; treeVel.vy = 0; treeVel.t = 0;
      return;
    }
    const wasDrag = tMode === "drag" && state.dragging && state.didDrag && e.type !== "touchcancel";
    tMode = "none";
    state.dragging = false;
    fanGestureActive = false;
    if (wasDrag) startTreeInertia();
    if (!treeVel.raf) commitFanSoon();
  };
  vp.addEventListener("touchend", onTouchFinish, { passive: true });
  vp.addEventListener("touchcancel", onTouchFinish, { passive: true });
}

function onTreeMouseMove(e) {
  if (!state.dragging || state.view !== "tree") return;
  fanGestureActive = true;
  const dx = e.clientX - state.dragStartX;
  const dy = e.clientY - state.dragStartY;
  if (Math.hypot(dx, dy) > 4) state.didDrag = true;
  state.tx = state.dragOriginX + dx;
  state.ty = state.dragOriginY + dy;
  scheduleTreeTransform();
}
const treeVel = { vx: 0, vy: 0, x: 0, y: 0, t: 0, raf: null };
function stopTreeInertia() {
  if (treeVel.raf) cancelAnimationFrame(treeVel.raf);
  treeVel.raf = null;
  treeVel.vx = 0; treeVel.vy = 0;
}
function trackTreeVelocity(x, y) {
  const now = performance.now();
  const dt = now - treeVel.t;
  if (treeVel.t && dt > 0 && dt < 80) {
    treeVel.vx = 0.7 * ((x - treeVel.x) / dt) + 0.3 * treeVel.vx;
    treeVel.vy = 0.7 * ((y - treeVel.y) / dt) + 0.3 * treeVel.vy;
  }
  treeVel.x = x; treeVel.y = y; treeVel.t = now;
}
function startTreeInertia() {
  if (performance.now() - treeVel.t > 90) { stopTreeInertia(); commitFanSoon(); return; }
  let vx = treeVel.vx * 16.67, vy = treeVel.vy * 16.67; // px per frame
  const speed = Math.hypot(vx, vy);
  if (speed < 1.2) { stopTreeInertia(); commitFanSoon(); return; }
  const max = 60;
  if (speed > max) { vx *= max / speed; vy *= max / speed; }
  if (treeVel.raf) cancelAnimationFrame(treeVel.raf);
  let last = performance.now();
  const step = (now) => {
    const dt = Math.min(40, now - last) / 16.67;
    last = now;
    state.tx += vx * dt;
    state.ty += vy * dt;
    const decay = Math.pow(0.90, dt); // slightly snappier damping
    vx *= decay; vy *= decay;
    // Only soft-clamp overall tree bounds — do NOT pull toward the hub while zoomed into a branch.
    const vw = window.innerWidth, vh = window.innerHeight;
    const sc = state.fanScene;
    if (sc && sc.fullBBox) {
      const bb = sc.fullBBox;
      const s = state.scale;
      const minX = state.tx + bb.x * s;
      const maxX = state.tx + (bb.x + bb.width) * s;
      const minY = state.ty + bb.y * s;
      const maxY = state.ty + (bb.y + bb.height) * s;
      const pad = 48;
      if (maxX < pad) { state.tx += (pad - maxX) * 0.18; vx *= 0.7; }
      else if (minX > vw - pad) { state.tx -= (minX - (vw - pad)) * 0.18; vx *= 0.7; }
      if (maxY < pad) { state.ty += (pad - maxY) * 0.18; vy *= 0.7; }
      else if (minY > vh - pad) { state.ty -= (minY - (vh - pad)) * 0.18; vy *= 0.7; }
    }
    applyTreeTransform();
    if (Math.hypot(vx, vy) > 0.15) treeVel.raf = requestAnimationFrame(step);
    else { treeVel.raf = null; commitFanSoon(); }
  };
  treeVel.raf = requestAnimationFrame(step);
}

function onTreeMouseUp() {
  document.getElementById("tree-viewport")?.classList.remove("dragging");
  if (!state.dragging) return;
  state.dragging = false;
  if (fanGestureActive) { fanGestureActive = false; commitFanSoon(); }
}

function positionTooltip(e) {
  const tt = document.getElementById("tree-tooltip");
  tt.style.left = Math.min(window.innerWidth - 270, e.clientX + 14) + "px";
  tt.style.top = Math.min(window.innerHeight - 70, e.clientY + 14) + "px";
}

// v17: union bounding box of fan wedges in generations 0..maxCoreGen (SVG user units)
function fanCoreBBox(svg, maxCoreGen = 10) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, n = 0;
  svg.querySelectorAll(".fan-wedge[data-gen]").forEach((el) => {
    const g = parseInt(el.dataset.gen, 10);
    if (!Number.isFinite(g) || g > maxCoreGen) return;
    let bb;
    try { bb = el.getBBox(); } catch (_) { return; }
    if (!bb || (bb.width <= 0 && bb.height <= 0)) return;
    x0 = Math.min(x0, bb.x); y0 = Math.min(y0, bb.y);
    x1 = Math.max(x1, bb.x + bb.width); y1 = Math.max(y1, bb.y + bb.height);
    n++;
  });
  if (!n || !Number.isFinite(x0)) return null;
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

function fitTree(animate = false) {
  const scObj = state.treeLayout === "fan" ? state.fanScene : null;
  const svg = scObj ? null : document.getElementById("tree-svg");
  if (!scObj && !svg) return;
  let w = scObj ? scObj.w : parseFloat(svg.dataset.w);
  let h = scObj ? scObj.h : parseFloat(svg.dataset.h);
  let bx = 0, by = 0;
  if (scObj) {
    // Fit the CORE (Luke/Nate + close gens) so names stay large. Outer rings compress
    // in layout and fade at paint — never shrink the whole wheel to fit outliers.
    const isMobFit = window.innerWidth < 700;
    const bb = scObj.coreBBox || scObj.fullBBox;
    if (bb && bb.width > 10 && bb.height > 10) {
      const m = Math.max(bb.width, bb.height) * (isMobFit ? 0.05 : 0.04);
      bx = bb.x - m; by = bb.y - m; w = bb.width + m * 2; h = bb.height + m * 2;
    }
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMob = vw < 700;
  const topbar = document.querySelector(".topbar");
  const topbarH = topbar ? topbar.getBoundingClientRect().height : (isMob ? 70 : 58);
  // Family quick-jump dock removed — only a light bottom margin (peek covers itself).
  const padX = isMob ? 26 : 52;
  const padTop = topbarH + (isMob ? 14 : 16);
  const padBottom = isMob ? 20 : 28;
  const padY = padTop + padBottom;
  const sc = Math.min((vw - padX * 2) / w, (vh - padY) / h, isMob ? 1.35 : 1.45);
  const targetScale = Math.max(MIN_TREE_SCALE, sc);
  state.fitScale = targetScale;
  const targetTx = (vw - w * targetScale) / 2 - bx * targetScale;
  const targetTy = padTop + (vh - padY - h * targetScale) * 0.5 - by * targetScale;
  setActiveEraPill("full");
  updateTreeBackChip(false);
  if (animate) {
    animateTreeTo(targetTx, targetTy, targetScale, 320);
  } else {
    cancelTreeAnim();
    state.scale = targetScale;
    state.tx = targetTx;
    state.ty = targetTy;
    applyTreeTransform();
  }
}

function zoomTreeBy(factor) {
  cancelTreeAnim();
  setActiveEraPill("");
  zoomTreeAt(factor, window.innerWidth / 2, window.innerHeight / 2);
}

function zoomTreeAt(factor, cx, cy, defer = false) {
  if (!Number.isFinite(factor) || factor <= 0 || !Number.isFinite(cx) || !Number.isFinite(cy)) return;
  if (!Number.isFinite(state.scale) || state.scale <= 0) state.scale = state.fitScale || 1;
  const next = Math.min(MAX_TREE_SCALE, Math.max(MIN_TREE_SCALE, state.scale * factor));
  const ratio = next / state.scale;
  state.tx = cx - (cx - state.tx) * ratio;
  state.ty = cy - (cy - state.ty) * ratio;
  state.scale = next;
  if (defer) scheduleTreeTransform(); else applyTreeTransform();
}

function updateSemanticLabels() {
  if (!state.semLabels || !state.semLabels.length) return;
  const s = state.scale;
  for (let i = 0; i < state.semLabels.length; i++) {
    const item = state.semLabels[i];
    const sw = item.availW * s;
    const sh = item.availH * s;
    const nfs = item.nameFs * s;
    const dfs = item.dateFs * s;
    const pfs = item.placeFs * s;

    if (item.nameEl) {
      let op = 0;
      if (item.gen <= 2) {
        op = 1;
      } else if (sw >= 24 && sh >= 8.5 && nfs >= 5.6) {
        op = Math.min(1, (sw - 22) / 14, (sh - 8) / 6, (nfs - 5.2) / 3.0);
      }
      item.nameEl.style.opacity = op > 0.02 ? op.toFixed(2) : "0";
    }
    if (item.datesEl) {
      let dop = 0;
      if (item.gen <= 2 && sh >= 18) {
        dop = 0.85;
      } else if (sw >= 40 && sh >= 18 && dfs >= 5.0) {
        dop = Math.min(0.88, (sw - 38) / 18, (sh - 17) / 9, (dfs - 4.8) / 2.6);
      }
      item.datesEl.style.opacity = dop > 0.02 ? dop.toFixed(2) : "0";
    }
    if (item.placeEl) {
      let pop = 0;
      if (sw >= 54 && sh >= 27 && pfs >= 4.8) {
        pop = Math.min(0.78, (sw - 52) / 20, (sh - 26) / 11, (pfs - 4.6) / 2.4);
      }
      item.placeEl.style.opacity = pop > 0.02 ? pop.toFixed(2) : "0";
    }
  }
}

// v16: coalesce viewBox/transform writes to one per animation frame (60fps touch)
let treeFramePending = false;
function scheduleTreeTransform() {
  if (treeFramePending) return;
  treeFramePending = true;
  requestAnimationFrame(() => {
    treeFramePending = false;
    applyTreeTransform();
  });
}

// ===== v18: hybrid GPU-transform preview + settled Retina viewBox commit =====

function sanitizeTreeState() {
  if (!Number.isFinite(state.scale) || state.scale <= 0) state.scale = Number.isFinite(state.fitScale) && state.fitScale > 0 ? state.fitScale : 1;
  state.scale = Math.min(MAX_TREE_SCALE, Math.max(MIN_TREE_SCALE, state.scale));
  if (!Number.isFinite(state.tx)) state.tx = 0;
  if (!Number.isFinite(state.ty)) state.ty = 0;
}

function commitFanSoon() {
  if (fanCommitPending) return;
  fanCommitPending = true;
  requestAnimationFrame(() => {
    fanCommitPending = false;
    if (fanGestureActive || fanAnimActive || treeVel.raf) return;
    applyTreeTransform(true);
  });
}

function updateFanLod(fanSvg, ratio) {
  const tier = ratio < 1.6 ? 0 : ratio < 3.2 ? 1 : ratio < 6 ? 2 : 3;
  if (tier === fanLodTier && fanSvg.classList.contains("lod-" + tier)) return;
  fanLodTier = tier;
  fanSvg.classList.remove("lod-0", "lod-1", "lod-2", "lod-3");
  fanSvg.classList.add("lod-" + tier);
}

function commitFanView(fanSvg, vp) {
  const vw = (vp && vp.clientWidth) || window.innerWidth;
  const vh = (vp && vp.clientHeight) || window.innerHeight;
  const sc = state.scale;
  const x = -state.tx / sc, y = -state.ty / sc, w = vw / sc, h = vh / sc;
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return;
  fanSvg.style.transform = "";
  fanSvg.classList.remove("fan-preview");
  fanSvg.setAttribute("viewBox", x.toFixed(3) + " " + y.toFixed(3) + " " + w.toFixed(3) + " " + h.toFixed(3));
  fanSvg.setAttribute("preserveAspectRatio", "xMinYMin meet");
  fanCommitted.svg = fanSvg; fanCommitted.scale = sc; fanCommitted.tx = state.tx; fanCommitted.ty = state.ty;
  fanCommitted.vw = vw; fanCommitted.vh = vh;
}

function previewFanView(fanSvg, vp) {
  const vw = (vp && vp.clientWidth) || window.innerWidth;
  const vh = (vp && vp.clientHeight) || window.innerHeight;
  if (fanCommitted.svg !== fanSvg || fanCommitted.vw !== vw || fanCommitted.vh !== vh || !(fanCommitted.scale > 0)) {
    commitFanView(fanSvg, vp);
  }
  const k = state.scale / fanCommitted.scale;
  const dx = state.tx - k * fanCommitted.tx;
  const dy = state.ty - k * fanCommitted.ty;
  if (![k, dx, dy].every(Number.isFinite) || k <= 0) return;
  fanSvg.style.transformOrigin = "0 0";
  fanSvg.style.transform = "translate3d(" + dx.toFixed(2) + "px, " + dy.toFixed(2) + "px, 0) scale(" + k.toFixed(5) + ")";
  fanSvg.classList.add("fan-preview");
}

function applyTreeTransform(forceCommit = false) {
  sanitizeTreeState();
  if (state.treeLayout === "fan" && state.fanScene) {
    // Always coalesce to one paint per frame — sync full redraws on every input lag phones.
    if (forceCommit) paintFanNow();
    else requestFanRender();
  } else {
    const layer = document.getElementById("tree-canvas-layer");
    if (layer) {
      layer.classList.remove("fan-vector");
      layer.style.transform = `translate(${state.tx.toFixed(1)}px, ${state.ty.toFixed(1)}px) scale(${state.scale.toFixed(4)})`;
    }
    updateSemanticLabels();
  }
  const ro = document.getElementById("zoom-readout");
  if (ro && state.view === "tree") {
    ro.textContent = state.scale >= 9.95
      ? (state.scale >= 20 ? Math.round(state.scale) : state.scale.toFixed(1)) + "\u00d7"
      : Math.round(state.scale * 100) + "%";
  }
  if (state.view === "tree" && state.treeLayout !== "stories") {
    updateMobileZoomReset(state.scale > (state.fitScale || 0.25) * 1.15);
    updateTreeBackChip();
  }
}

// ===== v31: progressive (chunked) rendering for long lists =====
let _progObserver = null;
let _progState = null;
function progressiveTeardown() {
  if (_progObserver) { _progObserver.disconnect(); _progObserver = null; }
  _progState = null;
}
function progressiveMount(sentinel, chunkFn, hasMore) {
  progressiveTeardown();
  if (!sentinel || !hasMore()) return;
  _progState = { sentinel, chunkFn, hasMore };
  if (typeof IntersectionObserver === "function") {
    _progObserver = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) progressiveStep();
    }, { rootMargin: "900px 0px" });
    _progObserver.observe(sentinel);
  }
}
function progressiveStep() {
  const st = _progState;
  if (!st) return;
  if (!st.sentinel.isConnected) { progressiveTeardown(); return; }
  st.chunkFn();
  if (!st.hasMore()) {
    progressiveTeardown();
    st.sentinel.remove();
    return;
  }
  // If the sentinel is still near the viewport (tall screens), keep filling.
  const r = st.sentinel.getBoundingClientRect();
  if (r.top < window.innerHeight + 900) requestAnimationFrame(() => { if (_progState === st) progressiveStep(); });
}
function progressiveFlushAll() {
  const st = _progState;
  if (!st) return;
  let guard = 0;
  while (st.hasMore() && guard++ < 200) st.chunkFn();
  progressiveTeardown();
  st.sentinel.remove();
}

// ===== VIEW 2: ARTIFACTS =====
function isPdfSource(s) {
  return Boolean(s && typeof s.url === "string" && s.url.startsWith("/") && /\.pdf(\?|$)/i.test(s.url));
}

function getFilteredSources() {
  return state.data.sources.filter((s) => {
    if (!matchesBranch(s.branch)) return false;
    if (state.artifactFilter === "images") return Boolean(s.image);
    if (state.artifactFilter === "obituary") return s.type.toLowerCase().includes("obit");
    if (state.artifactFilter === "census") return s.type.toLowerCase().includes("census");
    if (state.artifactFilter === "burial") return s.type.toLowerCase().includes("burial") || s.type.toLowerCase().includes("parish") || s.type.toLowerCase().includes("vital");
    return true;
  });
}

const ARTIFACT_FIRST = 36;
const ARTIFACT_CHUNK = 36;
function artifactCardHtml(s) {
      const b = getBranch(s.branch);
      const media = s.image
        ? `<div class="artifact-thumb-wrap"><img src="${esc(s.thumb || s.image)}" alt="${esc(s.title)}" loading="lazy" decoding="async" /></div>`
        : isPdfSource(s)
        ? `<div class="artifact-thumb-wrap artifact-pdf-wrap"><div class="artifact-folio-preview"><div class="artifact-folio-type">PDF · ${esc(s.date)}</div><div class="artifact-folio-quote">${esc(s.title)}</div></div><span class="artifact-pdf-badge">PDF</span></div>`
        : `<div class="artifact-folio-preview"><div class="artifact-folio-type">${esc(s.type)} · ${esc(s.date)}</div><div class="artifact-folio-quote">“${esc(s.transcription || s.summary)}”</div></div>`;
      return `
        <article class="artifact-card" data-source="${s.id}">
          ${media}
          <div class="artifact-body">
            <div class="artifact-meta-row">
              <span class="fan-legend-dot" style="background:${b.color}"></span>
              <span>${esc(s.type)}</span>
              <span>·</span>
              <span>${esc(s.date)}</span>
            </div>
            <h3 class="artifact-title">${esc(s.title)}</h3>
            <p class="artifact-summary">${esc(s.summary)}</p>
          </div>
        </article>
      `;
}
function artifactRowHtml(s) {
  return `
            <tr data-source="${s.id}">
              <td><div class="t-title">${esc(s.title)}</div><div style="font-size:0.75rem;color:var(--ink-3);margin-top:2px;">${esc(String(s.summary || s.transcription || "").slice(0, 120))}…</div></td>
              <td>${esc(s.type)}</td>
              <td style="white-space:nowrap;">${esc(s.date)}</td>
              <td>${esc(s.repository)}</td>
              <td>${statusBadgeHtml(s.status)}</td>
            </tr>
`;
}

function renderArtifactsView() {
  const stage = document.getElementById("stage");
  const list = getFilteredSources();
  const imgCount = list.filter((s) => s.image).length;

  let bodyHtml = "";
  if (state.artifactMode === "gallery") {
    bodyHtml = `<div class="artifacts-masonry">${list.slice(0, ARTIFACT_FIRST).map(artifactCardHtml).join("")}</div>${list.length > ARTIFACT_FIRST ? '<div class="prog-sentinel" id="artifact-sentinel" aria-hidden="true"></div>' : ""}`;
  } else {
    bodyHtml = `
      <table class="artifact-table">
        <thead><tr><th>Record</th><th>Type</th><th>Date</th><th>Repository</th><th>Grade</th></tr></thead>
        <tbody>
          ${list.slice(0, ARTIFACT_FIRST).map(artifactRowHtml).join("")}
        </tbody>
      </table>${list.length > ARTIFACT_FIRST ? '<div class="prog-sentinel" id="artifact-sentinel" aria-hidden="true"></div>' : ""}`
  }

  stage.innerHTML = `
    <div class="editorial-wrap">
      <header class="view-header">
        <div>
          <div class="view-eyebrow">Primary Records &amp; Archival Scans</div>
          <h1 class="view-title">Artifacts</h1>
          <p class="view-sub">${list.length} verified records (${imgCount} photographs &amp; archival scans) — obituaries, federal censuses, cemeteries, county histories, and Bavarian village registers.</p>
        </div>
        <div class="filter-row">
          <div class="pill-segmented">
            <button class="seg-btn ${state.artifactMode === "gallery" ? "active" : ""}" data-amode="gallery">Gallery</button>
            <button class="seg-btn ${state.artifactMode === "index" ? "active" : ""}" data-amode="index">Index</button>
          </div>
        </div>
      </header>
      <div class="filter-row" style="margin-bottom:22px;">
        ${[
          ["all", "All records"],
          ["images", "With images"],
          ["obituary", "Obituaries"],
          ["census", "Censuses"],
          ["burial", "Burials & Parish"]
        ].map(([k, lbl]) => `<button class="chip ${state.artifactFilter === k ? "active" : ""}" data-afilter="${k}">${lbl}</button>`).join("")}
      </div>
      ${bodyHtml}
    </div>
  `;

  stage.querySelectorAll("[data-amode]").forEach((b) => b.addEventListener("click", () => {
    state.artifactMode = b.dataset.amode;
    renderArtifactsView();
  }));
  stage.querySelectorAll("[data-afilter]").forEach((b) => b.addEventListener("click", () => {
    state.artifactFilter = b.dataset.afilter;
    renderArtifactsView();
  }));
  const bindArtifactCards = (root) => root.querySelectorAll("[data-source]").forEach((el) => {
    if (el._artBound) return; el._artBound = true;
    el.addEventListener("click", () => openLightbox(el.dataset.source, list.map((x) => x.id)));
  });
  bindArtifactCards(stage);
  const sentinel = document.getElementById("artifact-sentinel");
  if (sentinel) {
    let shown = ARTIFACT_FIRST;
    const gallery = state.artifactMode === "gallery";
    const target = gallery ? stage.querySelector(".artifacts-masonry") : stage.querySelector(".artifact-table tbody");
    progressiveMount(sentinel, () => {
      const next = list.slice(shown, shown + ARTIFACT_CHUNK);
      shown += next.length;
      if (!target) return;
      const tmp = document.createElement(gallery ? "div" : "tbody");
      tmp.innerHTML = next.map(gallery ? artifactCardHtml : artifactRowHtml).join("");
      const frag = document.createDocumentFragment();
      while (tmp.firstChild) frag.appendChild(tmp.firstChild);
      target.appendChild(frag);
      bindArtifactCards(target);
    }, () => shown < list.length);
  } else {
    progressiveTeardown();
  }
}

// ===== VIEW 3: TIMELINE =====
function renderTimelineView() {
  const stage = document.getElementById("stage");
  const list = state.data.events
    .filter((ev) => matchesBranch(ev.branch) && (state.timelineMode === "all" || ev.isStory))
    .sort((a, b) => a.year - b.year);

  stage.innerHTML = `
    <div class="editorial-wrap">
      <header class="view-header">
        <div>
          <div class="view-eyebrow">Chronology · 1742 – 2022</div>
          <h1 class="view-title">Timeline</h1>
          <p class="view-sub">Key turning points across ten generations — from colonial Virginia and Bavaria to Shelby County, Texas and Jasper, Indiana.</p>
        </div>
        <div class="pill-segmented">
          <button class="seg-btn ${state.timelineMode === "stories" ? "active" : ""}" data-tmode="stories">Stories</button>
          <button class="seg-btn ${state.timelineMode === "all" ? "active" : ""}" data-tmode="all">All events (${state.data.events.filter((e) => matchesBranch(e.branch)).length})</button>
        </div>
      </header>
      <div class="timeline-list">
        ${list.map((ev) => {
          const b = getBranch(ev.branch);
          const src = ev.sourceId ? byId.sources.get(ev.sourceId) : null;
          const pl = ev.placeId ? byId.places.get(ev.placeId) : null;
          const hasThumb = Boolean(src && src.image);
          return `
            <article class="timeline-row">
              <div class="tl-year-col">
                <div class="tl-year">${ev.year}</div>
                <div class="tl-date-sub">${esc(ev.dateLabel)}</div>
              </div>
              <div class="tl-card ${hasThumb ? "" : "no-thumb"}">
                <div>
                  <div class="tl-title-row">
                    <span class="fan-legend-dot" style="background:${b.color}"></span>
                    <h2 class="tl-title">${esc(ev.title)}</h2>
                  </div>
                  <p class="tl-summary">${esc(ev.summary)}</p>
                  ${videoBlockHtml(ev.video)}
                  <div class="chip-row">
                    ${pl ? `<button class="place-chip" data-open-place="${pl.id}">📍 ${esc(pl.shortName)}</button>` : ""}
                    ${(ev.people || []).map((pid) => {
                      const p = byId.people.get(pid);
                      if (!p) return "";
                      return `<button class="person-chip" data-open-person="${p.id}">${esc(p.name)}</button>`;
                    }).join("")}
                  </div>
                </div>
                ${hasThumb ? `<img class="tl-thumb" src="${esc(src.image)}" alt="${esc(src.title)}" data-open-source="${src.id}" />` : ""}
              </div>
            </article>
          `;
        }).join("")}
      </div>
    </div>
  `;

  bindVideoBlocks(stage);
  stage.querySelectorAll("[data-tmode]").forEach((b) => b.addEventListener("click", () => {
    state.timelineMode = b.dataset.tmode;
    renderTimelineView();
  }));
  stage.querySelectorAll("[data-open-person]").forEach((b) => b.addEventListener("click", () => openPerson(b.dataset.openPerson)));
  stage.querySelectorAll("[data-open-source]").forEach((img) => img.addEventListener("click", () => openLightbox(img.dataset.openSource)));
  stage.querySelectorAll("[data-open-place]").forEach((b) => b.addEventListener("click", () => {
    state.selectedPlaceId = b.dataset.openPlace;
    setView("places");
  }));
}

// ===== VIEW 4: PLACES (60FPS INTERACTIVE 3D ARCHIVAL GLOBE + SLIDE-UP BOTTOM SHEET) =====
function pmVisiblePlaces() {
  return state.data.places.filter((pl) => placePeople(pl.id).length > 0);
}

function pmPlaceColor(pl) {
  const ppl = placePeople(pl.id);
  const counts = {};
  ppl.forEach((p) => { counts[p.branch] = (counts[p.branch] || 0) + 1; });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return top ? getBranch(top[0]).color : "#b89458";
}

function pmClusterLabel(items) {
  if (!items || !items.length) return "";
  if (items.length === 1) return items[0].pl.shortName || items[0].pl.name;
  const regs = items.map((it) => (it.pl.region || it.pl.name || "").split(",")[0].trim());
  const counts = {};
  regs.forEach((r) => { if (r) counts[r] = (counts[r] || 0) + 1; });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : (items[0].pl.shortName || items[0].pl.name);
}

function placePeople(placeId) {
  return state.data.people.filter((p) => {
    if (!(p.places || []).includes(placeId)) return false;
    if (!personMatchesBranch(p)) return false;
    if (state.placesYearFilter === "pre1800") return p.birthYear && p.birthYear < 1800;
    if (state.placesYearFilter === "1800s") return p.birthYear && p.birthYear >= 1800 && p.birthYear < 1900;
    if (state.placesYearFilter === "1900s") return !p.birthYear || p.birthYear >= 1900;
    return true;
  });
}

function measurePlacesCameraPadding() {
  const host = document.getElementById("places-map");
  if (!host) return { top: 72, bottom: 150, left: 14, right: 14 };
  const hostRect = host.getBoundingClientRect();
  const topbar = document.querySelector(".topbar");
  let top = 10;
  if (topbar) {
    const r = topbar.getBoundingClientRect();
    top = Math.max(10, Math.round(r.bottom - hostRect.top) + 10);
  }
  let bottom = 24;
  const placeDrawer = document.querySelector("#place-drawer.open, .place-drawer.open");
  const journeyDock = document.getElementById("journey-dock");
  // Prefer the taller covering UI (place sheet wins over journey dock).
  if (placeDrawer && placeDrawer.getAttribute("aria-hidden") !== "true") {
    const r = placeDrawer.getBoundingClientRect();
    bottom = Math.max(bottom, Math.round(hostRect.bottom - r.top) + 18);
  } else if (journeyDock && !journeyDock.hasAttribute("hidden")) {
    const r = journeyDock.getBoundingClientRect();
    bottom = Math.max(bottom, Math.round(hostRect.bottom - r.top) + 16);
  }
  // Keep a usable map band even with large text / tall sheets.
  const maxBottom = Math.max(80, Math.floor(hostRect.height * 0.58));
  bottom = Math.min(bottom, maxBottom);
  return { top, bottom, left: 14, right: 14 };
}

function refreshPlacesCamera(recenter = true) {
  state.globe?.refreshPadding?.(recenter);
}

function renderPlacesView() {
  const stage = document.getElementById("stage");
  const pathways = listPathways();
  if (!pathways.some((p) => p.id === state.activePathwayId)) {
    state.activePathwayId = pathways[0]?.id || "haas";
  }
  state.activeStopIndex = 0;
  state.pathwayPlaying = false;

  stage.innerHTML = `
    <div class="places-stage">
      <div id="places-map" class="globe-host"></div>
      <div class="journey-dock" id="journey-dock" aria-label="Migration journey">
        <div class="journey-picker-row">
          <label class="journey-picker-label" for="journey-pathway">Pathway</label>
          <div class="journey-picker-shell">
            <select id="journey-pathway" class="journey-pathway-select" aria-label="Choose a migration pathway">
              ${pathways.map((p) => `<option value="${esc(p.id)}" ${p.id === state.activePathwayId ? "selected" : ""}>${esc(p.label)} · ${esc(p.era)}</option>`).join("")}
            </select>
            <span class="journey-picker-chev" aria-hidden="true">▾</span>
          </div>
        </div>
        <div class="journey-readout">
          <div class="journey-year" id="journey-year">—</div>
          <div class="journey-place" id="journey-place">Choose a pathway</div>
        </div>
        <div class="journey-scrub-row">
          <div class="journey-track" id="journey-track" role="slider" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0" tabindex="0"></div>
          <div class="journey-controls">
            <button type="button" class="journey-btn journey-play" id="journey-play" aria-label="Play journey">▶</button>
            <button type="button" class="journey-btn journey-replay" id="journey-replay" aria-label="Replay from start">↻</button>
          </div>
        </div>
      </div>
      <aside id="place-drawer" class="place-drawer" aria-hidden="true"></aside>
    </div>
  `;

  if (state.globe) { state.globe.destroy(); state.globe = null; }
  const host = document.getElementById("places-map");
  state.globe = createArchivalGlobe(host, {
    getVisiblePlaces: pmVisiblePlaces,
    getPlacePeople: placePeople,
    getPlaceColor: pmPlaceColor,
    getClusterLabel: pmClusterLabel,
    getBranch: () => state.branch,
    getBranchColor: (bid) => getBranch(bid).color,
    getSelectedPlaceId: () => state.selectedPlaceId,
    getCameraPadding: measurePlacesCameraPadding,
    initialPathwaysEnabled: true,
    initialPathwayId: state.activePathwayId,
    initialStopIndex: 0,
    onSelectPathway: (pid) => {
      state.activePathwayId = pid;
      state.selectedPlaceId = null;
      state.selectedCluster = null;
      renderPlaceDrawer();
      state.globe?.selectPathway(pid, { play: false });
      syncJourneyDockSelect();
    },
    onSelectWaypoint: (pw, wp, idx) => {
      state.activePathwayId = pw.id;
      state.activeStopIndex = typeof idx === "number" ? idx : 0;
      applyJourneyUi({
        pathway: pw,
        stop: wp,
        stopIndex: state.activeStopIndex,
        stopCount: pw.waypoints.length,
        playing: false,
        mode: "dwell",
      });
    },
    onJourneyUpdate: (payload) => {
      state.activePathwayId = payload.pathway?.id || state.activePathwayId;
      state.activeStopIndex = payload.stopIndex ?? 0;
      state.pathwayPlaying = !!payload.playing;
      applyJourneyUi(payload);
    },
    onZoomChange: (z) => {
      const ro = document.getElementById("zoom-readout");
      if (ro && state.view === "places") ro.textContent = z >= 9.95 ? z.toFixed(1) + "×" : Math.round(z * 100) + "%";
      if (state.view === "places") updateMobileZoomReset(Math.abs(z - 1.8) > 0.25);
    },
    onSelectCluster: (cluster) => {
      state.globe?.pauseJourney?.();
      state.pathwayPlaying = false;
      state.selectedCluster = cluster;
      state.selectedPlaceId = cluster.items[0]?.pl?.id || null;
      renderPlaceDrawer();
      updateJourneyDockVisibility();
      // Sheet paints first; then camera pads above it so the pin stays visible.
      requestAnimationFrame(() => refreshPlacesCamera(true));
    },
    onClearSelection: () => {
      state.selectedPlaceId = null;
      state.selectedCluster = null;
      renderPlaceDrawer();
      updateJourneyDockVisibility();
      requestAnimationFrame(() => refreshPlacesCamera(true));
    },
  });

  bindJourneyDock();
  // Wait for layout (header + dock) before first camera frame.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      state.globe?.selectPathway(state.activePathwayId, { play: false });
    });
  });

  if (state.selectedPlaceId && byId.places.has(state.selectedPlaceId)) {
    renderPlaceDrawer();
    updateJourneyDockVisibility();
  }
}

function syncJourneyDockSelect() {
  const sel = document.getElementById("journey-pathway");
  if (sel && state.activePathwayId) sel.value = state.activePathwayId;
}

function updateJourneyDockVisibility() {
  const dock = document.getElementById("journey-dock");
  if (!dock) return;
  const placeOpen = !!(state.selectedPlaceId || state.selectedCluster);
  dock.hidden = placeOpen;
  dock.setAttribute("aria-hidden", placeOpen ? "true" : "false");
}

function applyJourneyUi(payload) {
  const yearEl = document.getElementById("journey-year");
  const placeEl = document.getElementById("journey-place");
  const playBtn = document.getElementById("journey-play");
  const track = document.getElementById("journey-track");
  if (!yearEl || !placeEl) return;

  let travelingTo = payload.travelingTo || null;
  if (payload.mode === "travel" && !travelingTo && payload.pathway?.waypoints) {
    travelingTo = payload.pathway.waypoints[(payload.stopIndex || 0) + 1] || null;
  }
  const traveling = payload.mode === "travel" && travelingTo;
  // While traveling, show the NEXT stop's name + year. While dwelling, show the current stop.
  const shown = traveling ? travelingTo : (payload.stop || null);
  const year = shown?.year || "—";
  const place = shown?.name || "";
  yearEl.textContent = year;
  placeEl.textContent = traveling ? ("En route to " + place) : place;
  placeEl.classList.toggle("is-traveling", !!traveling);

  state.journeyUi = {
    year,
    place,
    title: payload.pathway?.title || "",
    stopIndex: payload.stopIndex || 0,
    stopCount: payload.stopCount || 0,
    playing: !!payload.playing,
    mode: payload.mode || "dwell",
  };

  if (playBtn) {
    playBtn.textContent = payload.playing ? "❚❚" : "▶";
    playBtn.setAttribute("aria-label", payload.playing ? "Pause journey" : "Play journey");
    playBtn.classList.toggle("is-playing", !!payload.playing);
  }

  if (track) {
    const n = Math.max(1, payload.stopCount || 1);
    const idx = Math.max(0, Math.min(n - 1, payload.stopIndex || 0));
    track.setAttribute("aria-valuemax", String(n - 1));
    track.setAttribute("aria-valuenow", String(idx));
    const dots = [];
    for (let i = 0; i < n; i++) {
      dots.push('<button type="button" class="journey-dot' + (i === idx ? " is-active" : "") + (i < idx ? " is-passed" : "") + '" data-jstop="' + i + '" aria-label="Stop ' + (i + 1) + '"></button>');
      if (i < n - 1) dots.push('<span class="journey-seg' + (i < idx ? " is-passed" : "") + '"></span>');
    }
    track.innerHTML = dots.join("");
    track.querySelectorAll("[data-jstop]").forEach((btn) => {
      btn.addEventListener("click", () => {
        clearPathwayPlayTimer();
        const i = Number(btn.dataset.jstop);
        state.globe?.focusStop(state.activePathwayId, i);
      });
    });
  }
  syncJourneyDockSelect();
  updateJourneyDockVisibility();
}

function clearPathwayPlayTimer() {
  if (state.pathwayPlayTimer) {
    clearTimeout(state.pathwayPlayTimer);
    state.pathwayPlayTimer = null;
  }
}

function bindJourneyDock() {
  const sel = document.getElementById("journey-pathway");
  sel?.addEventListener("change", () => {
    const id = sel.value;
    state.activePathwayId = id;
    state.selectedPlaceId = null;
    state.selectedCluster = null;
    clearPathwayPlayTimer();
    renderPlaceDrawer();
    updateJourneyDockVisibility();
    requestAnimationFrame(() => {
      state.globe?.selectPathway(id, { play: false });
      // Auto-start once the earliest stop is framed in the visible map band.
      clearPathwayPlayTimer();
      state.pathwayPlayTimer = setTimeout(() => {
        state.pathwayPlayTimer = null;
        state.globe?.playJourney?.();
      }, 480);
    });
  });
  document.getElementById("journey-play")?.addEventListener("click", () => {
    clearPathwayPlayTimer();
    if (state.globe?.isJourneyPlaying?.()) state.globe.pauseJourney();
    else state.globe?.playJourney?.();
  });
  document.getElementById("journey-replay")?.addEventListener("click", () => {
    clearPathwayPlayTimer();
    state.globe?.replayJourney?.();
  });
}

function pmZoomBy(factor) {
  state.globe?.zoomBy(factor);
}

function fitPlacesMap() {
  clearPathwayPlayTimer();
  const pw = getPathwayById(state.activePathwayId);
  if (pw?.waypoints?.[0]) {
    state.globe?.focusStop(state.activePathwayId, 0);
  }
}

function renderPlaceDrawer() {
  const el = document.getElementById("place-drawer");
  if (!el) return;
  const cluster = state.selectedCluster;
  const singlePl = state.selectedPlaceId ? byId.places.get(state.selectedPlaceId) : null;
  if (!cluster && !singlePl) {
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = "";
    updateJourneyDockVisibility();
    return;
  }

  const placeList = cluster ? cluster.items.map((it) => it.pl) : [singlePl];
  const primary = placeList[0];
  const placeIds = new Set(placeList.map((pl) => pl.id));

  const pplMap = new Map();
  placeList.forEach((pl) => placePeople(pl.id).forEach((p) => pplMap.set(p.id, p)));
  const ppl = Array.from(pplMap.values()).sort((a, b) => (a.generation ?? 99) - (b.generation ?? 99));

  const srcs = state.data.sources.filter((s) => placeIds.has(s.placeId) && matchesBranch(s.branch));
  const photoSrcs = srcs.filter((s) => s.image);

  const isMulti = placeList.length > 1;
  const title = isMulti ? (cluster.label + " Region") : primary.name;
  const relWord = ppl.length === 1 ? "relative" : "relatives";
  const subtitle = isMulti
    ? (placeList.length + " locations · " + ppl.length + " " + relWord)
    : ((primary.region || "") + " · " + ppl.length + " " + relWord);
  const desc = isMulti
    ? ("Includes " + placeList.slice(0, 4).map((pl) => pl.shortName || pl.name).join(", ") + (placeList.length > 4 ? "…" : ""))
    : (primary.description || "");

  el.innerHTML = `
    <div class="sheet-handle-bar" id="place-sheet-handle"><span class="sheet-handle"></span></div>
    <button class="place-drawer-close" id="place-drawer-close" aria-label="Close">×</button>
    <div class="place-sheet-head">
      <div class="drawer-eyebrow">${esc(subtitle)}</div>
      <h3 class="place-drawer-title">${esc(title)}</h3>
      ${desc ? `<p class="place-drawer-desc">${esc(desc)}</p>` : ""}
    </div>
    <div class="place-sheet-scroll">
      <div class="rel-group-title">Who was here (${ppl.length})</div>
      <div class="place-people-list">
        ${ppl.slice(0, 12).map((p) => `
          <button class="rel-card place-person-card" data-jump-person="${p.id}">
            ${personAvatarHtml(p, "avatar-xs")}
            <div class="place-person-meta">
              <div class="rc-name">${esc(p.name)}</div>
              <div class="rc-sub">${esc(lifespan(p) || p.relationship)}</div>
            </div>
            <span class="fan-legend-dot" style="background:${getBranch(p.branch).color}"></span>
          </button>
        `).join("")}
        ${ppl.length > 12 ? `<div class="place-more-count">+${ppl.length - 12} more</div>` : ""}
      </div>
      ${photoSrcs.length ? `
        <div class="rel-group-title">Archival Plates (${photoSrcs.length})</div>
        <div class="place-photo-strip">
          ${photoSrcs.slice(0, 6).map((s) => `
            <button class="place-photo-thumb" data-open-source="${s.id}" title="${esc(s.title)}">
              <img src="${esc(s.image)}" alt="${esc(s.title)}" loading="lazy" />
              <span>${esc(s.title)}</span>
            </button>
          `).join("")}
        </div>
      ` : ""}
    </div>
  `;

  el.classList.add("open");
  el.setAttribute("aria-hidden", "false");
  updateJourneyDockVisibility();
  const pscroll = el.querySelector(".place-sheet-scroll");
  if (pscroll) pscroll.scrollTop = 0;

  const closeSheet = () => {
    state.selectedPlaceId = null;
    state.selectedCluster = null;
    renderPlaceDrawer();
    requestAnimationFrame(() => refreshPlacesCamera(true));
  };
  document.getElementById("place-drawer-close").addEventListener("click", closeSheet);
  document.getElementById("place-sheet-handle").addEventListener("click", closeSheet);
  el.querySelectorAll("[data-jump-person]").forEach((b) => b.addEventListener("click", () => openPerson(b.dataset.jumpPerson, "story")));
  el.querySelectorAll("[data-open-source]").forEach((b) => b.addEventListener("click", () => openLightbox(b.dataset.openSource)));
}

// ===== VIEW 5: SUMMARY (BOOK ESSAY) =====
function renderSummaryView() {
  const stage = document.getElementById("stage");
  const chapters = state.data.chapters.filter((ch) => state.branch === "all" || ch.branch === "all" || ch.branch === state.branch);

  stage.innerHTML = `
    <div class="book-layout">
      <aside class="book-rail">
        <div class="book-rail-title">Chapters</div>
        ${chapters.map((ch) => `<a href="#${ch.id}">${ch.number}. ${esc(ch.title)}</a>`).join("")}
        <button class="pill book-print-btn" id="print-book-btn">Download / Print Book</button>
      </aside>
      <article class="book-body">
        <header class="book-cover-head">
          <div class="view-eyebrow">Family History · Volume I (Phase 1)</div>
          <h1>The Wagner Family Archive</h1>
          <p>${esc(state.data.meta.subtitle)}</p>
        </header>
        ${chapters.map((ch) => {
          const fig = ch.imageId ? byId.sources.get(ch.imageId) : null;
          return `
            <section class="book-chapter" id="${ch.id}">
              <div class="chapter-num">Chapter ${ch.number}</div>
              <h2 class="chapter-title">${esc(ch.title)}</h2>
              <div class="chapter-sub">${esc(ch.subtitle)}</div>
              ${ch.paragraphs.map((para, idx) => {
                let block = `<p>${esc(para)}</p>`;
                if (idx === 0 && fig && fig.image) {
                  block += `
                    <figure class="book-figure">
                      <img src="${esc(fig.image)}" alt="${esc(fig.title)}" loading="lazy" decoding="async" data-open-source="${fig.id}" />
                      <figcaption>${esc(fig.title)} — ${esc(fig.repository)}</figcaption>
                    </figure>
                  `;
                }
                return block;
              }).join("")}
              ${ch.footnotes?.length ? `<ol class="book-footnotes">${ch.footnotes.map((fn) => `<li>${esc(fn)}</li>`).join("")}</ol>` : ""}
            </section>
          `;
        }).join("")}
      </article>
    </div>
  `;

  document.getElementById("print-book-btn").addEventListener("click", () => window.print());
  stage.querySelectorAll("[data-open-source]").forEach((img) => img.addEventListener("click", () => openLightbox(img.dataset.openSource)));
}

// ===== PERSON SLIDE-OVER DRAWER =====
function openPerson(personId, tab = "story") {
  if (!archiveDetailsReady) {
    whenArchiveDetails(() => openPerson(personId, tab));
    return;
  }
  const p = byId.people.get(personId);
  if (!p) return;
  state.selectedPersonId = personId;
  state.personTab = tab;
  state.lineagePath = getLineagePath(personId);
  state.lineageSet = new Set(state.lineagePath);
  cancelTreeAnim();
  stopTreeInertia();
  state.dragging = false;
  const drawer = document.getElementById("person-drawer");
  drawer.setAttribute("aria-hidden", "false");
  renderPersonDrawer();
  const sheet = drawer.querySelector(".drawer-sheet");
  if (sheet) sheet.scrollTop = 0;
  if (state.view === "tree") {
    applyLineageHighlight();
  }
}

function closePerson(keepLineage = false) {
  state.selectedPersonId = null;
  document.getElementById("person-drawer").setAttribute("aria-hidden", "true");
  if (!keepLineage) {
    clearLineageHighlight();
  }
}

function videoBlockHtml(v) {
  if (!v || !v.embedUrl) return "";
  return '<section class="video-block">'
    + '<div class="video-eyebrow">Historical Context Film</div>'
    + '<button class="video-poster" data-embed="' + esc(v.embedUrl) + '" aria-label="Play ' + esc(v.title) + '">'
    + (v.thumb ? '<img src="' + esc(v.thumb) + '" alt="' + esc(v.title) + '" loading="lazy" />' : '')
    + '<span class="video-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5.5v13l11-6.5z" fill="#fffdf8"/></svg></span>'
    + '</button>'
    + '<div class="video-title">' + esc(v.title) + '</div>'
    + '<p class="video-caption">' + esc(v.caption || "") + '</p>'
    + (v.watchUrl ? '<a class="text-link video-fallback" href="' + esc(v.watchUrl) + '" target="_blank" rel="noopener">Watch on Internet Archive ↗</a>' : '')
    + '</section>';
}

function bindVideoBlocks(root) {
  (root || document).querySelectorAll(".video-poster").forEach((btn) => {
    btn.addEventListener("click", () => {
      const frame = document.createElement("div");
      frame.className = "video-frame";
      frame.innerHTML = '<iframe src="' + btn.dataset.embed + '" allow="fullscreen; autoplay" allowfullscreen frameborder="0" loading="lazy" title="Historical context film"></iframe>';
      btn.replaceWith(frame);
    });
  });
}

function findFaceSourceForPerson(p) {
  const face = personFaceImage(p);
  if (!face) return null;
  const own = state.data.sources.find((s) => s.image === face || sameArchiveImage(s.image, face));
  if (own) return own;
  return { id: "", image: face, title: p.fullName || p.name };
}

function openImageLightbox(imageUrl, title = "") {
  if (!imageUrl) return;
  const existing = state.data.sources.find((s) => s.image === imageUrl || sameArchiveImage(s.image, imageUrl));
  if (existing) {
    openLightbox(existing.id);
    return;
  }
  const tempId = "tmp-img:" + imageUrl;
  if (!byId.sources.has(tempId)) {
    byId.sources.set(tempId, {
      id: tempId,
      image: imageUrl,
      title: title || "Photo",
      type: "Photo",
      date: "",
      repository: "",
      summary: "",
      people: [],
      status: "verified",
    });
  }
  openLightbox(tempId, [tempId]);
}

function renderPersonDrawer() {
  const p = byId.people.get(state.selectedPersonId);
  if (!p) return;
  const firstPlace = (p.places || []).map((id) => byId.places.get(id)).find(Boolean);
  const faceImg = personFaceImage(p);
  const faceSrc = findFaceSourceForPerson(p);
  const cropClass = avatarCropClass(p.id, faceImg).trim();
  let headerPortraitHtml;
  if (faceImg) {
    const openAttr = faceSrc?.id
      ? ' data-open-source="' + esc(faceSrc.id) + '"'
      : ' data-open-image="' + esc(faceImg) + '" data-open-title="' + esc(p.name) + '"';
    headerPortraitHtml = '<button type="button" class="person-portrait-frame' + (cropClass ? " " + cropClass : "") + '"' + openAttr + ' aria-label="Open portrait of ' + esc(p.name) + '">'
      + '<img src="' + esc(faceImg) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" />'
      + "</button>";
  } else {
    headerPortraitHtml = personAvatarHtml(p, "avatar-lg");
  }
  const nickRaw = p.nickname ? String(p.nickname).trim() : "";
  const nameAlreadyHasNick = !!(nickRaw && new RegExp("[\"“']" + nickRaw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[\"”']", "i").test(String(p.name || "")));
  const nickDisplay = nickRaw && !nameAlreadyHasNick ? nickRaw : "";
  const parents = (p.parents || []).filter(Boolean).map((id) => byId.people.get(id)).filter(Boolean);
  const spouses = (p.spouses || []).map((id) => byId.people.get(id)).filter(Boolean);
  const partners = (p.partners || []).map((id) => byId.people.get(id)).filter(Boolean);
  const children = (p.children || []).map((id) => byId.people.get(id)).filter(Boolean);
  const nearRels = []
    .concat(parents.map((r) => ({ r, role: "Parent" })))
    .concat(partners.map((r) => ({ r, role: partners.every((x) => x.sex === "M") ? "Fiancé" : partners.every((x) => x.sex === "F") ? "Fiancée" : "Partner" })))
    .concat(spouses.map((r) => ({ r, role: "Spouse" })))
    .concat(children.slice(0, 5).map((r) => ({ r, role: "Child" })));

  const isSubView = state.personTab === "family" || state.personTab === "sources" || state.personTab === "notes";
  const backToProfileHtml = isSubView
    ? '<button type="button" class="drawer-back-profile" data-ptab="story" aria-label="Back to profile"><span aria-hidden="true">←</span> Profile</button>'
    : "";

  let tabContent = "";
  if (state.personTab === "story") {
    const srcCount = (p.sources || []).length;
    const photosHtml = personExtraPhotosHtml(p, faceImg || "");
    const aboutStories = storiesAboutPerson(p, 3);
    const storiesHtml = aboutStories.length
      ? '<section class="dossier-stories-wrap"><div class="dossier-section-eyebrow">Stories</div>'
        + aboutStories.map((st) => {
          const y = storyYearOf(st);
          return '<button type="button" class="dossier-story-row" data-open-story="' + esc(st.id) + '">'
            + '<span class="dossier-story-row-year">' + esc(y != null ? String(y) : "—") + "</span>"
            + '<span class="dossier-story-row-title">' + esc(st.title) + "</span>"
            + '<span class="dossier-story-row-go" aria-hidden="true">→</span></button>';
        }).join("")
        + "</section>"
      : "";
    const popDualHtml = p.id === "p-steve-wagner"
      ? '<section class="pop-dual-card"><p class="pop-dual-copy">Steve “Pop” Wagner bridges January &amp; Salladay and Wagner &amp; Boyer — both on the 360° wheel.</p><button type="button" class="text-link pop-focus-btn" data-focus-poplines="1">Focus Both Lines</button></section>'
      : "";
    tabContent = `
      ${personFactsHtml(p)}
      ${popDualHtml}
      ${personBioHtml(p)}
      ${photosHtml}
      ${storiesHtml}
      <div class="dossier-more-row">
        ${srcCount ? `<button class="text-link" data-ptab="sources">${srcCount} source${srcCount === 1 ? "" : "s"}</button>` : ""}
        ${(p.notes || "").trim() ? '<button class="text-link" data-ptab="notes">Notes</button>' : ""}
        ${!p.living ? statusBadgeHtml(p.status) : ""}
      </div>
      ${videoBlockHtml(p.video)}
    `;
  } else if (state.personTab === "family") {
    const siblings = state.data.people.filter((other) => other.id !== p.id && p.parents?.some((par) => par && other.parents?.includes(par)));
    const partnerTitle = partners.length && partners.every((r) => r.sex === "M") ? "Fiancé" : partners.length && partners.every((r) => r.sex === "F") ? "Fiancée" : "Partner";
    const section = (title, list) => !list.length ? "" : `
      <div class="rel-group-title">${title}</div>
      ${list.map((r) => `
        <button class="rel-card place-person-card" data-jump-person="${r.id}">
          ${personAvatarHtml(r, "avatar-xs")}
          <div class="place-person-meta"><div class="rc-name">${esc(r.name)}</div><div class="rc-sub">${esc(r.relationship)}${lifespan(r) ? " · " + esc(lifespan(r)) : ""}</div></div>
          <span class="fan-legend-dot" style="background:${getBranch(r.branch).color}"></span>
        </button>
      `).join("")}
    `;
    tabContent = backToProfileHtml + section(partnerTitle, partners) + section("Parents", parents) + section("Spouses", spouses) + section("Children", children) + section("Siblings", siblings);
    if (!tabContent.replace(backToProfileHtml, "")) tabContent = backToProfileHtml + `<p style="color:var(--ink-3);">No additional family links recorded yet.</p>`;
  } else if (state.personTab === "sources") {
    const srcs = (p.sources || []).map((id) => byId.sources.get(id)).filter(Boolean);
    tabContent = backToProfileHtml + (srcs.length ? srcs.map((s) => `
      <div class="source-mini">
        <div class="source-mini-title">${esc(s.title)}</div>
        <div class="source-mini-meta">${esc(s.type)} · ${esc(s.date)} · ${esc(s.repository)}</div>
        <p class="source-mini-quote">${esc(s.summary)}</p>
        <div class="source-mini-links">
          <button class="text-link" data-open-source="${s.id}">Open in archival viewer</button>
          ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener" class="text-link">Original archive ↗</a>` : ""}
        </div>
      </div>
    `).join("") : `<p style="color:var(--ink-3);">Living family member or linked via family group records.</p>`);
  } else if (state.personTab === "notes") {
    const noteParas = (p.notes || "").split(/\n\n+/).map((s) => s.trim()).filter(Boolean);
    tabContent = backToProfileHtml + (noteParas.length
      ? `<div class="dossier-notes">${noteParas.map((para) => `<p>${esc(para)}</p>`).join("")}</div>`
      : `<p style="color:var(--ink-3);margin-top:0;">No additional research notes recorded.</p>`);
  }

  // Family strip only on the main profile story view — not on Sources / Notes / All relatives.
  const relStrip = (!isSubView && nearRels.length) ? '<section class="person-rel-block" aria-label="Close relatives"><div class="dossier-section-eyebrow">Family</div><div class="person-rel-strip">'
    + nearRels.map(({ r, role }) => '<button type="button" class="person-rel-chip" data-jump-person="' + r.id + '">'
      + personAvatarHtml(r, "avatar-xs")
      + '<span class="prc-text"><span class="prc-role">' + esc(role) + '</span><span class="prc-name">' + esc(shortNameOf(r)) + '</span></span></button>').join("")
    + (children.length > 5 ? '<button type="button" class="person-rel-chip is-more" data-ptab="family">+' + (children.length - 5) + ' more</button>' : "")
    + '</div></section>' : "";

  const moreMenu = '<details class="person-more"><summary>More</summary><div class="person-more-menu">'
    + (firstPlace ? '<button type="button" id="show-on-globe-btn">Show on Globe</button>' : "")
    + (p.ahnen || byId.paths?.has(p.id) ? '<button type="button" id="show-in-tree-btn">Show on Tree</button>' : "")
    + centerHereButtonHtml(p, "person-more-btn")
    + '<button type="button" data-ptab="family">All relatives</button>'
    + ((p.sources || []).length ? '<button type="button" data-ptab="sources">Sources</button>' : "")
    + ((p.notes || "").trim() ? '<button type="button" data-ptab="notes">Notes</button>' : "")
    + '</div></details>';

  // Places live only in the facts block — never also in the header.
  const headerMeta = p.living
    ? [p.relationship, "Living"].filter(Boolean).join(" · ")
    : (p.relationship || "");

  let bodyHtml = tabContent;
  if (relStrip) {
    if (bodyHtml.includes('class="dossier-bio-block"')) {
      bodyHtml = bodyHtml.replace(
        /(<section class="dossier-bio-block">[\s\S]*?<\/section>)/,
        "$1\n      " + relStrip
      );
    } else if (bodyHtml.includes('class="life-facts"')) {
      bodyHtml = bodyHtml.replace(
        /(<section class="life-facts"[\s\S]*?<\/section>)/,
        "$1\n      " + relStrip
      );
    } else {
      bodyHtml = relStrip + bodyHtml;
    }
  }

  document.getElementById("person-drawer-content").innerHTML = `
    <div class="person-head person-head-clean${faceImg ? " has-portrait" : " no-hero"}">
      <div class="person-head-actions">
        ${moreMenu}
        <button type="button" class="drawer-close person-close-btn" id="person-close" aria-label="Close">×</button>
      </div>
      <div class="person-identity">
        ${headerPortraitHtml}
        <div class="person-identity-text">
          <div class="person-name-row"><h2 class="person-name">${esc(p.name)}</h2>${nickDisplay ? '<span class="person-nick-pill">“' + esc(nickDisplay) + '”</span>' : ""}</div>
          <div class="person-rel">${esc(headerMeta)}</div>
        </div>
      </div>
    </div>
    <div class="drawer-body dossier-story-first">${bodyHtml}</div>
  `;

  document.getElementById("person-close")?.addEventListener("click", (e) => { e.stopPropagation(); closePerson(false); });
  bindVideoBlocks(document.getElementById("person-drawer-content"));
  document.querySelectorAll("#person-drawer-content [data-bio-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const bio = btn.parentElement?.querySelector(".dossier-bio");
      if (!bio) return;
      const open = bio.classList.toggle("is-expanded");
      bio.classList.toggle("is-collapsed", !open);
      bio.textContent = open ? (bio.dataset.bioFull || bio.textContent) : (bio.dataset.bioShort || bio.textContent);
      btn.textContent = open ? "Show less" : "Read more";
    });
  });
  document.getElementById("show-on-globe-btn")?.addEventListener("click", () => {
    closePerson(false);
    if (firstPlace) jumpToPlaceOnGlobe(firstPlace.id);
  });
  document.getElementById("show-in-tree-btn")?.addEventListener("click", () => {
    const targetId = p.id;
    state.lineagePath = getLineagePath(targetId);
    state.lineageSet = new Set(state.lineagePath);
    if (state.view !== "tree" || state.treeLayout !== "fan") {
      state.treeLayout = "fan";
      setView("tree");
    }
    closePerson(true);
    setTimeout(() => {
      applyLineageHighlight();
      if (typeof flyToPersonWedge === "function") flyToPersonWedge(targetId);
      else focusPersonInTree(targetId);
    }, 80);
  });
  document.querySelector("#person-drawer-content [data-center-fan]")?.addEventListener("click", (e) => centerFanHere(e.currentTarget.dataset.centerFan));
  document.querySelector("#person-drawer-content [data-back-full]")?.addEventListener("click", () => { closePerson(false); backToFullFamily(); });
  document.querySelectorAll("#person-drawer-content [data-ptab]").forEach((b) => b.addEventListener("click", () => {
    state.personTab = b.dataset.ptab;
    renderPersonDrawer();
  }));
  document.querySelectorAll("#person-drawer-content [data-jump-person]").forEach((b) => b.addEventListener("click", () => openPerson(b.dataset.jumpPerson, "story")));
  document.querySelectorAll("#person-drawer-content [data-open-source]").forEach((b) => b.addEventListener("click", () => openLightbox(b.dataset.openSource)));
  document.querySelectorAll("#person-drawer-content [data-open-image]").forEach((b) => b.addEventListener("click", () => openImageLightbox(b.dataset.openImage, b.dataset.openTitle || "")));
  document.querySelectorAll("#person-drawer-content [data-open-story]").forEach((b) => b.addEventListener("click", () => openStoryReader(b.dataset.openStory)));
  document.querySelectorAll("#person-drawer-content [data-focus-poplines]").forEach((b) => b.addEventListener("click", () => { closePerson(false); focusPopLines(); }));
}


// ===== DARK FULL-SCREEN ARTIFACT LIGHTBOX =====
function openLightbox(sourceId, listIds = null) {
  if (!archiveDetailsReady) {
    whenArchiveDetails(() => openLightbox(sourceId, listIds));
    return;
  }
  state.lightboxList = listIds || state.data.sources.map((s) => s.id);
  state.lightboxSourceId = sourceId;
  state.lightboxZoomed = false;
  document.getElementById("artifact-lightbox").setAttribute("aria-hidden", "false");
  renderLightbox();
}

function closeLightbox() {
  state.lightboxSourceId = null;
  document.getElementById("artifact-lightbox").setAttribute("aria-hidden", "true");
}

function stepLightbox(delta) {
  const idx = state.lightboxList.indexOf(state.lightboxSourceId);
  if (idx === -1) return;
  const next = (idx + delta + state.lightboxList.length) % state.lightboxList.length;
  state.lightboxSourceId = state.lightboxList[next];
  state.lightboxZoomed = false;
  renderLightbox();
}

function renderLightbox() {
  const s = byId.sources.get(state.lightboxSourceId);
  if (!s) return;
  const idx = state.lightboxList.indexOf(s.id);
  const counter = `${String(idx + 1).padStart(2, "0")} / ${String(state.lightboxList.length).padStart(2, "0")}`;

  const mainVisual = (s.video && s.video.embedUrl) || s.embedUrl
    ? `<div class="lb-img-wrap"><iframe class="lb-video" src="${esc((s.video && s.video.embedUrl) || s.embedUrl)}" allow="fullscreen" allowfullscreen frameborder="0" title="${esc(s.title)}"></iframe></div>`
    : s.image
    ? `<div class="lb-img-wrap ${state.lightboxZoomed ? "is-zoomed" : ""}"><img id="lb-img" class="${state.lightboxZoomed ? "zoomed" : ""}" src="${esc(s.image)}" alt="${esc(s.title)}" decoding="async" /></div>`
    : isPdfSource(s)
    ? `<div class="lb-img-wrap lb-pdf-wrap"><iframe class="lb-pdf" src="${esc(s.url)}#view=FitH" title="${esc(s.title)}"></iframe></div>`
    : `<div class="lb-folio-sheet">
         <div class="lb-folio-eyebrow">${esc(s.type)} · ${esc(s.date)} · ${esc(s.repository)}</div>
         <h3>${esc(s.title)}</h3>
         <blockquote>${esc(s.transcription || s.summary)}</blockquote>
       </div>`;

  const zoomSvg = state.lightboxZoomed
    ? '<svg viewBox="0 0 18 18" fill="none"><circle cx="8" cy="8" r="5" stroke="currentColor" stroke-width="1.5"/><path d="M5.8 8h4.4M12 12l3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
    : '<svg viewBox="0 0 18 18" fill="none"><circle cx="8" cy="8" r="5" stroke="currentColor" stroke-width="1.5"/><path d="M8 5.8v4.4M5.8 8h4.4M12 12l3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

  document.getElementById("lightbox-content").innerHTML = `
    <div class="lb-stage" id="lb-stage">
      <div class="lb-topbar">
        <div class="lb-counter-group">
          <span class="lb-counter">${counter}</span>
          ${s.repository ? `<span class="lb-repo">${esc(s.repository)}</span>` : ""}
        </div>
        <div class="lb-actions">
          <button class="lb-icon-btn" id="lb-prev" type="button" aria-label="Previous artifact" title="Previous (←)">
            <svg viewBox="0 0 18 18" fill="none"><path d="M11 4.5L6.5 9L11 13.5" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button class="lb-icon-btn" id="lb-next" type="button" aria-label="Next artifact" title="Next (→)">
            <svg viewBox="0 0 18 18" fill="none"><path d="M7 4.5L11.5 9L7 13.5" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          ${s.image ? `<button class="lb-icon-btn ${state.lightboxZoomed ? "is-active" : ""}" id="lb-zoom" type="button" aria-label="${state.lightboxZoomed ? "Reset zoom" : "Zoom image"}" title="${state.lightboxZoomed ? "Reset zoom" : "Zoom"}">${zoomSvg}</button>` : ""}
          <button class="lb-icon-btn lb-icon-close" id="lb-close" type="button" aria-label="Close viewer" title="Close (Esc)">
            <svg viewBox="0 0 18 18" fill="none"><path d="M4.8 4.8L13.2 13.2M13.2 4.8L4.8 13.2" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/></svg>
          </button>
        </div>
      </div>
      ${mainVisual}
    </div>
    <aside class="lb-side">
      <div class="lb-side-top">
        <div class="lb-side-badges">
          ${statusBadgeHtml(s.status)}
          ${s.date ? `<span class="lb-date-pill">${esc(s.date)}</span>` : ""}
        </div>
        ${s.url ? `<a class="lb-source-link" href="${esc(s.url)}" target="_blank" rel="noopener">Open original ↗</a>` : ""}
      </div>
      <h2 class="lb-side-title">${esc(s.title)}</h2>
      ${s.repository ? `<div class="lb-side-repo">${esc(s.repository)}</div>` : ""}
      <p class="lb-side-summary">${esc(s.summary)}</p>
      ${s.facts?.length ? `
        <div class="lb-side-section">
          <div class="lb-side-label">Key Verified Facts</div>
          <ul class="lb-facts-list">${s.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
        </div>
      ` : ""}
      ${s.people?.length ? `
        <div class="lb-side-section">
          <div class="lb-side-label">Linked People</div>
          <div class="chip-row">
            ${s.people.map((pid) => {
              const p = byId.people.get(pid);
              return p ? `<button class="lb-chip" data-lb-person="${p.id}" type="button">${esc(p.name)}</button>` : "";
            }).join("")}
          </div>
        </div>
      ` : ""}
      ${s.transcription ? `
        <div class="lb-side-section">
          <div class="lb-side-label">Transcription &amp; Citation</div>
          <blockquote class="lb-quote">${esc(s.transcription)}</blockquote>
        </div>
      ` : ""}
    </aside>
  `;

  const sideEl = document.querySelector("#lightbox-content .lb-side");
  if (sideEl) sideEl.scrollTop = 0;

  document.getElementById("lb-close").addEventListener("click", closeLightbox);
  document.getElementById("lb-prev").addEventListener("click", () => stepLightbox(-1));
  document.getElementById("lb-next").addEventListener("click", () => stepLightbox(1));
  document.getElementById("lb-zoom")?.addEventListener("click", () => {
    state.lightboxZoomed = !state.lightboxZoomed;
    renderLightbox();
  });
  document.getElementById("lb-img")?.addEventListener("click", () => {
    state.lightboxZoomed = !state.lightboxZoomed;
    renderLightbox();
  });

  // Smooth horizontal swipe on mobile gallery stage to step Prev/Next
  const stageEl = document.getElementById("lb-stage");
  if (stageEl) {
    let sx = 0, sy = 0, tracking = false;
    stageEl.addEventListener("touchstart", (e) => {
      if (state.lightboxZoomed || e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      tracking = true;
    }, { passive: true });
    stageEl.addEventListener("touchend", (e) => {
      if (!tracking || state.lightboxZoomed) return;
      tracking = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  document.querySelectorAll("[data-lb-person]").forEach((b) => b.addEventListener("click", () => {
    closeLightbox();
    openPerson(b.dataset.lbPerson);
  }));
}

// ===== SEARCH MODAL (⌘K) =====
function openSearch() {
  const m = document.getElementById("search-modal");
  m.setAttribute("aria-hidden", "false");
  const inp = document.getElementById("search-input");
  inp.value = "";
  renderSearchResults("");
  const sres = document.getElementById("search-results");
  if (sres) sres.scrollTop = 0;
  setTimeout(() => inp.focus(), 20);
}

function closeSearch() {
  const inp = document.getElementById("search-input");
  if (inp) inp.blur();
  document.getElementById("search-modal").setAttribute("aria-hidden", "true");
}

function personSearchHaystack(p) {
  const places = (p.places || []).map((id) => byId.places.get(id)).filter(Boolean).map((pl) => pl.name + " " + (pl.shortName || "") + " " + (pl.region || "")).join(" ");
  const bp = p.birthPlace && byId.places.get(p.birthPlace);
  return [p.name, p.givenName, p.surname, p.relationship, nicknamesFor(p).join(" "), places, bp ? bp.name : "", p.summary].filter(Boolean).join(" ").toLowerCase();
}
function renderSearchResults(q) {
  if (!archiveDetailsReady) {
    whenArchiveDetails(() => renderSearchResults(q));
    return;
  }
  const term = q.trim().toLowerCase();
  const res = document.getElementById("search-results");
  const tokens = term.split(/\s+/).filter(Boolean);
  const score = (p) => {
    const hay = p._haystack || personSearchHaystack(p);
    if (!tokens.every((t) => hay.includes(t))) return -1;
    const nm = String(p.name || "").toLowerCase();
    const nicks = nicknamesFor(p);
    let sc = 0;
    if (nicks.includes(term)) sc += 60;
    if (nm.startsWith(term)) sc += 40;
    if (nm.includes(term)) sc += 25;
    if (String(p.surname || "").toLowerCase().startsWith(term)) sc += 15;
    sc += Math.max(0, 12 - (fanGenOf(p.id) ?? 12)) * 0.3;
    return sc;
  };
  let ppl;
  if (!term) {
    ppl = ["p-luke-wagner", "p-glenda-wagner", "p-brynna-hale", "p-meredith-hilgefort", "p-mike-wagner", "p-jennifer-haas", "p-amanda-hale", "p-donna-jones"].map((id) => byId.people.get(id)).filter(Boolean);
  } else {
    ppl = state.data.people.map((p) => [score(p), p]).filter(([sc]) => sc >= 0).sort((a, b) => b[0] - a[0]).slice(0, 24).map((x) => x[1]);
  }
  const pls = term ? state.data.places.filter((pl) => (pl.name + " " + (pl.shortName || "") + " " + (pl.region || "")).toLowerCase().includes(term)).slice(0, 5) : [];
  // If any person matches on name / nickname / surname, don't flood with people who merely mention the words in summaries
  if (term && tokens.length) {
    const nameHit = (p) => { const n = (String(p.name || "") + " " + nicknamesFor(p).join(" ") + " " + String(p.surname || "")).toLowerCase(); return tokens.every((t) => n.includes(t)); };
    const named = ppl.filter(nameHit);
    if (named.length) ppl = named;
  }
  const srcs = term ? state.data.sources.filter((s) => (s.title + " " + s.repository + " " + s.summary).toLowerCase().includes(term)).slice(0, 5) : [];
  const chrs = term ? (state.chronicleItems || []).filter((c) => ((c.title || "") + " " + (c.summary || "") + " " + (c.dateLabel || "")).toLowerCase().includes(term)).slice(0, 4) : [];

  let html = "";
  if (ppl.length) {
    html += `<div class="search-group-label">${term ? "People · " + ppl.length : "Jump to"}</div>` + ppl.map((p) => {
      const onFan = byId.paths.has(p.id) || p.id === "p-nate-wagner";
      const nick = p.nickname ? "“" + p.nickname + "”" : "";
      const branch = getBranch(p.branch);
      const subBits = [nick, lifespan(p), branch.shortName || branch.name].filter(Boolean);
      // Same avatar slot for every row — photo or branch-colored initials.
      const lead = personAvatarHtml(p, "avatar-xs");
      return `
      <button class="search-item search-person" data-sp="${p.id}">
        ${lead}
        <div class="si-body"><div class="si-title">${esc(p.name)}</div><div class="si-sub">${esc(subBits.join(" · "))}</div></div>
        <span class="si-go" aria-hidden="true">${onFan ? "◎" : "›"}</span>
      </button>`;
    }).join("");
  }
  if (pls.length) {
    html += `<div class="search-group-label">Places</div>` + pls.map((pl) => `
      <button class="search-item" data-spl="${pl.id}">
        <div><div class="si-title">${esc(pl.name)}</div><div class="si-sub">${esc(pl.region)}</div></div>
        <span style="font-size:0.75rem;color:var(--ink-3);">Map →</span>
      </button>
    `).join("");
  }
  if (chrs.length) {
    html += '<div class="search-group-label">Stories &amp; Milestones</div>' + chrs.map((c) =>
      '<button class="search-item" data-sc="' + esc(c.id) + '">' +
      '<span class="si-dot" style="background:' + getBranch(c.branch).color + '"></span>' +
      '<div class="si-body"><div class="si-title">' + esc(c.title) + '</div><div class="si-sub">' + esc(c.dateLabel || String(c.year || "")) + ' · ' + (c.kind === "story" ? "Story" : "Milestone") + '</div></div>' +
      '<span style="font-size:0.75rem;color:var(--ink-3);">Read →</span></button>'
    ).join("");
  }
  if (srcs.length) {
    html += `<div class="search-group-label">Records &amp; Artifacts</div>` + srcs.map((s) => `
      <button class="search-item" data-ss="${s.id}">
        <div><div class="si-title">${esc(s.title)}</div><div class="si-sub">${esc(s.type)} · ${esc(s.date)} · ${esc(s.repository)}</div></div>
        ${statusBadgeHtml(s.status)}
      </button>
    `).join("");
  }
  if (!html) html = `<div style="padding:28px;text-align:center;color:var(--ink-3);">No matching people, places, or records for “${esc(q)}”.</div>`;
  res.innerHTML = html;

  res.querySelectorAll("[data-sp]").forEach((b) => b.addEventListener("click", () => { searchFlyToPerson(b.dataset.sp); }));
  res.querySelectorAll("[data-spl]").forEach((b) => b.addEventListener("click", () => { closeSearch(); state.selectedPlaceId = b.dataset.spl; setView("places"); }));
  res.querySelectorAll("[data-ss]").forEach((b) => b.addEventListener("click", () => { closeSearch(); openLightbox(b.dataset.ss); }));
  res.querySelectorAll("[data-sc]").forEach((b) => b.addEventListener("click", () => {
    const cid = b.dataset.sc;
    closeSearch();
    state.chronicleKind = "all";
    state.chronicleEra = "all";
    state.chronicleBranch = "all";
    state.chronicleExpanded.add(cid);
    setView("chronicle");
    requestAnimationFrame(() => {
      const el = document.querySelector('[data-chronicle-id="' + CSS.escape(cid) + '"]');
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }));
}

// ===== ABOUT MODAL =====
function openAbout() {
  const m = document.getElementById("about-modal");
  m.setAttribute("aria-hidden", "false");
  const d = state.data;
  const docCount = d.people.filter((p) => p.status === "documented").length;
  const compCount = d.people.filter((p) => p.status === "compiled").length;
  const tentCount = d.people.filter((p) => p.status === "tentative").length;

  document.getElementById("about-content").innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
      <div>
        <div class="view-eyebrow">Wagner Family Archive · ${(state.maxGen || 34) + 1} generations · ${d.meta.earliestYear || 1025}–2026</div>
        <h2 style="font-family:var(--serif);font-size:1.75rem;font-weight:400;margin:4px 0 6px;">About This Archive</h2>
      </div>
      <button class="modal-close-sm" id="about-close">Close</button>
    </div>
    <p style="color:var(--ink-2);font-size:0.8438rem;margin:0;">Every person, date, place, and parent-child link in this archive comes from verified public records, obituaries, federal censuses, church indexes, or compiled genealogies — graded honestly with zero fabrication.</p>
    <div class="stats-grid">
      <div class="stat-box"><strong>${d.people.length}</strong><span>People</span></div>
      <div class="stat-box"><strong>${d.meta.deepestGenerations}</strong><span>Generations</span></div>
      <div class="stat-box"><strong>${d.sources.length}</strong><span>Sources</span></div>
      <div class="stat-box"><strong>${d.places.length}</strong><span>Places</span></div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">
      <span class="badge badge-documented"><span class="badge-dot"></span>Primary Source: ${docCount}</span>
      <span class="badge badge-compiled"><span class="badge-dot"></span>Compiled Pedigree: ${compCount}</span>
      <span class="badge badge-tentative"><span class="badge-dot"></span>Tentative: ${tentCount}</span>
    </div>
    <p style="font-size:0.7813rem;color:var(--ink-3);background:var(--paper-soft);padding:10px 12px;border-radius:10px;border:1px solid var(--line);">
      <strong>Privacy:</strong> ${esc(d.meta.privacyNotice)}
    </p>
  `;
  document.getElementById("about-close").addEventListener("click", closeAbout);
}

function closeAbout() {
  document.getElementById("about-modal").setAttribute("aria-hidden", "true");
}

init().catch((err) => {
  console.error(err);
  document.getElementById("stage").innerHTML = `<div style="padding:120px 24px;text-align:center;">Failed to load archive: ${esc(err.message)}</div>`;
});


// v5: smoothly frame a highlighted ancestor (all generations always shown)
function focusPersonInTree(personId) {
  if (state.treeLayout === "fan" && state.fanScene) {
    const sc = state.fanScene;
    const w = sc.byPerson.get(personId);
    const isHub = !w && (personId === sc.hub.rootId || (sc.hub.isSplit && (personId === "p-luke-wagner" || personId === "p-nate-wagner")));
    if (!w && !isHub) return;
    const g = w ? w.gen : 0;
    const px = w ? w.px : sc.cx;
    const py = w ? w.py : sc.cy;
    const vw = window.innerWidth, vh = window.innerHeight;
    const isMob = vw <= 700;
    const target = g <= 4 ? (isMob ? 1.4 : 1.7)
      : g <= 10 ? (isMob ? 5.5 : 6.8)
      : g <= 20 ? (isMob ? 16 : 20)
      : (isMob ? 36 : 42);
    const s = Math.min(MAX_TREE_SCALE, Math.max(state.scale, target));
    animateTreeTo(vw / 2 - px * s, vh * 0.48 - py * s, s, 450);
    return;
  }
  const wrap = document.querySelector('[data-person="' + personId + '"]');
  const el = wrap?.querySelector('.wedge-path, rect');
  if (!el || typeof el.getBBox !== "function") return;
  const bb = el.getBBox();
  const g = parseInt(wrap?.dataset?.gen, 10) || 1;
  const vw = window.innerWidth, vh = window.innerHeight;
  const isMob = vw <= 700;
  const target = g <= 4 ? (isMob ? 1.4 : 1.7)
    : g <= 10 ? (isMob ? 5.5 : 6.8)
    : g <= 20 ? (isMob ? 16 : 20)
    : (isMob ? 36 : 42);
  const s = Math.min(MAX_TREE_SCALE, Math.max(state.scale, target));
  const px = bb.x + bb.width / 2, py = bb.y + bb.height / 2;
  animateTreeTo(vw / 2 - px * s, vh * 0.48 - py * s, s, 450);
}

// ===================== v19: Center Fan Here, Search-to-Fly, Bottom Peek Card =====================
const NICKNAMES = {
  "p-glenda-wagner": ["granny", "glenda"],
  "p-amanda-hale": ["mandy", "amanda"],
};
function nicknamesFor(p) {
  const out = [...(NICKNAMES[p.id] || [])];
  if (p.nickname) out.push(String(p.nickname).toLowerCase());
  const m = String(p.name || "").match(/["“]([^"”]+)["”]/);
  if (m) out.push(m[1].toLowerCase());
  return Array.from(new Set(out));
}
function fanFamilyOf(id) {
  const rec = byId.paths.get(id);
  if (rec && rec.wing === "brynna") return "Brynna";
  if (rec && rec.wing === "meredith") return "Meredith";
  if (id === "p-glenda-wagner") return "Glenda";
  const p = byId.people.get(id);
  if (!p) return "";
  if (p.branch === "hale") return "Brynna";
  if (p.branch === "hilgefort") return "Meredith";
  if (p.branch === "granny") return "Glenda";
  if (p.branch === "haas") return "Haas";
  if (p.branch === "patricia") return "Pat";
  return "Wagner";
}
function fanGenOf(id) {
  const rec = byId.paths.get(id);
  if (rec) return rec.gen;
  const p = byId.people.get(id);
  return p ? p.generation : null;
}
function shortNameOf(p) {
  if (!p) return "";
  if (p.id === "p-glenda-wagner") return "Glenda";
  if (p.id === "p-amanda-hale") return "Mandy";
  return p.givenName ? p.givenName.split(" ")[0].replace(/["“”]/g, "") : p.name;
}
function relationshipBadge(id) {
  const p = byId.people.get(id);
  if (!p) return "";
  const fam = fanFamilyOf(id);
  const g = fanGenOf(id);
  const parts = [fam];
  if (g !== null && g !== undefined) parts.push("Gen " + g);
  if (!p.living && p.birthYear && p.birthYear < 1700) parts.push(p.birthYear + " AD");
  return parts.filter(Boolean).join(" · ");
}
function lineageLabelPath(id) {
  const trail = getLineagePath(id);
  const labels = trail.map((tid, i) => (i === 0 && tid === "p-luke-wagner" ? "You" : shortNameOf(byId.people.get(tid))));
  if (labels.length <= 6) return labels;
  return [...labels.slice(0, 3), "…", ...labels.slice(-2)];
}

function centerFanHere(personId) {
  if (!byId.people.has(personId)) return;
  if (!state.fanCenterId) state.fanCenterReturn = { familyFocus: state.familyFocus || "all" };
  state.fanCenterId = personId;
  hidePeekCard(false);
  closePerson(true);
  state.lineagePath = [];
  state.lineageSet = new Set();
  state.selectedPersonId = null;
  computeAncestorPaths();
  state.treeLayout = "fan";
  if (state.view !== "tree") setView("tree"); else render();
  updateCenterBackPill();
}
function backToFullFamily() {
  const ret = state.fanCenterReturn;
  const prev = state.fanCenterId;
  state.fanCenterId = null;
  state.fanCenterReturn = null;
  if (ret && ret.familyFocus) state.familyFocus = ret.familyFocus;
  computeAncestorPaths();
  state.treeLayout = "fan";
  if (state.view !== "tree") setView("tree"); else render();
  updateCenterBackPill();
  if (prev) setTimeout(() => flyToPersonWedge(prev, 520), 80);
}
function updateCenterBackPill() {
  let pill = document.getElementById("fan-center-back");
  if (!pill) {
    pill = document.createElement("button");
    pill.id = "fan-center-back";
    pill.className = "fan-center-back";
    pill.type = "button";
    pill.addEventListener("click", backToFullFamily);
    document.body.appendChild(pill);
  }
  const on = isCenteredFan() && state.view === "tree" && state.treeLayout === "fan";
  if (on) {
    const p = byId.people.get(state.fanCenterId);
    pill.innerHTML = '<span class="fcb-arrow">←</span> Back to Full Family <span class="fcb-sub">· centered on ' + esc(shortNameOf(p)) + '</span>';
  }
  pill.classList.toggle("visible", on);
  if (on) updateTreeBackChip(false);
}

/** Visible “Fit family” control when zoomed into a branch (gallery hides the old Reset). */
function updateTreeBackChip(forceShow) {
  let chip = document.getElementById("tree-fit-chip");
  if (!chip) {
    chip = document.createElement("button");
    chip.id = "tree-fit-chip";
    chip.className = "tree-fit-chip";
    chip.type = "button";
    chip.innerHTML = '<span class="tfc-arrow">←</span> Fit family';
    chip.addEventListener("click", () => {
      hidePeekCard(true);
      if (isCenteredFan()) backToFullFamily();
      else fitTree(true);
      updateTreeBackChip(false);
    });
    document.body.appendChild(chip);
  }
  const onTree = state.view === "tree" && state.treeLayout === "fan";
  const zoomed = onTree
    && (forceShow || state.scale > (state.fitScale || 0.25) * 1.18)
    && !isCenteredFan();
  chip.classList.toggle("visible", !!zoomed);
}
function centerHereButtonHtml(p, cls, quiet = false) {
  if (!p) return "";
  const hasAnc = (p.parents || []).some((x) => x && byId.people.has(x));
  const quietCls = quiet ? " peek-btn-quiet" : "";
  if (state.fanCenterId === p.id) {
    return '<button type="button" class="' + cls + quietCls + '" data-back-full>← Back to Full Family</button>';
  }
  return '<button type="button" class="' + cls + quietCls + '" data-center-fan="' + esc(p.id) + '">'
    + (hasAnc ? "Explore Branch ↗" : "Center Fan Here") + '</button>';
}

// Smooth fly: frame the person's wedge above the bottom peek card.
function measureTreePeekCover() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const peek = document.getElementById("peek-card");
  let cover = vw <= 700 ? 200 : 160;
  if (peek?.classList.contains("visible")) {
    const pr = peek.getBoundingClientRect();
    if (pr.top > 0 && pr.top < vh) cover = Math.max(cover, Math.ceil(vh - pr.top) + 12);
  } else {
    // Peek is about to show at the bottom — reserve typical peek height + safe margin.
    cover = Math.max(cover, (vw <= 700 ? 220 : 180));
  }
  return cover;
}

function flyToPersonWedge(personId, dur = 680) {
  const sc = state.fanScene;
  if (!sc) return false;
  const w = sc.byPerson.get(personId);
  const isHub = !w && (personId === sc.hub.rootId || (sc.hub.isSplit && (personId === "p-luke-wagner" || personId === "p-nate-wagner")));
  if (!w && !isHub) return false;

  const g = w ? w.gen : 0;
  const vw = window.innerWidth, vh = window.innerHeight;
  const px = w ? w.px : sc.cx;
  const py = w ? w.py : sc.cy;
  const fit = state.fitScale || 0.3;

  // Frame the focused person plus nearby lineage neighbors so names stay legible
  // without leaving a mostly empty zoomed view.
  let frameMinX = px, frameMaxX = px, frameMinY = py, frameMaxY = py;
  const padBox = (box) => {
    if (!box) return;
    frameMinX = Math.min(frameMinX, box.minX);
    frameMaxX = Math.max(frameMaxX, box.maxX);
    frameMinY = Math.min(frameMinY, box.minY);
    frameMaxY = Math.max(frameMaxY, box.maxY);
  };
  if (w) padBox(w);
  if (state.lineageSet && state.lineageSet.size) {
    state.lineageSet.forEach((id) => {
      const lw = sc.byPerson.get(id);
      if (!lw) return;
      if (Math.abs((lw.gen || 0) - g) > 3) return;
      padBox(lw);
    });
  }
  if (w && Array.isArray(w.childIds)) {
    w.childIds.forEach((cid) => padBox(sc.byPerson.get(cid)));
  } else {
    const kids = (byId.people.get(personId)?.children || []);
    kids.slice(0, 6).forEach((cid) => padBox(sc.byPerson.get(cid)));
  }

  const topbar = document.querySelector(".topbar");
  const topPad = (topbar ? topbar.getBoundingClientRect().bottom : 72) + 18;
  const coverBottom = measureTreePeekCover();
  const openH = Math.max(140, vh - topPad - coverBottom);
  const frameW = Math.max(48, frameMaxX - frameMinX);
  const frameH = Math.max(48, frameMaxY - frameMinY);
  const usableW = vw * (vw <= 700 ? 0.86 : 0.58);
  const usableH = openH * 0.82;
  const byFrame = Math.min(usableW / frameW, usableH / frameH);
  let target = Math.min(MAX_TREE_SCALE, Math.max(fit * 1.55, Math.min(byFrame * 0.92, fit * 7.5)));
  if (g === 0) target = Math.max(target, fit * 2.0);

  // Prefer the selected wedge itself so its name lands in the open band above the peek card.
  const focusX = w ? (w.minX + w.maxX) / 2 : px;
  const focusY = w ? (w.minY + w.maxY) / 2 : py;
  const anchorY = topPad + openH * 0.26;
  updateTreeBackChip(true);
  setActiveEraPill("");
  animateTreeTo(vw / 2 - focusX * target, anchorY - focusY * target, target, Math.min(dur, 480));
  return true;
}

function showPeekCard(personId) {
  const p = byId.people.get(personId);
  if (!p) return;
  let card = document.getElementById("peek-card");
  if (!card) {
    card = document.createElement("div");
    card.id = "peek-card";
    card.className = "peek-card is-tappable";
    card.setAttribute("role", "dialog");
    document.body.appendChild(card);
  } else {
    // Drop prior listeners so selecting person A then B doesn't open A.
    if (card._peekAbort) card._peekAbort.abort();
    card.classList.add("is-tappable");
  }
  const ac = new AbortController();
  card._peekAbort = ac;
  const sig = { signal: ac.signal };

  state.peekPersonId = personId;
  const b = getBranch(p.branch);
  const dates = lifespan(p);
  const path = lineageLabelPath(personId);
  const face = personFaceImage(p);
  const mikeCrop = p.id === "p-mike-wagner" && face ? " avatar-crop-mike" : "";
  const portraitHtml = face
    ? '<div class="peek-portrait has-photo' + mikeCrop + '"><img src="' + esc(face) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" /></div>'
    : personAvatarHtml(p, "avatar-lg");
  card.setAttribute("aria-label", p.name + " — tap to open profile");
  card.tabIndex = 0;
  card.innerHTML = '<button type="button" class="peek-close" aria-label="Clear highlight">×</button>'
    + '<div class="peek-main">' + portraitHtml
    + '<div class="peek-text">'
    + '<div class="peek-name">' + esc(p.name) + '</div>'
    + '<div class="peek-sub">' + esc([dates, p.relationship].filter(Boolean).join(" · ")) + '</div></div></div>'
    + (path.length > 1 ? '<div class="peek-path">' + path.map((l, i) => '<span' + (i === path.length - 1 ? ' class="last"' : '') + '>' + esc(l) + '</span>').join('<i>→</i>') + '</div>' : '')
    + '<div class="peek-actions">' + centerHereButtonHtml(p, "peek-btn", true) + '</div>';
  card.classList.add("visible");
  const openProfile = () => { hidePeekCard(false); openPerson(personId, "story"); };
  card.querySelector(".peek-close").addEventListener("click", (e) => { e.stopPropagation(); hidePeekCard(true); }, sig);
  // Entire card opens profile except close and Explore Branch / Back.
  card.addEventListener("click", (e) => {
    if (e.target.closest(".peek-close, [data-center-fan], [data-back-full]")) return;
    openProfile();
  }, sig);
  card.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); hidePeekCard(true); return; }
    if ((e.key === "Enter" || e.key === " ") && !e.target.closest("button")) {
      e.preventDefault();
      openProfile();
    }
  }, sig);
  card.querySelector("[data-center-fan]")?.addEventListener("click", (e) => { e.stopPropagation(); centerFanHere(personId); }, sig);
  card.querySelector("[data-back-full]")?.addEventListener("click", (e) => { e.stopPropagation(); hidePeekCard(false); backToFullFamily(); }, sig);
  try { card.focus({ preventScroll: true }); } catch (_) {}
}
function hidePeekCard(clearHighlight = true) {
  const card = document.getElementById("peek-card");
  if (card) card.classList.remove("visible");
  state.peekPersonId = null;
  if (clearHighlight) {
    state.selectedPersonId = null;
    clearLineageHighlight();
  }
}
function highlightPersonOnFan(personId) {
  state.selectedPersonId = personId;
  state.lineagePath = getLineagePath(personId);
  state.lineageSet = new Set(state.lineagePath);
  applyLineageHighlight();
  document.querySelectorAll(".fan-wedge").forEach((w) => {
    if (w.dataset.person === personId) w.classList.add("is-selected");
  });
}
function searchFlyToPerson(personId) {
  closeSearch();
  closePerson(true);
  const go = () => {
    const sc = state.fanScene;
    const inCurrent = sc && (sc.byPerson.has(personId) || personId === sc.hub.rootId || (sc.hub.isSplit && (personId === "p-luke-wagner" || personId === "p-nate-wagner")));
    if (isCenteredFan() && !inCurrent) {
      state.fanCenterId = null; state.fanCenterReturn = null;
      computeAncestorPaths();
      renderTreeView(true);
      updateCenterBackPill();
    }
    highlightPersonOnFan(personId);
    showPeekCard(personId);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const ok = flyToPersonWedge(personId, 640);
        if (!ok) fitTree(true);
      });
    });
  };
  if (state.view !== "tree" || state.treeLayout !== "fan") {
    state.treeLayout = "fan";
    setView("tree");
    setTimeout(go, 90);
  } else {
    go();
  }
}

// =========================================================================
// v24 UNIFIED CHRONICLE VIEW (ALL STORIES + EVENTS IN ONE EDITORIAL VIEW)
// =========================================================================
const CHRONICLE_ERAS = [
  { id: "pre1800",      label: "Pre-1800",     heading: "Before 1800 · Old World & Colonial Roots",     min: -Infinity, max: 1799 },
  { id: "1800s",        label: "1800s",        heading: "1800 – 1899 · Frontier & Immigration",         min: 1800,      max: 1899 },
  { id: "1900-1949",    label: "1900–1949",    heading: "1900 – 1949 · Two World Wars & Dubois County", min: 1900,      max: 1949 },
  { id: "1950-1999",    label: "1950–1999",    heading: "1950 – 1999 · Jasper & Modern Roots",          min: 1950,      max: 1999 },
  { id: "2000-present", label: "2000–Present", heading: "2000 – Present · Living Memory",               min: 2000,      max: Infinity },
];

const CHRONICLE_BRANCH_FILTERS = [
  { id: "all",       label: "All Lines",  color: "#B3833A" },
  { id: "wagner",    label: "Wagner",     color: "#CFA05B" },
  { id: "granny",    label: "Brittain",   color: "#688BA7" },
  { id: "haas",      label: "Haas",       color: "#648E6D" },
  { id: "patricia",  label: "Wibbels",    color: "#B56D7E" },
  { id: "hale",      label: "Hale",       color: "#B5657A" },
  { id: "hilgefort", label: "Hilgefort",  color: "#7A6FA3" },
];

function chronicleEraOf(year) {
  const y = Number(year);
  if (!Number.isFinite(y)) return "1800s";
  for (const e of CHRONICLE_ERAS) {
    if (y >= e.min && y <= e.max) return e.id;
  }
  return "1800s";
}

function buildUnifiedChronicle() {
  const items = [];
  const stories = state.data?.stories || [];
  const events = state.data?.events || [];

  for (const st of stories) {
    const srcIds = (st.sources || []).filter((sid) => byId.sources.has(sid));
    const firstImgSrc = srcIds.map((sid) => byId.sources.get(sid)).find((s) => s && s.image);
    const people = (st.people || []).filter((pid) => byId.people.has(pid));
    const firstPlaceId = people.map((pid) => byId.people.get(pid)?.birthPlace || (byId.people.get(pid)?.places || [])[0]).find((plId) => plId && byId.places.has(plId)) || null;
    items.push({
      id: st.id,
      kind: "story",
      year: Number(st.year) || 1800,
      dateLabel: st.dateLabel || String(st.year || ""),
      era: chronicleEraOf(st.year),
      branch: st.branch || "wagner",
      title: st.title,
      subtitle: st.subtitle || "",
      eraLabel: st.eraLabel || "",
      readingMinutes: st.readingMinutes || null,
      historicalContext: st.historicalContext || "",
      uniqueHook: st.uniqueHook || "",
      body: st.body || "",
      summary: st.summary || "",
      people,
      placeId: st.placeId || firstPlaceId,
      sourceId: srcIds[0] || null,
      sources: srcIds,
      image: st.image || (firstImgSrc ? firstImgSrc.image : null),
      imageSourceId: firstImgSrc ? firstImgSrc.id : null,
      featured: Boolean(st.featured),
      origin: st.origin || null,
    });
  }

  for (const ev of events) {
    const src = ev.sourceId ? byId.sources.get(ev.sourceId) : null;
    const people = (ev.people || []).filter((pid) => byId.people.has(pid));
    items.push({
      id: ev.id,
      kind: "milestone",
      isStoryEvent: Boolean(ev.isStory),
      year: Number(ev.year) || 1800,
      dateLabel: ev.dateLabel || String(ev.year || ""),
      era: chronicleEraOf(ev.year),
      branch: ev.branch || "wagner",
      title: ev.title,
      summary: ev.summary || "",
      people,
      placeId: ev.placeId && byId.places.has(ev.placeId) ? ev.placeId : null,
      sourceId: src ? src.id : null,
      sources: src ? [src.id] : [],
      image: src && src.image ? src.image : null,
      imageSourceId: src && src.image ? src.id : null,
      video: ev.video || null,
      featured: Boolean(ev.featured || ev.isStory),
    });
  }

  items.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (a.kind !== b.kind) return a.kind === "story" ? -1 : 1;
    return String(a.title).localeCompare(String(b.title));
  });
  return items;
}

const CHR_FIRST = 30;
const CHR_CHUNK = 30;
function renderChronicleView() {
  const stage = document.getElementById("stage");
  const allItems = state.chronicleItems || [];
  const activeBranch = state.branch !== "all" ? state.branch : state.chronicleBranch;
  const branchFiltered = allItems.filter((it) => activeBranch === "all" || it.branch === activeBranch);
  const kindFiltered = branchFiltered.filter((it) => state.chronicleKind === "all" || it.kind === state.chronicleKind);

  const eraCounts = {};
  for (const e of CHRONICLE_ERAS) eraCounts[e.id] = 0;
  for (const it of kindFiltered) eraCounts[it.era] = (eraCounts[it.era] || 0) + 1;
  for (const it of allItems) {
    if (it._wildScore === undefined) {
      const ws = scoreChronicleWildness(it);
      it._wildScore = ws.score;
      it._wildTier = ws.tier;
      it._theme = detectStoryTheme(it);
    }
  }
  const wildCounts = { all: kindFiltered.length, wildest: 0, notable: 0, roots: 0 };
  for (const it of kindFiltered) wildCounts[it._wildTier] = (wildCounts[it._wildTier] || 0) + 1;
  const wildFiltered = kindFiltered.filter((it) => state.chronicleWildness === "all" || it._wildTier === state.chronicleWildness);
  const visible = wildFiltered.filter((it) => state.chronicleEra === "all" || it.era === state.chronicleEra);
  let groups;
  if (state.chronicleSort === "wildest") {
    const sorted = visible.slice().sort((a, b) => (b._wildScore - a._wildScore) || (b.year - a.year));
    groups = sorted.length ? [{ id: "sorted-wildest", label: state.chronicleWildness === "wildest" ? "Wildest Family Stories" : "Most Remarkable First", items: sorted }] : [];
  } else if (state.chronicleSort === "newest") {
    const sorted = visible.slice().sort((a, b) => (b.year - a.year) || (b._wildScore - a._wildScore));
    groups = CHRONICLE_ERAS.slice().reverse().map((e) => ({ ...e, items: sorted.filter((it) => it.era === e.id) })).filter((g) => g.items.length > 0);
  } else {
    const sorted = visible.slice().sort((a, b) => (a.year - b.year) || (b._wildScore - a._wildScore));
    groups = CHRONICLE_ERAS.map((e) => ({ ...e, items: sorted.filter((it) => it.era === e.id) })).filter((g) => g.items.length > 0);
  }

  const matchingChapters = ILLUSTRATED_STORIES.filter((c) => activeBranch === "all" || c.branch === activeBranch);
  const shelfChapters = matchingChapters.length ? matchingChapters : ILLUSTRATED_STORIES;
  const openChapter = state.chronicleChapterId ? ILLUSTRATED_STORIES.find((c) => c.id === state.chronicleChapterId) : null;
  if (openChapter && state.chronicleBeatIdx >= openChapter.beats.length) state.chronicleBeatIdx = 0;

  let openChapterHtml = "";
  if (openChapter) {
    const beat = openChapter.beats[state.chronicleBeatIdx] || openChapter.beats[0];
    const person = beat.personId ? byId.people.get(beat.personId) : null;
    const place = beat.placeId ? byId.places.get(beat.placeId) : null;
    const total = openChapter.beats.length;
    const idx = state.chronicleBeatIdx;
    openChapterHtml = [
      '<article class="chr-reader" id="chr-reader">',
      '  <div class="chr-reader-top">',
      '    <span class="chr-reader-badge">' + esc(openChapter.chapterNum) + ' · ' + esc(openChapter.era) + '</span>',
      '    <button class="chr-reader-close" id="chr-reader-close" aria-label="Close chapter reader">Close ×</button>',
      '  </div>',
      '  <div class="chr-reader-media">',
      '    <img src="' + esc(beat.image) + '" alt="' + esc(beat.headline) + '" decoding="async" />',
      '    <div class="chr-reader-dots" aria-hidden="true">' + openChapter.beats.map((_, i) => '<button class="chr-dot ' + (i === idx ? "active" : "") + '" data-chr-beat="' + i + '" aria-label="Page ' + (i + 1) + '"></button>').join("") + '</div>',
      '    <div class="chr-reader-cap">' + esc(beat.caption) + '</div>',
      '  </div>',
      '  <div class="chr-reader-body">',
      '    <div class="chr-reader-eyebrow">' + esc(beat.eyebrow) + '</div>',
      '    <h3 class="chr-reader-h">' + esc(beat.headline) + '</h3>',
      '    <p class="chr-reader-p">' + esc(beat.body) + '</p>',
      '    <div class="chr-reader-actions">' +
             (person ? '<button class="person-chip" data-open-person="' + person.id + '">' + esc(person.name) + '</button>' : "") +
             (place ? '<button class="tl-place" data-open-place="' + place.id + '">' + esc(place.name) + '</button>' : "") + '</div>',
      '    <div class="chr-reader-nav">',
      '      <button class="chr-nav-btn" id="chr-beat-prev"' + (idx === 0 ? " disabled" : "") + '>← Previous</button>',
      '      <span class="chr-nav-count">' + (idx + 1) + ' / ' + total + '</span>',
      '      <button class="chr-nav-btn chr-nav-next" id="chr-beat-next">' + (idx < total - 1 ? "Next →" : "Next Chapter →") + '</button>',
      '    </div>',
      '  </div>',
      '</article>'
    ].join("\n");
  }

  const renderEntry = (it) => {
    const b = getBranch(it.branch);
    const place = it.placeId ? byId.places.get(it.placeId) : null;
    const src = it.sourceId ? byId.sources.get(it.sourceId) : null;
    const peopleChips = (it.people || []).slice(0, 6).map((pid) => {
      const p = byId.people.get(pid);
      if (!p) return "";
      const face = personFaceImage(p);
      return '<button class="person-chip" data-open-person="' + p.id + '">'
        + (face ? '<img class="person-chip-face" src="' + esc(face) + '" alt="" loading="lazy" decoding="async" />' : "")
        + esc(p.name) + '</button>';
    }).join("");
    const extra = Math.max(0, (it.people || []).length - 6);
    const extraHtml = extra ? '<span class="chr-more-pill">+' + extra + ' more</span>' : "";
    const placeBtn = place ? '<button class="chr-place-link" data-open-place="' + place.id + '">' + esc(place.shortName || place.name) + '</button>' : "";
    const srcBtn = src ? '<button class="chr-src-pill" data-open-source="' + src.id + '" title="' + esc(src.title) + '">Source ↗</button>' : "";

    if (it.kind === "story") {
      const prose = it.summary.length > 260 ? it.summary.slice(0, 248).replace(/\s+\S*$/, "") + "…" : it.summary;
      const yearStamp = it.year ? (it.year < 1000 ? it.year + " AD" : String(it.year)) : (it.dateLabel || "");
      const dateLabel = String(it.dateLabel || "").trim();
      const eraLabel = String(it.eraLabel || "").trim();
      const eraHasDate = !!(dateLabel && eraLabel && eraLabel.toLowerCase().includes(dateLabel.toLowerCase()));
      const eraHasYear = !!(yearStamp && eraLabel && eraLabel.includes(String(it.year || yearStamp).replace(/\s*AD$/i, "")));
      const dateDupesStamp = !dateLabel || dateLabel === yearStamp || dateLabel === String(it.year || "") || eraHasDate;
      const eraDupesDate = !eraLabel || eraLabel === dateLabel || eraLabel === yearStamp || eraHasDate || eraHasYear;
      // Prefer a single date signal: banner year stamp, then avoid repeating it in meta.
      const mediaHtml = it.image
        ? '<div class="chr-story-media"' + (it.imageSourceId ? ' data-open-source="' + esc(it.imageSourceId) + '"' : "") + '><img src="' + esc(it.image) + '" alt="' + esc(it.title) + '" loading="lazy" decoding="async" /><span class="chr-year-stamp">' + esc(yearStamp) + '</span></div>'
        : '<div class="chr-story-svg-banner" data-open-story="' + esc(it.id) + '">' + storyThemeSvg(it._theme, b.color, yearStamp, "") + '</div>';
      const pips = it._wildTier === "wildest" ? 3 : it._wildTier === "notable" ? 2 : 1;
      const pipHtml = '<span class="chr-wild-pips tier-' + it._wildTier + '" title="' + (pips === 3 ? "Wildest" : pips === 2 ? "Notable" : "Roots") + '">' + Array.from({ length: 3 }, (_, i) => '<i class="' + (i < pips ? "on" : "") + '"></i>').join("") + '</span>';
      // Soft place/era line without repeating the year already on the banner.
      let eraMeta = "";
      if (eraLabel && !eraDupesDate) eraMeta = eraLabel;
      else if (eraLabel && (eraHasDate || eraHasYear)) {
        eraMeta = eraLabel.replace(dateLabel, "").replace(String(it.year || ""), "").replace(/[,·\-–—]+\s*$/g, "").replace(/^\s*[,·\-–—]+\s*/, "").trim();
      }
      const storyFaces = (it.people || []).map((pid) => byId.people.get(pid)).filter(Boolean)
        .map((p) => ({ p, face: personFaceImage(p) })).filter((x) => x.face).slice(0, 3);
      const faceRow = storyFaces.length
        ? '<div class="chr-story-faces" aria-hidden="true">' + storyFaces.map(({ p, face }) =>
            '<img class="chr-story-face" src="' + esc(face) + '" alt="" loading="lazy" decoding="async" title="' + esc(p.name) + '" />'
          ).join("") + '</div>'
        : "";
      return [
        '<article class="chr-story-card" data-chronicle-id="' + esc(it.id) + '" style="--chr-accent:' + b.color + '">',
        mediaHtml,
        '<div class="chr-story-inner">',
        '  <div class="chr-meta-row">',
        (eraMeta ? '    <span class="chr-era-tag">' + esc(eraMeta) + '</span>' : (!dateDupesStamp ? '    <span class="chr-date-pill">' + esc(dateLabel) + '</span>' : "")),
        placeBtn,
        '  </div>',
        '  <h3 class="chr-story-title is-clickable" data-open-story="' + esc(it.id) + '">' + esc(it.title) + '</h3>',
        '  <p class="chr-story-prose">' + esc(prose) + '</p>',
        faceRow,
        '  <div class="chr-story-actions-row"><button class="chr-read-btn" data-open-story="' + esc(it.id) + '" type="button">Read →</button></div>',
        '</div></article>'
      ].join("");
    }

    const thumbHtml = it.image
      ? '<img class="chr-ms-thumb" src="' + esc(it.image) + '" alt="' + esc(it.title) + '" loading="lazy" decoding="async"' + (it.imageSourceId ? ' data-open-source="' + esc(it.imageSourceId) + '"' : "") + ' />'
      : "";
    return [
      '<article class="chr-milestone" data-chronicle-id="' + esc(it.id) + '" style="--chr-accent:' + b.color + '">',
      '  <div class="chr-ms-rail" aria-hidden="true"><span class="chr-ms-year">' + esc(it.dateLabel || String(it.year)) + '</span><span class="chr-ms-dot" style="background:' + b.color + '"></span></div>',
      '  <div class="chr-ms-card' + (it.featured ? " is-featured" : "") + '">',
      '    <div class="chr-ms-body">',
      '      <div class="chr-ms-head"><span class="chr-ms-year-mobile">' + esc(it.dateLabel || String(it.year)) + '</span><h3 class="chr-ms-title">' + esc(it.title) + '</h3></div>',
      '      <div class="chr-meta-row chr-ms-meta"><span class="chr-branch-tag"><span class="chr-bdot" style="background:' + b.color + '"></span>' + esc(b.shortName || b.name) + '</span>' + placeBtn + srcBtn + '</div>',
      '      <p class="chr-ms-summary">' + esc(it.summary) + '</p>',
      (it.video ? videoBlockHtml(it.video) : ""),
      (peopleChips ? '<div class="chr-chips">' + peopleChips + extraHtml + '</div>' : ""),
      '    </div>',
      thumbHtml,
      '  </div></article>'
    ].join("");
  };

  const shelfHtml = shelfChapters.map((ch) => [
    '<button class="chr-chap-card' + (state.chronicleChapterId === ch.id ? " active" : "") + '" data-chr-chap="' + ch.id + '">',
    '  <div class="chr-chap-img"><img src="' + esc(ch.cover) + '" alt="' + esc(ch.title) + '" loading="lazy" decoding="async" /><span class="chr-chap-badge">' + esc(ch.chapterNum) + '</span></div>',
    '  <div class="chr-chap-body"><div class="chr-chap-era">' + esc(ch.era) + '</div><div class="chr-chap-title">' + esc(ch.title) + '</div></div>',
    '</button>'
  ].join("")).join("");

  // v31: render only the first CHR_FIRST entries up front; the rest stream in as the reader scrolls.
  const chrFlat = [];
  groups.forEach((g) => g.items.forEach((it) => chrFlat.push({ g, it })));
  const chrGroupHead = (g) => [
    '<section class="chr-era-group" data-era-group="' + g.id + '">',
    '  <div class="chr-era-divider"><h2>' + esc(g.heading) + '</h2></div>',
    '  <div class="chr-era-list">'
  ].join("");
  let chrInitHtml = "";
  let chrLastG = null;
  chrFlat.slice(0, CHR_FIRST).forEach(({ g, it }) => {
    if (g !== chrLastG) {
      if (chrLastG) chrInitHtml += "</div></section>";
      chrInitHtml += chrGroupHead(g);
      chrLastG = g;
    }
    chrInitHtml += renderEntry(it);
  });
  if (chrLastG) chrInitHtml += "</div></section>";
  const feedHtml = groups.length ? chrInitHtml : '<div class="chr-empty"><p>No chronicle entries match this filter combination.</p><button class="pill" id="chr-reset-filters">Reset filters</button></div>';

  // Combined filter+sort in one scrollable row (nav already says Stories — no duplicate heading/count).
  stage.innerHTML = [
    '<div class="chronicle-view">',
    '  <section class="chr-chapters-sec" aria-label="Illustrated feature chapters">',
    '    <div class="chr-chapters-rail">' + shelfHtml + '</div>',
    openChapterHtml,
    '  </section>',
    '  <div class="chr-controls chr-controls-single" id="chr-controls">',
    '    <div class="chr-filter-bar chr-filter-one-row" role="toolbar" aria-label="Filter and sort stories">',
    '      <button class="chr-wild-pill' + (state.chronicleWildness === "all" && state.chronicleKind === "all" ? " active" : "") + '" data-cwild="all" type="button">All</button>',
    '      <button class="chr-wild-pill' + (state.chronicleWildness === "wildest" ? " active" : "") + '" data-cwild="wildest" type="button">Wildest</button>',
    '      <button class="chr-wild-pill' + (state.chronicleWildness === "notable" ? " active" : "") + '" data-cwild="notable" type="button">Notable</button>',
    '      <button class="chr-wild-pill' + (state.chronicleWildness === "roots" ? " active" : "") + '" data-cwild="roots" type="button">Roots</button>',
    '      <span class="chr-filter-sep" aria-hidden="true"></span>',
    '      <button class="chr-sort-btn' + (state.chronicleSort === "newest" ? " active" : "") + '" data-csort="newest" type="button">Newest</button>',
    '      <button class="chr-sort-btn' + (state.chronicleSort === "oldest" ? " active" : "") + '" data-csort="oldest" type="button">Oldest</button>',
    '    </div>',
    '  </div>',
    '  <div class="chr-feed" id="chr-feed">' + feedHtml + (chrFlat.length > CHR_FIRST ? '<div class="prog-sentinel" id="chr-sentinel" aria-hidden="true"></div>' : '') + '</div>',
    '</div>'
  ].join("\n");

  bindVideoBlocks(stage);

  stage.querySelectorAll("[data-chr-chap]").forEach((btn) => btn.addEventListener("click", () => {
    const id = btn.dataset.chrChap;
    if (state.chronicleChapterId === id) {
      state.chronicleChapterId = null;
    } else {
      state.chronicleChapterId = id;
      state.chronicleBeatIdx = 0;
    }
    renderChronicleView();
    if (state.chronicleChapterId) {
      requestAnimationFrame(() => document.getElementById("chr-reader")?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    }
  }));
  document.getElementById("chr-reader-close")?.addEventListener("click", () => {
    state.chronicleChapterId = null;
    renderChronicleView();
  });
  stage.querySelectorAll("[data-chr-beat]").forEach((b) => b.addEventListener("click", () => {
    state.chronicleBeatIdx = Number(b.dataset.chrBeat) || 0;
    renderChronicleView();
  }));
  document.getElementById("chr-beat-prev")?.addEventListener("click", () => {
    if (state.chronicleBeatIdx > 0) { state.chronicleBeatIdx -= 1; renderChronicleView(); }
  });
  document.getElementById("chr-beat-next")?.addEventListener("click", () => {
    if (!openChapter) return;
    if (state.chronicleBeatIdx < openChapter.beats.length - 1) {
      state.chronicleBeatIdx += 1;
    } else {
      const ci = ILLUSTRATED_STORIES.findIndex((c) => c.id === openChapter.id);
      const next = ILLUSTRATED_STORIES[(ci + 1) % ILLUSTRATED_STORIES.length];
      state.chronicleChapterId = next.id;
      state.chronicleBeatIdx = 0;
    }
    renderChronicleView();
  });

  stage.querySelectorAll("[data-ckind]").forEach((b) => b.addEventListener("click", () => {
    const next = b.dataset.ckind;
    state.chronicleKind = state.chronicleKind === next ? "all" : next;
    renderChronicleView();
  }));
  stage.querySelectorAll("[data-cwild]").forEach((b) => b.addEventListener("click", () => {
    state.chronicleWildness = b.dataset.cwild;
    if (b.dataset.cwild !== "all") state.chronicleKind = "all";
    if (b.dataset.cwild === "wildest") state.chronicleSort = "wildest";
    renderChronicleView();
  }));
  stage.querySelectorAll("[data-csort]").forEach((b) => b.addEventListener("click", () => {
    state.chronicleSort = b.dataset.csort;
    if (b.dataset.csort === "newest" || b.dataset.csort === "oldest") {
      state.chronicleWildness = "all";
    }
    renderChronicleView();
  }));
  document.getElementById("chr-reset-filters")?.addEventListener("click", () => {
    state.chronicleKind = "all";
    state.chronicleEra = "all";
    state.chronicleBranch = "all";
    state.chronicleWildness = "all";
    state.chronicleSort = "wildest";
    renderChronicleView();
  });

  const bindChronicleEntries = (root) => {
  root.querySelectorAll("[data-open-story]").forEach((b) => { if (b._srBound) return; b._srBound = true; b.addEventListener("click", () => openStoryReader(b.dataset.openStory)); });
  root.querySelectorAll("[data-chr-expand]").forEach((b) => {
    if (b._chrBound) return; b._chrBound = true;
    b.addEventListener("click", () => {
    const id = b.dataset.chrExpand;
    const item = allItems.find((x) => x.id === id);
    if (!item) return;
    const card = b.closest(".chr-story-card");
    const prose = card?.querySelector(".chr-story-prose");
    if (state.chronicleExpanded.has(id)) {
      state.chronicleExpanded.delete(id);
      if (prose) prose.textContent = item.summary.slice(0, 320).replace(/\s+\S*$/, "") + "…";
      b.textContent = "Read full story";
    } else {
      state.chronicleExpanded.add(id);
      if (prose) prose.textContent = item.summary;
      b.textContent = "Show less";
    }
  });
  });

  root.querySelectorAll("[data-open-person]").forEach((b) => b.addEventListener("click", () => openPerson(b.dataset.openPerson)));
  root.querySelectorAll("[data-open-source]").forEach((el) => el.addEventListener("click", () => openLightbox(el.dataset.openSource)));
  root.querySelectorAll("[data-open-place]").forEach((b) => b.addEventListener("click", () => {
    state.selectedPlaceId = b.dataset.openPlace;
    setView("places");
  }));
  };
  bindChronicleEntries(stage);

  const chrSentinel = document.getElementById("chr-sentinel");
  if (chrSentinel) {
    let chrShown = CHR_FIRST;
    let chrCurG = chrLastG;
    const feed = document.getElementById("chr-feed");
    progressiveMount(chrSentinel, () => {
      const next = chrFlat.slice(chrShown, chrShown + CHR_CHUNK);
      chrShown += next.length;
      // Sections are auto-closed by innerHTML, so continue the current era inside its existing list.
      const appendHtml = (parent, html, tag) => {
        const tmp = document.createElement(tag);
        tmp.innerHTML = html;
        while (tmp.firstChild) parent.appendChild(tmp.firstChild);
      };
      let html = "";
      let targetList = null;
      const lists = feed.querySelectorAll(".chr-era-list");
      let openList = lists.length ? lists[lists.length - 1] : null;
      next.forEach(({ g, it }) => {
        if (g !== chrCurG || !openList) {
          if (html && targetList) appendHtml(targetList, html, "div");
          html = "";
          const holder = document.createElement("div");
          holder.innerHTML = chrGroupHead(g) + "</div></section>";
          feed.insertBefore(holder.firstChild, chrSentinel);
          const ls = feed.querySelectorAll(".chr-era-list");
          openList = ls[ls.length - 1];
          chrCurG = g;
        }
        targetList = openList;
        html += renderEntry(it);
      });
      if (html && targetList) appendHtml(targetList, html, "div");
      bindVideoBlocks(feed);
      bindChronicleEntries(feed);
    }, () => chrShown < chrFlat.length);
  } else {
    progressiveTeardown();
  }
}

// ===== V33 HELPERS: UNIQUE HIGHLIGHTS, ERA CONTEXT, WILDNESS/SVG, CHAIN OF PROOF & STORY READER =====
function getUniqueHighlightsForPerson(p) {
  if (!p) return [];
  const out = [];
  const seen = new Set();
  const add = (item) => {
    const key = (item.label || "").toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(item);
  };
  const curated = state.data?.uniquePersonTags?.[p.id];
  if (Array.isArray(curated)) curated.forEach((t) => add(t));
  if (byId.sharedAncestors?.has(p.id) && !out.some((x) => x.kind === "shared_ancestor")) {
    add({ kind: "shared_ancestor", label: "Shared Luke & Brynna Ancestor", detail: "Both Luke Wagner and Brynna Hale descend from this ancestor — one of 81 shared medieval ancestors above King Henry I & Anne of Kiev.", tone: "shared" });
  }
  if (byId.thinBridgeIds?.has(p.id) && !out.some((x) => x.kind === "thin_bridge")) {
    add({ kind: "thin_bridge", label: "Thin Transatlantic Gateway Bridge", detail: "Compiled colonial-to-English gateway link where primary transatlantic proof is still being verified.", tone: "amber" });
  }
  if (p.id === "p-cerdic-wessex") {
    add({ kind: "deepest_anchor", label: "Deepest Anchor in the Archive (c. 467 AD)", detail: "50 generations above Brynna Hale — pushing the archive into 5th-century Anglo-Saxon England.", tone: "royal" });
  }
  const text = ((p.summary || "") + " " + (p.notes || "") + " " + (p.name || "")).toLowerCase();
  if (out.length < 4 && /\b(sergeant|sgt|tsgt|col\.|colonel|captain|wwii|world war|revolutionary war|civil war|normandy|omaha beach|air force|u\.s\. army|waterloo)\b/.test(text)) {
    add({ kind: "military", label: "Military Service", detail: "Served in uniform — documented in military, census, or historical records.", tone: "olive" });
  }
  if (out.length < 4 && /\b(immigrat|emigrat|sailed|aboard the|loyal judith|cunliffe|crossing from|arrived in america)\b/.test(text)) {
    add({ kind: "immigrant", label: "Immigrant Pioneer Crossing", detail: "Made the transatlantic crossing that planted this branch in America.", tone: "gold" });
  }
  if (out.length < 4 && /\b(first mayor|founded|inventor|rolltop|jasper desk|magna carta|king of|queen of|emperor of)\b/.test(text)) {
    add({ kind: "notable", label: "Historical / Civic First", detail: "Recognized for a documented historical, civic, or entrepreneurial milestone.", tone: "royal" });
  }
  return out.slice(0, 5);
}

function getEraContextForPerson(p) {
  if (!p || p.living) return null;
  const year = typeof p.birthYear === "number" ? p.birthYear : (typeof p.deathYear === "number" ? p.deathYear - 40 : null);
  if (!year) return null;
  const rules = state.data?.eraContextRules;
  const placeText = (p.places || []).map((id) => byId.places.get(id)).filter(Boolean).map((pl) => (pl.name || "") + " " + (pl.region || "")).join(" ").toLowerCase();
  if (rules && Array.isArray(rules.eras)) {
    let region = null;
    for (const rr of (rules.regionRules || [])) {
      if ((rr.keywords || []).some((kw) => placeText.includes(String(kw).toLowerCase()))) { region = rr.region; break; }
    }
    const matching = rules.eras.filter((e) => year >= e.yearFrom && year <= e.yearTo);
    const regional = region ? matching.find((e) => Array.isArray(e.regions) && e.regions.includes(region)) : null;
    if (regional) return regional;
    const kwMatch = matching.find((e) => Array.isArray(e.matchKeywords) && e.matchKeywords.some((kw) => placeText.includes(String(kw).toLowerCase())));
    if (kwMatch) return kwMatch;
    const fallback = matching.find((e) => !e.regions || e.regions.length === 0) || matching[0];
    if (fallback) return fallback;
  }
  if (year < 800) return { label: "Early Medieval Europe", context: "Post-Roman kingdoms of Wessex, Francia, and early Anglo-Saxon England were consolidating into medieval realms." };
  if (year < 1250) return { label: "High Middle Ages", context: "Norman and Capetian dynasties were shaping England and France through feudal charters and early parliaments." };
  if (year < 1600) return { label: "Late Medieval & Tudor Era", context: "Parish registers, manorial rolls, and merchant guilds were beginning to preserve everyday family lineages." };
  if (year < 1776) return { label: "Colonial America", context: "European settlers were establishing tidewater plantations, New England towns, and Palatine frontier farms." };
  if (year < 1865) return { label: "Early Republic & Frontier Settlement", context: "Pioneer families moved west into Indiana, Kentucky, and Illinois as German Catholic parishes took root in Dubois County." };
  if (year < 1920) return { label: "Gilded Age & Town Building", context: "Railroads, furniture factories, and civic institutions turned Jasper and southern Indiana towns into thriving hubs." };
  return { label: "Twentieth-Century America", context: "A generation shaped by the World Wars, rural-to-town life, and modern family enterprises." };
}

function scoreChronicleWildness(it) {
  const txt = ((it.title || "") + " " + (it.summary || "") + " " + (it.uniqueHook || "") + " " + (it.historicalContext || "")).toLowerCase();
  let score = 0;
  if (it.kind === "story") score += 12;
  if (it.featured) score += 14;
  if (it.uniqueHook) score += 16;
  if (it.historicalContext) score += 8;
  if (it.body && it.body.length > 600) score += 10;
  const wildPatterns = [
    [/fbi|red bird|oswald|kennedy|assassination/, 45],
    [/31st cousins|henry i.*anne of kiev|where luke.*brynna/, 42],
    [/waterloo|rolltop|jasper desk|alles brothers/, 36],
    [/two families.*pop|steve wagner between dallas/, 36],
    [/bergamo|venice|tagliaferri|1530/, 34],
    [/sallady|1950 dallas/, 30],
    [/william marshal|greatest knight|magna carta/, 36],
    [/cunliffe|1752|peter dickert/, 32],
    [/charlemagne|charles martel|rollo/, 34],
    [/william.*conqueror|1066|hastings/, 34],
    [/cerdic|467|wessex|alfred the great/, 32],
    [/first mayor|george p\. wagner/, 32],
    [/blue licks|daniel boone|ambush|last battle/, 32],
    [/omaha beach|normandy|2nd armored|d-day/, 32],
    [/duncan|macbeth|vladimir|kievan rus/, 30],
    [/loyal judith|1739|palatine/, 24],
    [/inspirivity|furniture, football/, 20],
    [/shipwreck|murder|duel|executed|prison|mystery|secret|adopt/, 26],
  ];
  for (const [re, pts] of wildPatterns) { if (re.test(txt)) score += pts; }
  const tier = score >= 54 ? "wildest" : score >= 30 ? "notable" : "roots";
  return { score, tier };
}

function detectStoryTheme(it) {
  const txt = ((it.title || "") + " " + (it.summary || "") + " " + (it.eraLabel || "")).toLowerCase();
  if (/fbi|red bird|mystery|secret|note|1963/.test(txt)) return "mystery";
  if (/king|queen|emperor|charlemagne|marshal|conqueror|cerdic|wessex|kiev|medieval|norman|knight/.test(txt)) return "crown";
  if (/ship|cunliffe|loyal judith|atlantic|crossing|immigrat|sailed|palatinate|ocean/.test(txt)) return "ship";
  if (/desk|furniture|alles|rolltop|workshop|carpenter|wagon|implement/.test(txt)) return "workshop";
  if (/mayor|courthouse|jasper|city|civic|council|ferdinand/.test(txt)) return "civic";
  if (/army|air force|wwii|omaha|normandy|battle|blue licks|colonel|sergeant|waterloo|war/.test(txt)) return "military";
  if (/census|1950|1880|1940|obituary|ledger|parish|register|grave/.test(txt)) return "ledger";
  return "heartland";
}

function storyThemeSvg(theme, accent, yearStamp, eraLabel) {
  const c = accent || "#B3833A";
  const glyphs = {
    ship: '<path d="M24 54c12 8 44 8 56 0l-6-10H30l-6 10Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M52 44V18l20 18H52M52 24 35 40h17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M18 62c8-3 16 3 24 0s16 3 24 0 16 3 24 0" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.6"/>',
    crown: '<path d="M24 52l6-24 14 12 8-18 8 18 14-12 6 24H24Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M26 58h52" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="52" cy="18" r="2.2" fill="currentColor"/>',
    workshop: '<rect x="24" y="28" width="56" height="28" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M24 36h56M38 36v20M66 36v20M30 28c0-6 44-6 44 0" fill="none" stroke="currentColor" stroke-width="1.4"/>',
    civic: '<path d="M22 56h60M26 56V36M38 56V36M66 56V36M78 56V36M22 36l30-16 30 16H22Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="52" cy="29" r="2.4" fill="currentColor"/>',
    military: '<path d="M18 36l24 6 10-16 10 16 24-6-16 14 6 12-24-8-24 8 6-12-16-14Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
    mystery: '<rect x="28" y="18" width="48" height="44" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M36 30h32M36 38h24M36 46h18" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="64" cy="48" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M69 53l5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    ledger: '<path d="M24 22h26v38H24zM54 22h26v38H54z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M30 31h14M30 39h14M30 47h10M60 31h14M60 39h14M60 47h10" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    heartland: '<path d="M16 54c14-12 26-12 36-4 10-10 22-10 36 4" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="68" cy="26" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M16 60h72" stroke="currentColor" stroke-width="1.2" opacity="0.5"/>',
  };
  return '<div class="svg-banner-wrap" style="--banner-accent:' + c + '">'
    + '<svg class="svg-banner-art" viewBox="0 0 104 76" aria-hidden="true">' + (glyphs[theme] || glyphs.heartland) + '</svg>'
    + '<div class="svg-banner-meta"><span class="svg-banner-year">' + esc(yearStamp || "") + '</span>'
    + (eraLabel ? '<span class="svg-banner-era">' + esc(eraLabel) + '</span>' : "") + '</div></div>';
}

function buildDynamicChain(fromId, toId, id, title, note) {
  const q = [[fromId]];
  const seen = new Set([fromId]);
  let found = null;
  while (q.length) {
    const path = q.shift();
    const cur = path[path.length - 1];
    if (cur === toId) { found = path; break; }
    const p = byId.people.get(cur);
    if (!p) continue;
    for (const pid of (p.parents || [])) {
      if (!seen.has(pid) && byId.people.has(pid)) { seen.add(pid); q.push([...path, pid]); }
    }
  }
  if (!found) return null;
  const steps = found.map((pid, idx) => {
    const p = byId.people.get(pid);
    const prev = idx > 0 ? byId.people.get(found[idx - 1]) : null;
    const isThin = byId.thinBridgeIds?.has(pid) || (prev && prev.status === "documented" && p.status !== "documented");
    return { personId: pid, name: p.name, generation: idx, status: p.status || "compiled", living: Boolean(p.living), thinBridge: isThin, thinBridgeReason: isThin ? "Compiled colonial-to-English gateway bridge — primary transatlantic link not yet proven." : null };
  });
  return { id, title, kind: "direct_ancestor", fromPersonId: fromId, toPersonId: toId, generations: steps.length - 1, steps, note };
}

function getAllNotableChains() {
  const base = Array.isArray(state.data?.notableChains) ? [...state.data.notableChains] : [];
  if (byId.people.has("p-alfred-the-great") && !base.some((c) => c.id === "brynna-to-alfred")) {
    const ch = buildDynamicChain("p-brynna-hale", "p-alfred-the-great", "brynna-to-alfred", "Brynna → Alfred the Great", "37 generations through the Pollard colonial Virginia gateway into Wessex royal charters.");
    if (ch) base.push(ch);
  }
  if (byId.people.has("p-cerdic-wessex") && !base.some((c) => c.id === "brynna-to-cerdic")) {
    const ch = buildDynamicChain("p-brynna-hale", "p-cerdic-wessex", "brynna-to-cerdic", "Brynna → Cerdic of Wessex (467 AD)", "50 generations — the deepest chronicled anchor in the entire archive.");
    if (ch) base.push(ch);
  }
  return base;
}

function openNotableDrawer(chainId = null) {
  if (!archiveDetailsReady) {
    whenArchiveDetails(() => openNotableDrawer(chainId));
    return;
  }
  if (chainId) state.notableChainId = chainId;
  const el = document.getElementById("notable-drawer");
  if (!el) return;
  el.setAttribute("aria-hidden", "false");
  renderNotableDrawer();
}

function closeNotableDrawer() {
  document.getElementById("notable-drawer")?.setAttribute("aria-hidden", "true");
}

function renderNotableDrawer() {
  const host = document.getElementById("notable-drawer-content");
  if (!host) return;
  const chains = getAllNotableChains();
  if (!chains.length) { host.innerHTML = '<div class="notable-head"><h2>Notable &amp; Shared</h2><button class="drawer-close" id="notable-close">×</button></div>'; document.getElementById("notable-close")?.addEventListener("click", closeNotableDrawer); return; }
  const active = chains.find((c) => c.id === state.notableChainId) || chains[0];
  state.notableChainId = active.id;
  const shortLabels = { "luke-to-brynna-closest": "Luke ↔ Brynna (1051)", "luke-to-charlemagne": "Charlemagne", "brynna-to-william-conqueror": "William the Conqueror", "luke-to-william-marshal": "William Marshal", "luke-to-jacob-alles": "Jacob Alles (Jasper Desk)", "luke-to-george-p-wagner": "George P. Wagner (1st Mayor)", "brynna-to-alfred": "Alfred the Great", "brynna-to-cerdic": "Cerdic of Wessex (467 AD)" };
  const tabsHtml = chains.map((c) => '<button class="notable-chip ' + (c.id === active.id ? "active" : "") + '" data-nchain="' + esc(c.id) + '" type="button">' + esc(shortLabels[c.id] || c.title) + '</button>').join("");
  const renderSpine = (steps) => {
    if (!Array.isArray(steps) || !steps.length) return "";
    return '<ol class="cop-spine">' + steps.map((st, idx) => {
      const p = byId.people.get(st.personId);
      const dates = p ? lifespan(p) : "";
      const isThin = Boolean(st.thinBridge);
      const statusCls = st.status === "documented" ? "is-doc" : st.status === "family" ? "is-fam" : "is-comp";
      const isLast = idx === steps.length - 1;
      return '<li class="cop-node ' + statusCls + (isThin ? " is-thin-bridge" : "") + (isLast ? " is-end" : "") + '">'
        + '<div class="cop-rail" aria-hidden="true"><span class="cop-dot"></span>' + (!isLast ? '<span class="cop-line"></span>' : "") + '</div>'
        + '<div class="cop-card"><button class="cop-person-btn" data-cop-person="' + esc(st.personId) + '" type="button">'
        + '<span class="cop-gen">Gen ' + (st.generation ?? idx) + '</span><strong class="cop-name">' + esc(p ? p.name : st.name) + '</strong>'
        + (dates ? '<span class="cop-dates">' + esc(dates) + '</span>' : "") + '</button>'
        + '<span class="cop-status-pill ' + statusCls + '">' + (st.status === "documented" ? "Primary" : st.status === "family" ? "Family" : "Compiled") + '</span>'
        + (isThin ? '<div class="cop-bridge-chip">⚠ Thin Bridge · ' + esc(st.thinBridgeReason || "Compiled colonial-to-English gateway — primary transatlantic proof not yet established.") + '</div>' : "")
        + '</div></li>';
    }).join("") + '</ol>';
  };
  let bodyHtml = "";
  if (active.kind === "shared_ancestor") {
    const side = state.notableSharedSide === "brynna" ? "brynna" : "luke";
    const steps = side === "brynna" ? active.brynnaSteps : active.lukeSteps;
    bodyHtml = '<div class="cop-hero-card"><div class="cop-hero-eyebrow">Closest Shared Ancestors · ' + (active.sharedAncestorCount || 81) + ' Shared Medieval Ancestors Above</div>'
      + '<h3 class="cop-hero-title">' + esc(active.relationship || "31st cousins, four times removed") + '</h3>'
      + '<p class="cop-hero-note">' + esc(active.note || "Luke (36 gens) and Brynna (32 gens) converge at King Henry I of France & Queen Anne of Kiev (married 1051).") + '</p>'
      + '<div class="pill-segmented cop-side-seg"><button class="seg-btn ' + (side === "luke" ? "active" : "") + '" data-nside="luke" type="button">Luke’s Line (36 gens)</button>'
      + '<button class="seg-btn ' + (side === "brynna" ? "active" : "") + '" data-nside="brynna" type="button">Brynna’s Line (32 gens)</button></div></div>'
      + renderSpine(steps);
  } else {
    bodyHtml = '<div class="cop-hero-card"><div class="cop-hero-eyebrow">' + (active.kind === "collateral" ? "Collateral Family Connection" : (active.generations + " Generations")) + '</div>'
      + '<h3 class="cop-hero-title">' + esc(active.title) + '</h3>'
      + (active.note ? '<p class="cop-hero-note">' + esc(active.note) + '</p>' : "") + '</div>' + renderSpine(active.steps);
  }
  host.innerHTML = '<div class="notable-head"><div><div class="drawer-eyebrow">Chain of Proof</div><h2 class="notable-title">Notable &amp; Shared Ancestors</h2></div><button class="drawer-close" id="notable-close" aria-label="Close">×</button></div>'
    + '<div class="notable-tabs">' + tabsHtml + '</div>'
    + '<div class="notable-legend"><span><i class="cop-leg-solid"></i>Primary record</span><span><i class="cop-leg-dashed"></i>Thin gateway bridge</span><span><i class="cop-leg-comp"></i>Chronicled / compiled</span></div>'
    + '<div class="notable-body">' + bodyHtml + '</div>';
  document.getElementById("notable-close")?.addEventListener("click", closeNotableDrawer);
  host.querySelectorAll("[data-nchain]").forEach((b) => b.addEventListener("click", () => { state.notableChainId = b.dataset.nchain; renderNotableDrawer(); }));
  host.querySelectorAll("[data-nside]").forEach((b) => b.addEventListener("click", () => { state.notableSharedSide = b.dataset.nside; renderNotableDrawer(); }));
  host.querySelectorAll("[data-cop-person]").forEach((b) => b.addEventListener("click", () => { closeNotableDrawer(); openPerson(b.dataset.copPerson, "story"); }));
}

function openStoryReader(storyId) {
  if (!archiveDetailsReady) {
    whenArchiveDetails(() => openStoryReader(storyId));
    return;
  }
  if (!storyId || !byId.stories?.has(storyId)) return;
  state.activeStoryId = storyId;
  document.getElementById("story-reader-drawer")?.setAttribute("aria-hidden", "false");
  renderStoryReader();
}

function closeStoryReader() {
  document.getElementById("story-reader-drawer")?.setAttribute("aria-hidden", "true");
}

function renderStoryReader() {
  const host = document.getElementById("story-reader-content");
  const st = byId.stories?.get(state.activeStoryId);
  if (!host || !st) return;
  const b = getBranch(st.branch);
  const yearStamp = st.year ? (st.year < 1000 ? st.year + " AD" : String(st.year)) : (st.dateLabel || "");
  const theme = detectStoryTheme(st);
  const srcs = (st.sources || []).map((id) => byId.sources.get(id)).filter(Boolean);
  const firstImgSrc = srcs.find((s) => s.image);
  const heroHtml = (st.image || firstImgSrc?.image)
    ? '<div class="sr-hero-img"' + (firstImgSrc ? ' data-sr-source="' + firstImgSrc.id + '"' : "") + '><img src="' + esc(st.image || firstImgSrc.image) + '" alt="' + esc(st.title) + '" /><button class="drawer-close on-hero" id="sr-close" aria-label="Close">×</button><span class="chr-year-stamp">' + esc(yearStamp) + '</span></div>'
    : '<div class="sr-hero-svg">' + storyThemeSvg(theme, b.color, yearStamp, st.eraLabel || st.dateLabel) + '<button class="drawer-close on-hero" id="sr-close" aria-label="Close">×</button></div>';
  const paras = String(st.body || st.summary || "").split(/\n\n+/).map((s) => s.trim()).filter(Boolean);
  const peopleChips = (st.people || []).map((pid) => byId.people.get(pid)).filter(Boolean)
    .map((p) => {
      const face = personFaceImage(p);
      return '<button class="dossier-chip" data-sr-person="' + p.id + '">'
        + (face ? '<img class="person-chip-face" src="' + esc(face) + '" alt="" loading="lazy" decoding="async" />' : "")
        + esc(p.name) + (p.nickname ? ' <span class="chip-nick">“' + esc(p.nickname) + '”</span>' : "") + '</button>';
    }).join("");
  const dateLabel = String(st.dateLabel || "").trim();
  const eraLabel = String(st.eraLabel || "").trim();
  const eraHasDate = !!(dateLabel && eraLabel && eraLabel.toLowerCase().includes(dateLabel.toLowerCase()));
  const eraHasYear = !!(yearStamp && eraLabel && eraLabel.includes(String(st.year || yearStamp).replace(/\s*AD$/i, "")));
  const dateDupesStamp = !dateLabel || dateLabel === yearStamp || dateLabel === String(st.year || "") || eraHasDate;
  let eraMeta = "";
  if (eraLabel && !(eraLabel === dateLabel || eraLabel === yearStamp || eraHasDate || eraHasYear)) eraMeta = eraLabel;
  else if (eraLabel && (eraHasDate || eraHasYear)) {
    eraMeta = eraLabel.replace(dateLabel, "").replace(String(st.year || ""), "").replace(/[,·\-–—]+\s*$/g, "").replace(/^\s*[,·\-–—]+\s*/, "").trim();
  }
  host.innerHTML = heroHtml + '<div class="sr-body"><div class="sr-pills">'
    + (!dateDupesStamp ? '<span class="chr-date-pill">' + esc(dateLabel) + '</span>' : "")
    + (eraMeta ? '<span class="chr-era-tag">' + esc(eraMeta) + '</span>' : "")
    + (st.readingMinutes ? '<span class="chr-read-tag">' + st.readingMinutes + ' min read</span>' : "")
    + '<span class="chr-branch-tag"><span class="chr-bdot" style="background:' + b.color + '"></span>' + esc(b.shortName || b.name) + '</span></div>'
    + '<h2 class="sr-title">' + esc(st.title) + '</h2>'
    + (st.subtitle ? '<p class="sr-subtitle">' + esc(st.subtitle) + '</p>' : "")
    + (st.uniqueHook ? '<div class="sr-unique-box"><div class="sr-box-eyebrow">What Makes This Unique</div><p>' + esc(st.uniqueHook) + '</p></div>' : "")
    + (st.historicalContext ? '<div class="sr-context-box"><div class="sr-box-eyebrow">Historical Context</div><p>' + esc(st.historicalContext) + '</p></div>' : "")
    + '<div class="sr-prose">' + paras.map((para) => '<p>' + esc(para) + '</p>').join("") + '</div>'
    + (peopleChips ? '<div class="sr-section"><div class="dossier-section-eyebrow">People in this story</div><div class="chip-row">' + peopleChips + '</div></div>' : "")
    + (srcs.length ? '<div class="sr-section"><div class="dossier-section-eyebrow">Sources (' + srcs.length + ')</div><div class="chip-row">' + srcs.map((s) => '<button class="chip archive-story-src" data-sr-source="' + s.id + '">' + esc(s.title) + '</button>').join("") + '</div></div>' : "")
    + '</div>';
  document.getElementById("sr-close")?.addEventListener("click", closeStoryReader);
  host.querySelectorAll("[data-sr-person]").forEach((b) => b.addEventListener("click", () => { closeStoryReader(); openPerson(b.dataset.srPerson, "story"); }));
  host.querySelectorAll("[data-sr-source]").forEach((b) => b.addEventListener("click", () => openLightbox(b.dataset.srSource)));
}
/* ===== V36: in-app Aa text size (Standard 100% -> Large 118% -> Extra Large 135%) ===== */
(function setupTextSize() {
  const KEY = "wagner-archive-text-size";
  const LEVELS = [
    { id: "std", label: "Standard", pct: "100%", plus: "" },
    { id: "lg", label: "Large", pct: "118%", plus: "+" },
    { id: "xl", label: "Extra Large", pct: "135%", plus: "++" },
  ];
  const html = document.documentElement;
  const btn = document.getElementById("textsize-btn");
  if (!btn) return;
  let idx = Math.max(0, LEVELS.findIndex((l) => l.id === html.getAttribute("data-text-size")));
  let toast = null;
  let toastTimer = null;

  // Measure the OS/browser base size (Dynamic Type on iOS, default font size elsewhere)
  // with the in-app scale removed, so the Aa scale multiplies it instead of replacing it.
  function measureBase() {
    const cur = html.getAttribute("data-text-size");
    html.removeAttribute("data-text-size");
    const base = parseFloat(getComputedStyle(html).fontSize) || 16;
    if (cur) html.setAttribute("data-text-size", cur);
    html.style.setProperty("--dt-base", base + "px");
    return base;
  }

  function render() {
    const l = LEVELS[idx];
    if (l.id === "std") html.removeAttribute("data-text-size");
    else html.setAttribute("data-text-size", l.id);
    btn.dataset.level = l.id;
    const plus = btn.querySelector(".aa-plus");
    if (plus) plus.textContent = l.plus;
    btn.title = "Text size: " + l.label + " (" + l.pct + ")";
    btn.setAttribute("aria-label", "Text size: " + l.label + " (" + l.pct + "). Tap to change.");
  }

  function showToast(text) {
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "textsize-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1100);
  }

  measureBase();
  render();

  btn.addEventListener("click", () => {
    idx = (idx + 1) % LEVELS.length;
    measureBase();
    render();
    try { localStorage.setItem(KEY, LEVELS[idx].id); } catch (e) {}
    const l = LEVELS[idx];
    showToast("Text size · " + l.label + " · " + l.pct);
    // Places camera padding depends on dock/sheet height, which grows with Aa.
    if (state.view === "places") {
      requestAnimationFrame(() => refreshPlacesCamera(true));
    }
  });

  // Re-measure when returning to the page or rotating, in case OS text size changed.
  const remeasure = () => {
    measureBase();
    if (state.view === "places") requestAnimationFrame(() => refreshPlacesCamera(false));
  };
  window.addEventListener("pageshow", remeasure);
  window.addEventListener("resize", remeasure);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) remeasure(); });
})();


window.__archive = {
  state,
  byId,
  openPerson,
  setView,
  render,
  getBranch,
};
