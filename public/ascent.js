/* v41 gallery tree: bottom-up curved pedigree, Spike-style. */
(function () {
  const COLORS = {
    pop: "#C49A55",
    granny: "#6E8EAA",
    papaw: "#6E9474",
    nana: "#A56B7C",
    ink: "#1C1C1A",
    parent: "#6E6A62",
  };
  const GP = {
    "p-steve-wagner": { key: "pop", label: "Pop", name: "Steve “Pop” Wagner" },
    "p-glenda-wagner": { key: "granny", label: "Granny", name: "Glenda “Granny” Wagner" },
    "p-larry-haas": { key: "papaw", label: "Papaw", name: "Larry “Papaw” Haas" },
    "p-patricia-haas": { key: "nana", label: "Nana", name: "Pat “Nana” Haas" },
  };
  const POP_ORDER = ["p-lawrence-january", "p-sallady-mother", "p-alfred-george-wagner", "p-virginia-boyer-wagner"];

  let mode = "tree"; // tree | wheel
  let archive = null;
  let root = null;
  let built = false;
  let view = { x: 0, y: 0, k: 1 };
  let fitted = false;
  let drag = null;
  let pointers = new Map();
  let pinch = null;

  function people() { return archive.byId.people; }

  function orderedParents(p) {
    const ids = (p.parents || []).filter((id) => people().has(id));
    if (p.id === "p-steve-wagner") {
      return POP_ORDER.filter((id) => ids.includes(id)).map((id) => people().get(id));
    }
    const pars = ids.map((id) => people().get(id));
    const males = pars.filter((x) => x.sex === "M");
    const rest = pars.filter((x) => x.sex !== "M");
    if (males.length && rest.length) return males.concat(rest);
    return pars;
  }

  function buildNode(id, gen, color, path) {
    const p = people().get(id);
    const node = { id, p, gen, color, kids: [], x: 0, y: 0, leaf: 1 };
    if (!p || path.has(id) || gen > 52) return node;
    const next = new Set(path);
    next.add(id);
    let kids = orderedParents(p);
    node.kids = kids.map((k) => buildNode(k.id, gen + 1, color, next));
    node.leaf = node.kids.length ? node.kids.reduce((s, k) => s + k.leaf, 0) : 1;
    return node;
  }

  function yFor(gen) {
    let y = 0;
    for (let g = 0; g < gen; g++) y -= g < 2 ? 118 : g < 4 ? 86 : g < 8 ? 26 : 9;
    return y;
  }

  function assignRel(node, cursor) {
    if (!node.kids.length) {
      node.rx = cursor.i + 0.5;
      cursor.i += 1;
      return;
    }
    node.kids.forEach((k) => assignRel(k, cursor));
    node.rx = (node.kids[0].rx + node.kids[node.kids.length - 1].rx) / 2;
  }

  function relExtent(node, ext) {
    ext.min = Math.min(ext.min, node.rx);
    ext.max = Math.max(ext.max, node.rx);
    node.kids.forEach((k) => relExtent(k, ext));
  }

  function mapRange(node, x0, x1, minR, maxR) {
    const t = maxR === minR ? 0.5 : (node.rx - minR) / (maxR - minR);
    node.x = x0 + t * (x1 - x0);
    node.y = yFor(node.gen);
    node.kids.forEach((k) => mapRange(k, x0, x1, minR, maxR));
  }

  function placeColumn(node, x0, x1) {
    assignRel(node, { i: 0 });
    const ext = { min: Infinity, max: -Infinity };
    relExtent(node, ext);
    mapRange(node, x0, x1, ext.min, ext.max);
  }

  function years(p) {
    if (!p || p.living) return "";
    const b = p.birthYear ? String(p.birthYear) : "";
    const d = p.deathYear ? String(p.deathYear) : "";
    if (b && d) return b + "–" + d;
    if (b) return "b. " + b;
    if (d) return "d. " + d;
    return "";
  }

  function shortName(p) {
    return String(p.name || "").replace(/\s+/g, " ").trim();
  }

  function curve(x1, y1, x2, y2) {
    const my = (y1 + y2) / 2;
    return "M" + x1 + " " + y1 + " C" + x1 + " " + my + " " + x2 + " " + my + " " + x2 + " " + y2;
  }

  function collect(node, out) {
    out.push(node);
    node.kids.forEach((k) => collect(k, out));
    return out;
  }

  function esc(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function displayGp(node) {
    const g = GP[node.id];
    if (!g) return shortName(node.p);
    return g.name;
  }

  function renderSvg() {
    const mike = buildNode("p-mike-wagner", 1, COLORS.ink, new Set());
    const jen = buildNode("p-jennifer-haas", 1, COLORS.ink, new Set());
    // color grandparents and descendants
    function paint(node, color) {
      node.color = color;
      node.kids.forEach((k) => paint(k, color));
    }
    mike.kids.forEach((k) => paint(k, COLORS[GP[k.id]?.key] || COLORS.pop));
    jen.kids.forEach((k) => paint(k, COLORS[GP[k.id]?.key] || COLORS.papaw));
    mike.color = COLORS.parent;
    jen.color = COLORS.parent;

    const narrow = (root.querySelector("#ascent-svg").clientWidth || 1200) < 700;
    const W = narrow ? 430 : 1280;
    const leftPad = 36;
    const popW = W * 0.34;
    const colW = W * 0.22;
    const gapC = W * 0.015;
    const popCol = mike.kids.find((k) => k.id === "p-steve-wagner") || mike.kids[0];
    const granny = mike.kids.find((k) => k.id === "p-glenda-wagner") || mike.kids[1];
    const papaw = jen.kids.find((k) => k.id === "p-larry-haas") || jen.kids[0];
    const nana = jen.kids.find((k) => k.id === "p-patricia-haas") || jen.kids[1];
    let x = leftPad;
    if (popCol) { placeColumn(popCol, x, x + popW); x += popW + gapC; }
    if (granny) { placeColumn(granny, x, x + colW); x += colW + gapC; }
    if (papaw) { placeColumn(papaw, x, x + colW); x += colW + gapC; }
    if (nana) { placeColumn(nana, x, x + colW); }
    mike.kids.forEach((k) => { if (k !== popCol && k !== granny) placeColumn(k, leftPad, leftPad + popW); });
    jen.kids.forEach((k) => { if (k !== papaw && k !== nana) placeColumn(k, leftPad, leftPad + colW); });
    if (mike.kids.length) mike.x = (mike.kids[0].x + mike.kids[mike.kids.length - 1].x) / 2;
    else mike.x = leftPad + popW / 2;
    mike.y = yFor(1);
    if (jen.kids.length) jen.x = (jen.kids[0].x + jen.kids[jen.kids.length - 1].x) / 2;
    else jen.x = x;
    jen.y = yFor(1);

    const nodes = collect(mike, []).concat(collect(jen, []));
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const n of nodes) {
      minX = Math.min(minX, n.x);
      maxX = Math.max(maxX, n.x);
      minY = Math.min(minY, n.y);
      maxY = Math.max(maxY, n.y);
    }
    const cx = (mike.x + jen.x) / 2;
    const subjectY = 118;
    maxY = Math.max(maxY, subjectY + 150);
    minY -= 30;
    minX -= 80;
    maxX += 80;

    const parts = [];
    function links(node) {
      for (const k of node.kids) {
        parts.push('<path class="asc-link" d="' + curve(k.x, k.y, node.x, node.y) + '" stroke="' + (k.gen >= 2 ? k.color : "#B7B2A8") + '" />');
        links(k);
      }
    }
    links(mike);
    links(jen);
    // parents to subject junction
    const jy = subjectY - 18;
    parts.push('<path class="asc-link" d="' + curve(mike.x, mike.y, cx, jy) + '" stroke="#C8C3B8" />');
    parts.push('<path class="asc-link" d="' + curve(jen.x, jen.y, cx, jy) + '" stroke="#C8C3B8" />');
    parts.push('<path class="asc-link" d="M' + cx + " " + jy + " L" + cx + " " + (subjectY - 8) + '" stroke="#C8C3B8" />');

    // Pop divider between biological and raising lines
    const pop = mike.kids.find((k) => k.id === "p-steve-wagner");
    if (pop && pop.kids.length >= 3) {
      const bio = pop.kids.filter((k) => k.id === "p-lawrence-january" || k.id === "p-sallady-mother");
      const raised = pop.kids.filter((k) => k.id === "p-alfred-george-wagner" || k.id === "p-virginia-boyer-wagner");
      if (bio.length && raised.length) {
        const bx = Math.max(...bio.map((k) => k.x));
        const rx = Math.min(...raised.map((k) => k.x));
        const dx = (bx + rx) / 2;
        const top = Math.min(...pop.kids.map((k) => k.y)) - 8;
        parts.push('<line class="asc-divider" x1="' + dx + '" y1="' + (pop.y - 10) + '" x2="' + dx + '" y2="' + top + '" />');
      }
    }

    function dotR(n) {
      if (n.gen <= 1) return 4.2;
      if (n.gen === 2) return 4.6;
      if (n.gen < 6) return 3.1;
      if (n.gen < 12) return 2.3;
      return 1.7;
    }

    for (const n of nodes) {
      const r = dotR(n);
      const fill = n.gen >= 2 ? n.color : (n.gen === 1 ? "#3A3834" : COLORS.ink);
      parts.push('<circle class="asc-dot" data-person="' + esc(n.id) + '" cx="' + n.x + '" cy="' + n.y + '" r="' + r + '" fill="' + fill + '" />');
      parts.push('<circle class="asc-hit" data-person="' + esc(n.id) + '" cx="' + n.x + '" cy="' + n.y + '" r="11" fill="transparent" />');
      if (n.gen === 1 || n.gen === 2) {
        const narrowLabel = (root.querySelector("#ascent-svg").clientWidth || 1200) < 700;
        let label = n.gen === 2 ? displayGp(n) : shortName(n.p);
        if (narrowLabel && n.gen === 2 && GP[n.id]) label = GP[n.id].label;
        if (narrowLabel && n.id === "p-jennifer-haas") label = "Jennifer Wagner";
        if (narrowLabel && n.id === "p-mike-wagner") label = "Mike Wagner";
        const y = years(n.p);
        const ly = n.y + 18;
        parts.push('<text class="asc-name' + (n.gen === 2 ? " asc-gp" : "") + '" data-person="' + esc(n.id) + '" x="' + n.x + '" y="' + ly + '" text-anchor="middle">' + esc(label) + "</text>");
        if (y) parts.push('<text class="asc-years" x="' + n.x + '" y="' + (ly + 15) + '" text-anchor="middle">' + esc(y) + "</text>");
        if (n.gen === 2 && GP[n.id]) {
          parts.push('<text class="asc-role" x="' + n.x + '" y="' + (n.y - 12) + '" text-anchor="middle" fill="' + n.color + '">' + esc(GP[n.id].label) + "</text>");
        }
      }
    }

    // subject
    parts.push('<circle class="asc-dot" cx="' + (cx - 7) + '" cy="' + subjectY + '" r="4.4" fill="#1C1C1A" data-person="p-luke-wagner" />');
    parts.push('<circle class="asc-dot" cx="' + (cx + 7) + '" cy="' + subjectY + '" r="4.4" fill="#1C1C1A" data-person="p-nate-wagner" />');
    parts.push('<circle class="asc-hit" cx="' + cx + '" cy="' + subjectY + '" r="16" fill="transparent" data-person="p-luke-wagner" />');

    const nameY = subjectY + 42;
    parts.push('<text class="asc-hero" x="' + cx + '" y="' + nameY + '" text-anchor="middle">Luke &amp; Nate Wagner</text>');
    parts.push('<text class="asc-partner" data-person="p-brynna-hale" x="' + (cx - 118) + '" y="' + (nameY + 26) + '" text-anchor="middle">Brynna Hale</text>');
    parts.push('<text class="asc-partner" data-person="p-meredith-hilgefort" x="' + (cx + 118) + '" y="' + (nameY + 26) + '" text-anchor="middle">Meredith Hilgefort</text>');
    parts.push('<text class="asc-sub" x="' + cx + '" y="' + (nameY + 52) + '" text-anchor="middle">Brothers, sons of Mike and Jennifer (Haas) Wagner of Jasper, Indiana.</text>');
    parts.push('<text class="asc-life" data-life="1" x="' + cx + '" y="' + (nameY + 78) + '" text-anchor="middle">Life &amp; stories</text>');

    const w = maxX - minX;
    const h = maxY - minY;
    root._bounds = { minX, minY, w, h, cx, subjectY, nameY };
        root.querySelector("#ascent-world").innerHTML = parts.join("");
    root._world = { minX, minY, w, h };
  }

  function applyTransform() {
    const g = root.querySelector("#ascent-world");
    g.setAttribute("transform", "translate(" + view.x + " " + view.y + ") scale(" + view.k + ")");
  }

  function fit() {
    const svg = root.querySelector("#ascent-svg");
    const rect = svg.getBoundingClientRect();
    const b = root._world;
    if (!b || !rect.width) return;
    const padTop = 10;
    const padBot = 64;
    const sx = (rect.width - 28) / b.w;
    const sy = (rect.height - padTop - padBot) / b.h;
    // Prefer a readable lower tree. If the full depth would shrink labels too far,
    // scale to width and let the oldest generations sit above, reached by scrolling up.
    let k = Math.min(sx, sy);
    if (k < sx * 0.92 && sx > k) k = Math.min(sx, Math.max(k, rect.width < 700 ? 0.62 : 0.84));
    if (k > sx) k = sx;
    view.k = k;
    view.x = (rect.width - b.w * k) / 2 - b.minX * k;
    const drawnH = b.h * k;
    const availH = rect.height - padTop - padBot;
    if (drawnH <= availH) view.y = padTop + (availH - drawnH) / 2 - b.minY * k;
    else view.y = (rect.height - padBot) - (b.minY + b.h) * k;
    // SVG uses viewBox, so user units == viewBox units if we don't use CSS transform.
    // We'll transform in viewBox space by mapping screen later. Simpler: use pixel coords via viewBox matching size.
    fitted = true;
    applyTransform();
  }

  function syncViewBox() {
    const svg = root.querySelector("#ascent-svg");
    const rect = svg.getBoundingClientRect();
    svg.setAttribute("viewBox", "0 0 " + Math.max(1, rect.width) + " " + Math.max(1, rect.height));
  }

  function ensureDom() {
    if (built) return;
    root = document.createElement("section");
    root.id = "ascent-view";
    root.setAttribute("aria-label", "Family tree");
    root.innerHTML = '<svg id="ascent-svg" xmlns="http://www.w3.org/2000/svg"><g id="ascent-world"></g></svg>'
      + '<div class="asc-legend" aria-hidden="true">'
      + '<span><i style="background:' + COLORS.pop + '"></i>Pop · Wagner</span>'
      + '<span><i style="background:' + COLORS.granny + '"></i>Granny · Brittain</span>'
      + '<span><i style="background:' + COLORS.papaw + '"></i>Papaw · Haas</span>'
      + '<span><i style="background:' + COLORS.nana + '"></i>Nana · Wibbels</span>'
      + '</div>'
      + '<div class="asc-hint">Tap a name, or scroll up, to go back in time</div>';
    document.getElementById("app").appendChild(root);
    bindCanvas();
    built = true;
  }

  function clientToLocal(ev) {
    const svg = root.querySelector("#ascent-svg");
    const r = svg.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  function zoomAt(px, py, factor) {
    const nk = Math.min(8, Math.max(0.35, view.k * factor));
    const real = nk / view.k;
    view.x = px - (px - view.x) * real;
    view.y = py - (py - view.y) * real;
    view.k = nk;
    applyTransform();
  }

  function bindCanvas() {
    const svg = root.querySelector("#ascent-svg");
    svg.addEventListener("wheel", (e) => {
      e.preventDefault();
      const p = clientToLocal(e);
      const factor = e.deltaY < 0 ? 1.08 : 1 / 1.08;
      // scroll up (negative delta) zooms? "scroll up to go back in time" means pan upward into ancestors.
      // Use wheel to pan vertically so scrolling explores generations, and ctrl/pinch zooms.
      if (e.ctrlKey || e.metaKey) zoomAt(p.x, p.y, factor);
      else {
        view.y -= e.deltaY * 0.9;
        view.x -= e.deltaX * 0.9;
        applyTransform();
      }
    }, { passive: false });

    svg.addEventListener("pointerdown", (e) => {
      svg.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false, target: e.target };
      } else if (pointers.size === 2) {
        const pts = [...pointers.values()];
        const dx = pts[0].x - pts[1].x, dy = pts[0].y - pts[1].y;
        pinch = { dist: Math.hypot(dx, dy), k: view.k };
        drag = null;
      }
    });
    svg.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2 && pinch) {
        const pts = [...pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const mid = clientToLocal({ clientX: (pts[0].x + pts[1].x) / 2, clientY: (pts[0].y + pts[1].y) / 2 });
        const nk = Math.min(8, Math.max(0.35, pinch.k * (dist / Math.max(1, pinch.dist))));
        zoomAt(mid.x, mid.y, nk / view.k);
        return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      view.x = drag.vx + dx;
      view.y = drag.vy + dy;
      applyTransform();
    });
    function endPointer(e) {
      const wasDrag = drag;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (wasDrag && !wasDrag.moved && pointers.size === 0) {
        const t = wasDrag.target;
        if (t && t.dataset && t.dataset.life) archive.openPerson("p-luke-wagner", "story");
        else if (t && t.dataset && t.dataset.person) archive.openPerson(t.dataset.person, "story");
      }
      if (pointers.size === 0) drag = null;
    }
    svg.addEventListener("pointerup", endPointer);
    svg.addEventListener("pointercancel", (e) => { pointers.delete(e.pointerId); drag = null; pinch = null; });
  }

  function setNavActive(which) {
    document.querySelectorAll("#gallery-nav [data-gnav]").forEach((b) => {
      b.classList.toggle("active", b.dataset.gnav === which);
    });
  }

  function showTree() {
    mode = "tree";
    document.body.classList.add("gallery-on-tree");
    document.body.classList.remove("gallery-on-wheel");
    ensureDom();
    root.hidden = false;
    setNavActive("tree");
    requestAnimationFrame(() => {
      syncViewBox();
      if (!root._world) renderSvg();
      fit();
    });
  }

  function hideTree() {
    if (root) root.hidden = true;
    document.body.classList.remove("gallery-on-tree");
  }

  function showWheel() {
    mode = "wheel";
    hideTree();
    document.body.classList.add("gallery-on-wheel");
    const btn = document.querySelector('#view-switcher [data-view="tree"]');
    if (btn) btn.click();
    const fan = document.querySelector('[data-layout="fan"]');
    if (fan && archive.state.treeLayout !== "fan") fan.click();
    setNavActive("wheel");
  }

  function goView(viewName, nav) {
    hideTree();
    document.body.classList.remove("gallery-on-wheel");
    const btn = document.querySelector('#view-switcher [data-view="' + viewName + '"]');
    if (btn) btn.click();
    setNavActive(nav);
  }

  function buildNav() {
    const bar = document.querySelector(".topbar-inner");
    if (!bar || document.getElementById("gallery-nav")) return;
    const nav = document.createElement("nav");
    nav.id = "gallery-nav";
    nav.setAttribute("aria-label", "Archive views");
    nav.innerHTML = [
      ["tree", "Tree"],
      ["wheel", "360°"],
      ["stories", "Stories"],
      ["places", "Places"],
      ["search", "Search"],
    ].map(([id, label]) => '<button type="button" data-gnav="' + id + '">' + label + "</button>").join("");
    const right = bar.querySelector(".topbar-right");
    bar.insertBefore(nav, right);
    nav.addEventListener("click", (e) => {
      const b = e.target.closest("[data-gnav]");
      if (!b) return;
      const id = b.dataset.gnav;
      if (id === "tree") {
        const t = document.querySelector('#view-switcher [data-view="tree"]');
        if (archive.state.view !== "tree" && t) t.click();
        showTree();
      } else if (id === "wheel") showWheel();
      else if (id === "stories") goView("chronicle", "stories");
      else if (id === "places") goView("places", "places");
      else if (id === "search") {
        document.getElementById("search-btn").click();
        setNavActive("search");
      }
    });

    const label = document.getElementById("branch-btn-label");
    if (label) label.textContent = "Wagner Family Archive";

    // Keep Artifacts and Book reachable from About.
    const about = document.getElementById("about-content");
    document.getElementById("about-btn")?.addEventListener("click", () => {
      setTimeout(() => {
        const host = document.getElementById("about-content");
        if (!host || host.querySelector(".gallery-more")) return;
        const more = document.createElement("div");
        more.className = "gallery-more";
        more.innerHTML = '<button type="button" data-more="artifacts">Artifacts</button><button type="button" data-more="summary">Book</button>';
        host.appendChild(more);
        more.addEventListener("click", (ev) => {
          const b = ev.target.closest("[data-more]");
          if (!b) return;
          document.getElementById("about-modal").setAttribute("aria-hidden", "true");
          goView(b.dataset.more, "");
        });
      }, 30);
    });
  }

  function watchSearchClose() {
    const modal = document.getElementById("search-modal");
    const obs = new MutationObserver(() => {
      if (modal.getAttribute("aria-hidden") !== "false") {
        const active = document.querySelector("#gallery-nav .active");
        if (active && active.dataset.gnav === "search") {
          if (mode === "tree" && !root?.hidden) setNavActive("tree");
          else if (document.body.classList.contains("gallery-on-wheel")) setNavActive("wheel");
          else if (archive.state.view === "chronicle") setNavActive("stories");
          else if (archive.state.view === "places") setNavActive("places");
          else setNavActive("tree");
        }
      }
    });
    obs.observe(modal, { attributes: true, attributeFilter: ["aria-hidden"] });
  }

  function boot() {
    archive = window.__archive;
    if (!archive || !archive.state || !archive.state.data) {
      setTimeout(boot, 40);
      return;
    }
    document.body.classList.add("gallery-v41");
    buildNav();
    watchSearchClose();
    showTree();
    window.addEventListener("resize", () => {
      if (mode === "tree" && root && !root.hidden) {
        syncViewBox();
        fit();
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
