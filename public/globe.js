// v33: MapLibre GL JS v5 native 3D globe for Places + Featured Migration Pathways with Timelines & Proof-Strength Arcs.
// Low zoom shows a real WebGL globe; pinch-zoom continues seamlessly to county/town/street level (maxZoom 16).

const MIN_GLOBE_ZOOM = 0.8;
const MAX_GLOBE_ZOOM = 16;

export const GLOBE_PRESETS = {
  atlantic: { lon: -38, lat: 41, zoom: 2.6 },
  europe:   { lon: 4.2, lat: 50.6, zoom: 3.6 },
  indiana:  { lon: -86.93, lat: 38.40, zoom: 9.2 },
  all:      { lon: -38, lat: 32, zoom: 2.2 },
};

// Curated migration pathways with chronological stops, key ancestors, significance, and per-leg proof strength
// proof on waypoint[i] describes the leg arriving from waypoint[i-1] -> waypoint[i]:
//   "documented" (solid) | "thinBridge" (dashed amber) | "family" (soft dotted)
export const MIGRATION_PATHWAYS = [
  {
    id: "haas",
    label: "Baden & Hesse → Dubois",
    title: "Baden, Hesse & Bavaria → Dubois County, IN",
    era: "1751–1860s",
    summary: "Haas, Jerger, Herbig & Wibbels Catholic settlement of Jasper, Celestine & St. Anthony",
    color: "#4F7A5D",
    view: { lon: -38, lat: 44, zoom: 2.0 },
    waypoints: [
      {
        name: "Istergiesel / Fulda, Hesse",
        year: "1751–1840s",
        lat: 50.5256,
        lng: 9.6131,
        zoom: 5.85,
        placeId: "pl-istergiesel-hesse",
        ancestors: "Haas & Hochgesang families",
        significance: "Parish registers in the Fulda diocese anchor the Haas & Hochgesang lines before emigration.",
        proof: "documented",
      },
      {
        name: "Vimbuch & Kuppenheim, Baden",
        year: "1808–1848",
        lat: 48.7231,
        lng: 8.1119,
        zoom: 7.4,
        placeId: "pl-vimbuch-baden",
        ancestors: "Jerger, Herbig & Stemmle families",
        significance: "Rhine-valley villages in Baden where Jerger, Herbig, and Stemmle families departed for Indiana.",
        proof: "documented",
      },
      {
        name: "Jasper, Dubois County, IN",
        year: "1848–1855",
        lat: 38.3914,
        lng: -86.9311,
        zoom: 9.5,
        placeId: "pl-jasper",
        ancestors: "Anthony Haas, Alois 'Ollie' Haas & Larry 'Papaw' Haas",
        significance: "St. Joseph Catholic Parish and Fairview Cemetery anchor six generations of Haas & Wagner life.",
        proof: "documented",
      },
      {
        name: "Celestine & St. Anthony, IN",
        year: "1850s–1940",
        lat: 38.3792,
        lng: -86.7747,
        zoom: 10.0,
        placeId: "pl-celestine",
        ancestors: "John G. Wibbels, Otillie Hochgesang & Pat 'Nana' Haas",
        significance: "St. Peter Celestine and St. Anthony of Padua parishes where Nana Pat (Wibbels) Haas was born in 1940.",
        proof: "documented",
      },
    ],
  },
  {
    id: "virginia-frontier",
    label: "VA & Carolinas → IN & IL",
    title: "Virginia & Carolinas → Southern Indiana & Illinois",
    era: "1750s–1950",
    summary: "Boger, Brenton, Brittain & Hale frontier crossings into Kentucky, Pike/Dubois & Illinois",
    color: "#B37A32",
    view: { lon: -82.5, lat: 37.2, zoom: 4.5 },
    waypoints: [
      {
        name: "Rowan County, NC & Lancaster, PA",
        year: "1750s–1810s",
        lat: 35.6399,
        lng: -80.5256,
        zoom: 6.5,
        placeId: "pl-rowan-co-nc",
        ancestors: "Boger & Fortineaux families",
        significance: "Palatine settlers moved south down the Great Wagon Road into piedmont North Carolina.",
        proof: "documented",
      },
      {
        name: "Blue Licks, Kentucky",
        year: "1782",
        lat: 38.4317,
        lng: -83.9977,
        zoom: 7.5,
        placeId: "pl-blue-licks-ky",
        ancestors: "Col. James Scott Brenton Sr.",
        significance: "Fell alongside Daniel Boone in the Battle of Blue Licks — the last battle of the American Revolution.",
        proof: "documented",
      },
      {
        name: "Petersburg & Boone Twp., IN",
        year: "1817–1950",
        lat: 38.4917,
        lng: -87.2786,
        zoom: 9.2,
        placeId: "pl-petersburg-in",
        ancestors: "Peter Brenton Sr., SGT Glen Brittain & Betty Boger",
        significance: "Peter Brenton Sr. founded Petersburg; Glen & Betty farmed Boone Twp. on the 1950 U.S. Census.",
        proof: "documented",
      },
      {
        name: "Southern Illinois (Hale & Jones)",
        year: "1880s–1960s",
        lat: 38.90,
        lng: -88.95,
        zoom: 7.0,
        placeId: "pl-centralia-il",
        ancestors: "Melvin 'Dick' Hale, Donna & Bob Jones",
        significance: "Brynna's Illinois heartland — primary census & grave records for Hale, with family-memory oral history on the Jones branch.",
        proof: "family",
        bridgeNote: "Family memory link on Bob Jones's earlier origins (no primary vital record located yet).",
      },
    ],
  },
  {
    id: "atlantic-medieval",
    label: "Atlantic → Medieval Europe",
    title: "Colonial Atlantic Crossing → Medieval Europe",
    era: "748–1900s",
    summary: "Jasper & Virginia → 1600s Atlantic gateway bridge → Pembroke & Aachen",
    color: "#8B5E3C",
    view: { lon: -35, lat: 45, zoom: 1.9 },
    waypoints: [
      {
        name: "Jasper & Shelby County, TX",
        year: "1850s–Present",
        lat: 38.3914,
        lng: -86.9311,
        zoom: 6.5,
        placeId: "pl-jasper",
        ancestors: "Luke Wagner, Steve 'Pop' Wagner & Lawrence January",
        significance: "Primary census, military, and vital records solidly document the January & Samford lines into Texas and Indiana.",
        proof: "documented",
      },
      {
        name: "Northern Neck, Colonial Virginia",
        year: "1650s–1760s",
        lat: 37.93,
        lng: -76.75,
        zoom: 6.5,
        placeId: "pl-virginia-colony",
        ancestors: "William Keene Samford & Elkanah Samford",
        significance: "Westmoreland & Richmond County tithables and wills document the Virginia Samford planters.",
        proof: "documented",
      },
      {
        name: "England & Wales (Pembroke)",
        year: "1146–1620s",
        lat: 51.674,
        lng: -4.916,
        zoom: 5.8,
        placeId: "pl-pembroke-wales",
        ancestors: "William Marshal (1st Earl of Pembroke) & Holcroft gentry",
        significance: "Compiled pedigree crosses the 1600s Atlantic into English gentry and William Marshal, regent of England.",
        proof: "thinBridge",
        bridgeNote: "Thin gateway bridge: primary transatlantic record linking colonial VA Samford/Holcroft to English gentry is not yet proven.",
      },
      {
        name: "Aachen & Frankish Empire",
        year: "748–814 AD",
        lat: 50.7753,
        lng: 6.0839,
        zoom: 5.5,
        placeId: "pl-aachen",
        ancestors: "Charlemagne & Charles Martel",
        significance: "Once in chronicled Norman/Anglo-French nobility, royal charters trace cleanly back to Charlemagne.",
        proof: "documented",
      },
    ],
  },
  {
    id: "convergence",
    label: "Luke ↔ Brynna (1051)",
    title: "Luke ↔ Brynna Convergence: King Henry I & Anne of Kiev",
    era: "1051–Present",
    summary: "31st cousins, 4× removed — two American lines meeting at the 1051 royal wedding in Reims",
    color: "#7B4F7E",
    view: { lon: -36, lat: 45, zoom: 1.9 },
    waypoints: [
      {
        name: "Jasper, IN (Luke's Line)",
        year: "Present",
        lat: 38.3914,
        lng: -86.9311,
        zoom: 6.8,
        placeId: "pl-jasper",
        ancestors: "Luke Wagner → Steve 'Pop' Wagner → Lawrence January",
        significance: "36 generations up through the January & Samford line of Texas and Virginia.",
        proof: "documented",
      },
      {
        name: "Colonial Virginia Gateways",
        year: "1630s–1740s",
        lat: 37.55,
        lng: -77.45,
        zoom: 6.2,
        placeId: "pl-virginia-colony",
        ancestors: "Samford (Luke) & Pollard (Brynna)",
        significance: "Both Luke's Samford line and Brynna's Pollard line pass through colonial Virginia county records.",
        proof: "documented",
      },
      {
        name: "England & Normandy",
        year: "1066–1550s",
        lat: 51.507,
        lng: -0.128,
        zoom: 5.4,
        placeId: "pl-london-uk",
        ancestors: "William the Conqueror (Brynna) & Beaumont / Clare (Luke)",
        significance: "Compiled colonial-to-English gateway bridges connect both lines into Anglo-Norman baronial charters.",
        proof: "thinBridge",
        bridgeNote: "Thin gateway bridges on both sides (Samford/Holcroft & Pollard) where primary 1600s transatlantic proof is still thin.",
      },
      {
        name: "Reims & Paris, France",
        year: "1051 AD",
        lat: 49.2583,
        lng: 4.0317,
        zoom: 5.8,
        placeId: "pl-paris-france",
        ancestors: "King Henry I of France & Queen Anne of Kiev",
        significance: "Closest shared ancestors of Luke & Brynna (married May 19, 1051 at Reims Cathedral), with 81 shared medieval ancestors above them.",
        proof: "documented",
      },
    ],
  },
  {
    id: "jasper-legacy",
    label: "Alles & Wagner Legacy",
    title: "Alles Brothers & George P. Wagner — Jasper Legacy",
    era: "1792–1934",
    summary: "Palatinate & Baden → Ferdinand & Celestine → Jasper Desk Co. & Jasper's 1st Mayor",
    color: "#C4914D",
    view: { lon: -38, lat: 44, zoom: 2.0 },
    waypoints: [
      {
        name: "Palatinate & Baden, Germany",
        year: "1792–1840s",
        lat: 49.4875,
        lng: 8.4660,
        zoom: 6.5,
        placeId: "pl-mannheim-palatinate",
        ancestors: "Jakob F. Alles II & Phillip Jacob Wagner",
        significance: "German craftsmen and farmers who carried woodworking and trade skills to southern Indiana.",
        proof: "documented",
      },
      {
        name: "Ferdinand & Celestine, IN",
        year: "1840s–1880",
        lat: 38.2242,
        lng: -86.8617,
        zoom: 9.8,
        placeId: "pl-ferdinand-in",
        ancestors: "Ludwig & Josephine Wagner; Catharine (Alles) Miller",
        significance: "1880 Ferdinand Township census records Ludwig Wagner's 8 children, including future mayor George P. Wagner.",
        proof: "documented",
      },
      {
        name: "Jasper, IN (Courthouse Square)",
        year: "1860–1934",
        lat: 38.3914,
        lng: -86.9311,
        zoom: 11.2,
        placeId: "pl-jasper",
        ancestors: "Jacob Alles III (Jasper Desk) & George P. Wagner (1st Mayor)",
        significance: "Alles Brothers founded Jasper Desk (1876) and patented rolltop designs; George P. Wagner served as Jasper's first Mayor (1915–1934).",
        proof: "documented",
      },
      {
        name: "Mount Vernon, Posey County, IN",
        year: "1893–1899",
        lat: 37.9323,
        lng: -87.8950,
        zoom: 9.0,
        placeId: "pl-mount-vernon-in",
        ancestors: "Joseph W. Alles (Alles Brothers Furniture)",
        significance: "Ohio River retail expansion of Alles Brothers Furniture Co., extending into Henderson, Kentucky.",
        proof: "documented",
      },
    ],
  },
  {
    id: "brittain",
    label: "Granny's Brittain Line",
    title: "Glenda “Granny” Wagner — England to Pike & Dubois",
    era: "1584–1830s",
    summary: "England → Southampton, NY (1640) → Fairfield, NJ → Petersburg, IN",
    color: "#577696",
    view: { lon: -42, lat: 45, zoom: 2.0 },
    waypoints: [
      {
        name: "Marsh Gibbon & Bromsgrove, England",
        year: "1584–1639",
        lat: 51.8942,
        lng: -1.0531,
        zoom: 6.8,
        placeId: "pl-marsh-gibbon-uk",
        ancestors: "Edward Howell & Brittain forebears",
        significance: "Buckinghamshire parish records document Edward Howell before he sold his manor to sail for New England.",
        proof: "documented",
      },
      {
        name: "Southampton, Long Island, NY",
        year: "1640",
        lat: 40.8843,
        lng: -72.3895,
        zoom: 7.5,
        placeId: "pl-southampton-ny",
        ancestors: "Edward Howell (Founder of Southampton)",
        significance: "First English settlement in New York; early colonial-to-English link for Brittain remains a thin compiled bridge.",
        proof: "thinBridge",
        bridgeNote: "Edward Howell's crossing is well documented; the parallel early Brittain colonial link is compiled.",
      },
      {
        name: "Fairfield, Cumberland Co., NJ",
        year: "1690s–1750s",
        lat: 39.3737,
        lng: -75.2074,
        zoom: 7.8,
        placeId: "pl-fairfield-nj",
        ancestors: "Howell & Brittain families",
        significance: "Presbyterian church and Cohansey land deeds anchor the southern New Jersey generations.",
        proof: "documented",
      },
      {
        name: "Petersburg, Pike Co., IN",
        year: "1820s–2017",
        lat: 38.4917,
        lng: -87.2786,
        zoom: 9.2,
        placeId: "pl-petersburg-in",
        ancestors: "Earl Brittain, SGT Glen Brittain & Glenda 'Granny' Wagner",
        significance: "Two centuries in Pike and Dubois Counties culminating in Granny Glenda's generation.",
        proof: "documented",
      },
    ],
  },
];

let mapLibrePromise = null;
function loadMapLibre() {
  if (window.maplibregl) return Promise.resolve(window.maplibregl);
  if (mapLibrePromise) return mapLibrePromise;
  mapLibrePromise = new Promise((resolve, reject) => {
    if (!document.getElementById("maplibre-gl-css")) {
      const link = document.createElement("link");
      link.id = "maplibre-gl-css";
      link.rel = "stylesheet";
      link.href = "/vendor/maplibre-gl.css?v=41";
      document.head.appendChild(link);
    }
    const script = document.createElement("script");
    script.src = "/vendor/maplibre-gl.js?v=41";
    script.async = true;
    script.onload = () => (window.maplibregl ? resolve(window.maplibregl) : reject(new Error("MapLibre failed to initialize")));
    script.onerror = () => reject(new Error("Failed to load MapLibre GL JS"));
    document.head.appendChild(script);
  });
  return mapLibrePromise;
}

// Spherical great-circle interpolation between two [lng, lat] points
function greatCircle(a, b, n = 64) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const lat1 = toRad(a[1]), lon1 = toRad(a[0]);
  const lat2 = toRad(b[1]), lon2 = toRad(b[0]);
  const x1 = Math.cos(lat1) * Math.cos(lon1), y1 = Math.cos(lat1) * Math.sin(lon1), z1 = Math.sin(lat1);
  const x2 = Math.cos(lat2) * Math.cos(lon2), y2 = Math.cos(lat2) * Math.sin(lon2), z2 = Math.sin(lat2);
  const dot = Math.max(-1, Math.min(1, x1 * x2 + y1 * y2 + z1 * z2));
  const omega = Math.acos(dot);
  if (omega < 1e-4) return [a, b];
  const sinO = Math.sin(omega);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const k1 = Math.sin((1 - t) * omega) / sinO;
    const k2 = Math.sin(t * omega) / sinO;
    const x = k1 * x1 + k2 * x2;
    const y = k1 * y1 + k2 * y2;
    const z = k1 * z1 + k2 * z2;
    const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)));
    const lon = toDeg(Math.atan2(y, x));
    pts.push([lon, lat]);
  }
  return pts;
}

/** Earliest year in a waypoint year label ("1751–1840s", "1051 AD", "Present"). */
export function parsePathwayYear(yearStr) {
  const s = String(yearStr || "").trim();
  if (!s) return 0;
  if (/present/i.test(s)) return 2100;
  const nums = [...s.matchAll(/(\d{3,4})/g)].map((m) => parseInt(m[1], 10));
  if (!nums.length) return 0;
  return Math.min(...nums);
}

/** Stable chronological stop order for journey playback (earliest → latest). */
export function chronologicalWaypoints(waypoints) {
  return (waypoints || [])
    .map((wp, i) => ({ wp, i, y: parsePathwayYear(wp.year) }))
    .sort((a, b) => a.y - b.y || a.i - b.i)
    .map((row) => row.wp);
}

function buildPathwayGeom(pw) {
  const waypoints = chronologicalWaypoints(pw.waypoints);
  const fullCoords = [];
  const segments = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const seg = greatCircle([a.lng, a.lat], [b.lng, b.lat], 64);
    segments.push({
      // 0-based: segment i runs from waypoint[i] → waypoint[i+1] (matches activeStopIndex while traveling).
      index: i,
      from: a,
      to: b,
      proof: b.proof || "documented",
      coords: seg,
    });
    // Pin endpoints exactly to waypoint coordinates so the traveler never drifts off the drawn route.
    if (seg.length) {
      seg[0] = [a.lng, a.lat];
      seg[seg.length - 1] = [b.lng, b.lat];
    }
    if (i > 0) seg.slice(1).forEach((pt) => fullCoords.push(pt));
    else seg.forEach((pt) => fullCoords.push(pt));
  }
  const eraStart = waypoints.length ? parsePathwayYear(waypoints[0].year) : 0;
  const eraEnd = waypoints.length ? parsePathwayYear(waypoints[waypoints.length - 1].year) : 0;
  return {
    ...pw,
    waypoints,
    fullCoords,
    segments,
    chronoEra: eraStart && eraEnd ? (eraStart === eraEnd ? String(eraStart) : eraStart + "–" + (eraEnd >= 2100 ? "Present" : eraEnd)) : pw.era,
  };
}

// Precompute chronological routes (earliest stop first) for every curated pathway
const PATHWAY_GEOMS = MIGRATION_PATHWAYS.map(buildPathwayGeom);

export function getPathwayById(id) {
  return PATHWAY_GEOMS.find((p) => p.id === id) || null;
}

export function listPathways() {
  return PATHWAY_GEOMS.map((p) => ({
    id: p.id,
    label: p.label,
    title: p.title,
    era: p.chronoEra || p.era,
    color: p.color,
    stopCount: p.waypoints.length,
  }));
}

export function createArchivalGlobe(host, opts) {
  host.innerHTML = "";
  const container = document.createElement("div");
  container.className = "maplibre-globe-el globe-maplibre"; // v40: globe-maplibre gives the MapLibre container its full height
  host.appendChild(container);

  const initial = GLOBE_PRESETS.atlantic;
  const markers = [];
  const waypointMarkers = [];
  let map = null;
  let maplibreglRef = null;
  let ro = null;
  let destroyed = false;
  let mapLoaded = false;
  let pathwaysEnabled = Boolean(opts.initialPathwaysEnabled);
  let activePathwayId = opts.initialPathwayId && opts.initialPathwayId !== "all"
    ? opts.initialPathwayId
    : (PATHWAY_GEOMS[0]?.id || "haas");
  let activeStopIndex = typeof opts.initialStopIndex === "number" ? opts.initialStopIndex : 0;
  let pulseRaf = null;
  let travelerMarker = null;
  let journeyRaf = null;
  let journeyPlaying = false;
  let journeyLegStart = 0;
  let journeyMode = "dwell"; // dwell | travel
  let journeyPad = { top: 72, bottom: 150, left: 14, right: 14 };
  let cameraEpoch = 0;
  let settleTimer = null;
  let settleIdleHandler = null;
  let pauseSnapshot = null; // { mode, stopIndex, legElapsed, pathwayId }
  let journeyFinished = false;
  let userCameraHold = false;
  let waypointMarkersPwId = null;
  const LEG_MS = 3200;
  const DWELL_MS = 1100;

  function bumpCameraEpoch() {
    cameraEpoch += 1;
    if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; }
    if (settleIdleHandler && map) {
      try { map.off("idle", settleIdleHandler); } catch (_) {}
      settleIdleHandler = null;
    }
    return cameraEpoch;
  }

  /** Hard-stop playback and clear resume state (pathway change / scrub / replay). */
  function resetJourneyPlayback() {
    journeyPlaying = false;
    stopJourneyLoop();
    pauseSnapshot = null;
    journeyFinished = false;
    userCameraHold = false;
  }

  function easeInOutCubic(t) {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function legSpanDeg(from, to) {
    if (!from || !to) return 0;
    const dLon = Math.abs(to.lng - from.lng);
    const dLat = Math.abs(to.lat - from.lat);
    return Math.sqrt(dLon * dLon + dLat * dLat);
  }

  function travelZoom(from, to, t) {
    const z0 = from.zoom || 6.2;
    const z1 = to.zoom || 6.2;
    const span = legSpanDeg(from, to);
    // Pull out on long / ocean legs so the map doesn't race past at high zoom.
    const pull = span > 18 ? Math.min(3.4, 0.7 + span / 20) : span > 6 ? 0.65 : 0.22;
    const mid = Math.max(MIN_GLOBE_ZOOM + 0.15, Math.min(z0, z1) - pull);
    const along = z0 + (z1 - z0) * t;
    // Smooth sin dip: mid zoom at t=0.5, exact endpoints at 0/1 (no kink).
    const dip = Math.sin(Math.PI * Math.max(0, Math.min(1, t)));
    return along + (mid - along) * dip;
  }

  function legDurationMs(from, to) {
    const span = legSpanDeg(from, to);
    if (span > 40) return Math.min(7800, LEG_MS + span * 55);
    if (span > 18) return Math.min(6400, LEG_MS + span * 42);
    if (span > 6) return LEG_MS + span * 28;
    return LEG_MS;
  }

  function scheduleFirstStopSettle(pw, stop, { jump = true } = {}) {
    if (!map || !pw || !stop) return;
    const epoch = cameraEpoch;
    const run = () => {
      if (destroyed || !map || epoch !== cameraEpoch) return;
      if (activePathwayId !== pw.id || journeyPlaying) return;
      if (activeStopIndex !== 0 || journeyMode !== "dwell") return;
      moveTraveler(stop.lng, stop.lat, pw.color);
      // Only jump when we did not already start a smooth fly — otherwise we'd cancel it.
      if (jump) cameraTo(stop.lng, stop.lat, stop.zoom || 5.85, 0);
      try { map.triggerRepaint(); } catch (_) {}
    };
    if (jump) run();
    settleIdleHandler = () => run();
    map.once("idle", settleIdleHandler);
    settleTimer = setTimeout(() => run(), jump ? 700 : 900);
  }

  function readPadding() {
    const pad = opts.getCameraPadding?.();
    if (pad && typeof pad === "object") {
      journeyPad = {
        top: Math.max(0, Number(pad.top) || 0),
        bottom: Math.max(0, Number(pad.bottom) || 0),
        left: Math.max(0, Number(pad.left) || 0),
        right: Math.max(0, Number(pad.right) || 0),
      };
    }
    return journeyPad;
  }

  function stopPulse() {
    if (pulseRaf) { cancelAnimationFrame(pulseRaf); pulseRaf = null; }
  }

  function stopJourneyLoop() {
    if (journeyRaf) { cancelAnimationFrame(journeyRaf); journeyRaf = null; }
  }

  function setPulsePoint(lon, lat, color) {
    if (!mapLoaded || !map) return;
    const src = map.getSource("migration-pulses");
    if (!src) return;
    src.setData({
      type: "FeatureCollection",
      features: [{
        type: "Feature",
        properties: { color: color || "#B3833A", id: activePathwayId },
        geometry: { type: "Point", coordinates: [lon, lat] },
      }],
    });
  }

  function ensureTraveler(color) {
    if (!map || !maplibreglRef) return;
    if (travelerMarker) {
      const el = travelerMarker.getElement();
      if (el) {
        el.style.setProperty("--traveler-c", color || "#B3833A");
        el.classList.toggle("is-traveling", journeyMode === "travel" && journeyPlaying);
      }
      return;
    }
    const el = document.createElement("div");
    el.className = "ml-traveler";
    el.style.setProperty("--traveler-c", color || "#B3833A");
    el.innerHTML = '<span class="ml-traveler-ring"></span><span class="ml-traveler-ring ml-traveler-ring-2"></span><span class="ml-traveler-core"></span>';
    travelerMarker = new maplibreglRef.Marker({ element: el, anchor: "center", offset: [0, 0] })
      .setLngLat([0, 0])
      .addTo(map);
  }

  function setProgressTrail(coords, color) {
    if (!map || !mapLoaded) return;
    const src = map.getSource("migration-progress");
    if (!src) return;
    if (!coords || coords.length < 2) {
      src.setData({ type: "FeatureCollection", features: [] });
      return;
    }
    const clean = coords.map((c) => [Number(c[0]), Number(c[1])]);
    src.setData({
      type: "FeatureCollection",
      features: [{
        type: "Feature",
        properties: { color: color || "#B3833A" },
        geometry: { type: "LineString", coordinates: clean },
      }],
    });
  }

  function setTravelerPoint(lon, lat, color) {
    if (!map || !mapLoaded) return;
    const src = map.getSource("migration-traveler");
    if (!src) return;
    src.setData({
      type: "FeatureCollection",
      features: [{
        type: "Feature",
        properties: { color: color || "#B3833A" },
        geometry: { type: "Point", coordinates: [lon, lat] },
      }],
    });
  }

  function progressCoordsThrough(stopIdx, frac = 1, tipLonLat = null) {
    const pw = PATHWAY_GEOMS.find((p) => p.id === activePathwayId);
    if (!pw || !pw.waypoints.length) return [];
    const coords = [];
    const limit = Math.max(0, Math.min(pw.waypoints.length - 1, stopIdx));
    // Completed legs: segments [0 .. stopIdx-1] fully drawn.
    for (let i = 0; i < limit; i++) {
      const seg = pw.segments[i];
      if (seg?.coords?.length) {
        if (!coords.length) coords.push(...seg.coords.map((c) => c.slice()));
        else coords.push(...seg.coords.slice(1).map((c) => c.slice()));
      }
    }
    // Current partial leg while traveling along segments[stopIdx].
    const travelingPartial = frac > 0 && frac < 1 && limit < pw.waypoints.length - 1;
    if (travelingPartial) {
      const seg = pw.segments[limit];
      if (seg?.coords?.length) {
        const fIdx = frac * (seg.coords.length - 1);
        const i0 = Math.floor(fIdx);
        const i1 = Math.min(seg.coords.length - 1, i0 + 1);
        const f = fIdx - i0;
        const tip = tipLonLat || [
          seg.coords[i0][0] + (seg.coords[i1][0] - seg.coords[i0][0]) * f,
          seg.coords[i0][1] + (seg.coords[i1][1] - seg.coords[i0][1]) * f,
        ];
        // Include vertices up to i0, then the exact traveler tip (never past it).
        const partial = seg.coords.slice(0, i0 + 1).map((c) => c.slice());
        const last = partial[partial.length - 1];
        if (!last || last[0] !== tip[0] || last[1] !== tip[1]) partial.push([tip[0], tip[1]]);
        else { partial[partial.length - 1] = [tip[0], tip[1]]; }
        if (!coords.length) coords.push(...partial);
        else coords.push(...partial.slice(1));
      }
    } else if (limit >= 0 && pw.waypoints[limit]) {
      const tip = tipLonLat || [pw.waypoints[limit].lng, pw.waypoints[limit].lat];
      if (!coords.length) {
        // Need 2+ points for a line — seed with previous stop when possible.
        const prev = limit > 0 ? pw.waypoints[limit - 1] : null;
        if (prev) coords.push([prev.lng, prev.lat]);
        coords.push([tip[0], tip[1]]);
      } else {
        const last = coords[coords.length - 1];
        if (last[0] !== tip[0] || last[1] !== tip[1]) coords.push([tip[0], tip[1]]);
      }
    }
    // Hard pin: when an explicit tip is given, the route MUST end there.
    if (tipLonLat && coords.length) {
      coords[coords.length - 1] = [tipLonLat[0], tipLonLat[1]];
    }
    return coords;
  }

  let _labelLayoutAt = 0;
  function moveTraveler(lon, lat, color, relayout = true) {
    // Prefer the map-layer traveler so it stays in the same CRS as the route line
    // (HTML markers can drift on globe projection). Keep a light HTML halo for pulse CSS.
    setTravelerPoint(lon, lat, color);
    setPulsePoint(lon, lat, color);
    ensureTraveler(color);
    if (travelerMarker) {
      travelerMarker.setLngLat([lon, lat]);
      const el = travelerMarker.getElement();
      if (el) {
        // Hide the HTML core; the GeoJSON circle is the authoritative blip on the line.
        el.classList.add("is-layer-synced");
        el.classList.toggle("is-traveling", journeyMode === "travel" && journeyPlaying);
        el.style.setProperty("--traveler-c", color || "#B3833A");
      }
    }
    if (relayout) {
      const now = performance.now();
      if (now - _labelLayoutAt > 120) {
        _labelLayoutAt = now;
        layoutLabels();
      }
    }
  }

  function clearTraveler() {
    if (travelerMarker) {
      try { travelerMarker.remove(); } catch (_) {}
      travelerMarker = null;
    }
    if (map && mapLoaded) {
      const src = map.getSource("migration-traveler");
      if (src) src.setData({ type: "FeatureCollection", features: [] });
    }
  }

  function emitJourney(extra = {}) {
    const pw = PATHWAY_GEOMS.find((p) => p.id === activePathwayId);
    if (!pw) return;
    const stop = pw.waypoints[Math.max(0, Math.min(pw.waypoints.length - 1, activeStopIndex))] || null;
    opts.onJourneyUpdate?.({
      pathway: pw,
      stop,
      stopIndex: activeStopIndex,
      stopCount: pw.waypoints.length,
      playing: journeyPlaying,
      mode: journeyMode,
      ...extra,
    });
  }

  function cameraTo(lon, lat, zoom, dur = 700) {
    if (!map) return;
    const padding = readPadding();
    const z = Math.max(MIN_GLOBE_ZOOM, Math.min(MAX_GLOBE_ZOOM, zoom));
    if (dur <= 0) {
      map.jumpTo({ center: [lon, lat], zoom: z, padding });
      return;
    }
    map.flyTo({
      center: [lon, lat],
      zoom: z,
      padding,
      duration: dur,
      essential: true,
      speed: 1.12,
      curve: 1.28,
    });
  }

  function cameraFollow(lon, lat, zoom, dur = 0) {
    if (!map) return;
    const padding = readPadding();
    const optsCam = { center: [lon, lat], padding, essential: true };
    if (zoom != null) optsCam.zoom = Math.max(MIN_GLOBE_ZOOM, Math.min(MAX_GLOBE_ZOOM, zoom));
    if (dur <= 0) map.jumpTo(optsCam);
    else map.easeTo({ ...optsCam, duration: dur });
  }

  function startPulse() {
    // Single-pathway journey uses the traveler blip instead of free-running pulses.
    stopPulse();
  }

  const onVisibility = () => {
    if (document.hidden) {
      stopPulse();
      if (journeyPlaying) pauseJourneyInternal(true);
    }
  };
  document.addEventListener("visibilitychange", onVisibility);

  function travelingToExtra() {
    if (journeyMode !== "travel") return {};
    const pw = PATHWAY_GEOMS.find((p) => p.id === activePathwayId);
    const next = pw?.waypoints?.[activeStopIndex + 1];
    return next ? { travelingTo: next } : {};
  }

  function pauseJourneyInternal(emit = true) {
    if (journeyPlaying) {
      pauseSnapshot = {
        mode: journeyMode,
        stopIndex: activeStopIndex,
        legElapsed: Math.max(0, performance.now() - journeyLegStart),
        pathwayId: activePathwayId,
      };
    }
    journeyPlaying = false;
    stopJourneyLoop();
    if (emit) emitJourney(travelingToExtra());
  }

  function journeyTick(now) {
    if (destroyed || !map || !journeyPlaying) { journeyRaf = null; return; }
    const pw = PATHWAY_GEOMS.find((p) => p.id === activePathwayId);
    if (!pw || !pw.waypoints.length) { resetJourneyPlayback(); emitJourney(); return; }

    if (journeyMode === "dwell") {
      if (now - journeyLegStart >= DWELL_MS) {
        if (activeStopIndex >= pw.waypoints.length - 1) {
          journeyPlaying = false;
          stopJourneyLoop();
          pauseSnapshot = null;
          journeyFinished = true;
          emitJourney({ finished: true });
          return;
        }
        journeyMode = "travel";
        journeyLegStart = now;
        userCameraHold = false;
        const next = pw.waypoints[activeStopIndex + 1];
        // Drop the outbound leg from solid arcs so only the progress trail draws it.
        syncPathwaysOnMap(false);
        emitJourney({ travelingTo: next });
      }
      journeyRaf = requestAnimationFrame(journeyTick);
      return;
    }

    // travel along current segment
    const seg = pw.segments[activeStopIndex];
    const from = pw.waypoints[activeStopIndex];
    const to = pw.waypoints[activeStopIndex + 1];
    if (!seg || !from || !to) {
      pauseJourneyInternal();
      return;
    }
    const dur = legDurationMs(from, to);
    const tRaw = Math.min(1, (now - journeyLegStart) / dur);
    const t = easeInOutCubic(tRaw);
    const pts = seg.coords;
    const fIdx = t * (pts.length - 1);
    const i0 = Math.floor(fIdx);
    const i1 = Math.min(pts.length - 1, i0 + 1);
    const frac = fIdx - i0;
    const lon = pts[i0][0] + (pts[i1][0] - pts[i0][0]) * frac;
    const lat = pts[i0][1] + (pts[i1][1] - pts[i0][1]) * frac;
    const zoom = travelZoom(from, to, t);
    moveTraveler(lon, lat, pw.color, false);
    // Trail tip is the exact traveler position so the drawn route always ends on the marker.
    setProgressTrail(progressCoordsThrough(activeStopIndex, t, [lon, lat]), pw.color);
    // Follow every frame unless the user is dragging the map.
    if (!userCameraHold) cameraFollow(lon, lat, zoom, 0);

    if (tRaw >= 1) {
      activeStopIndex += 1;
      journeyMode = "dwell";
      journeyLegStart = now;
      pauseSnapshot = null;
      const stop = pw.waypoints[activeStopIndex];
      moveTraveler(stop.lng, stop.lat, pw.color);
      setProgressTrail(progressCoordsThrough(activeStopIndex, 1, [stop.lng, stop.lat]), pw.color);
      // Already on the stop — no redundant flyTo (that caused a snap at every arrival).
      if (!userCameraHold) cameraFollow(stop.lng, stop.lat, stop.zoom || 6.4, 0);
      syncPathwaysOnMap(false);
      emitJourney({ arrived: true });
    }
    journeyRaf = requestAnimationFrame(journeyTick);
  }

  function playJourneyFromCurrent() {
    const pw = PATHWAY_GEOMS.find((p) => p.id === activePathwayId);
    if (!pw) return;
    bumpCameraEpoch();
    pathwaysEnabled = true;
    stopJourneyLoop();
    userCameraHold = false;

    // Resume mid-leg / mid-dwell without snapping back to the previous stop.
    // Never resume a finished run — that left Play stuck after the last stop.
    const snap = (!journeyFinished && pauseSnapshot) || null;
    if (
      snap
      && snap.pathwayId === activePathwayId
      && snap.stopIndex === activeStopIndex
      && (snap.mode === "travel" || snap.mode === "dwell")
    ) {
      journeyPlaying = true;
      journeyMode = snap.mode;
      const from = pw.waypoints[snap.stopIndex];
      const to = pw.waypoints[snap.stopIndex + 1];
      const travelMs = (snap.mode === "travel" && from && to) ? legDurationMs(from, to) : LEG_MS;
      const maxElapsed = snap.mode === "travel" ? travelMs - 16 : Math.max(0, DWELL_MS - 40);
      journeyLegStart = performance.now() - Math.min(snap.legElapsed, maxElapsed);
      pauseSnapshot = null;
      journeyFinished = false;
      syncPathwaysOnMap(false);
      emitJourney(travelingToExtra());
      journeyRaf = requestAnimationFrame(journeyTick);
      return;
    }

    pauseSnapshot = null;
    journeyFinished = false;
    journeyPlaying = true;
    journeyMode = "dwell";
    journeyLegStart = performance.now();
    const stop = pw.waypoints[activeStopIndex] || pw.waypoints[0];
    if (stop) {
      moveTraveler(stop.lng, stop.lat, pw.color);
      setProgressTrail(progressCoordsThrough(activeStopIndex, 1, [stop.lng, stop.lat]), pw.color);
      // Soft ease into the current stop — avoid a hard jump when restarting.
      cameraTo(stop.lng, stop.lat, stop.zoom || 6.4, 520);
    }
    syncPathwaysOnMap(false);
    emitJourney();
    journeyRaf = requestAnimationFrame(journeyTick);
  }

  function clearWaypointMarkers() {
    waypointMarkers.forEach((m) => { try { m.remove(); } catch (_) {} });
    waypointMarkers.length = 0;
    waypointMarkersPwId = null;
  }

  function updateWaypointMarkerStates(pw) {
    if (!pw || waypointMarkersPwId !== pw.id || waypointMarkers.length !== pw.waypoints.length) return false;
    pw.waypoints.forEach((wp, idx) => {
      const marker = waypointMarkers[idx];
      const el = marker?.getElement?.();
      if (!el) return;
      const isActive = idx === activeStopIndex;
      const isThin = wp.proof === "thinBridge";
      const isFam = wp.proof === "family";
      // Never overwrite el.className — MapLibre owns "maplibregl-marker" on the same element.
      el.classList.add("ml-wp");
      el.classList.toggle("is-origin", idx === 0);
      el.classList.toggle("is-dest", idx === pw.waypoints.length - 1);
      el.classList.toggle("is-active", isActive);
      el.classList.toggle("is-thin-bridge", isThin);
      el.classList.toggle("is-family-link", isFam && !isThin);
      el.style.setProperty("--wp-c", isThin ? "#D97706" : pw.color);
      el.innerHTML = isActive ? "" : '<span class="ml-wp-num">' + (idx + 1) + "</span>";
      el.style.opacity = isActive ? "0" : "";
      el.style.pointerEvents = isActive ? "none" : "";
    });
    return true;
  }

  function ensureWaypointMarkers(pw) {
    if (!map || !maplibreglRef || !pw) return;
    if (updateWaypointMarkerStates(pw)) return;
    clearWaypointMarkers();
    waypointMarkersPwId = pw.id;
    pw.waypoints.forEach((wp, idx) => {
      const el = document.createElement("button");
      el.type = "button";
      // Set classes before Marker attaches — MapLibre adds maplibregl-marker to this same element.
      el.classList.add("ml-wp");
      el.setAttribute("aria-label", wp.name + " (" + wp.year + ")");
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        api.focusStop(pw.id, idx);
      });
      const marker = new maplibreglRef.Marker({ element: el, anchor: "center" }).setLngLat([wp.lng, wp.lat]).addTo(map);
      // Defend against any later className overwrite stripping MapLibre's class.
      const node = marker.getElement?.() || el;
      if (node && !node.classList.contains("maplibregl-marker")) node.classList.add("maplibregl-marker");
      if (node && !node.classList.contains("ml-wp")) node.classList.add("ml-wp");
      waypointMarkers.push(marker);
    });
    updateWaypointMarkerStates(pw);
  }

  function buildArcFeatures() {
    const docFeatures = [];
    const thinFeatures = [];
    const famFeatures = [];
    const activeSegFeatures = [];
    const aheadFeatures = [];
    for (const pw of PATHWAY_GEOMS) {
      if (pw.id !== activePathwayId) continue;
      for (const seg of pw.segments) {
        // Segment i runs from stop i → stop i+1. Completed only after arriving at i+1.
        // The outbound leg from the active stop is never drawn solid in full — while
        // traveling the progress trail owns it; while dwelling it stays faint ahead.
        const traveled = seg.index < activeStopIndex;
        const outbound = seg.index === activeStopIndex;
        const feat = {
          type: "Feature",
          properties: {
            id: pw.id,
            color: seg.proof === "thinBridge" ? "#D97706" : seg.proof === "family" ? "#7C6F5B" : pw.color,
            focused: true,
            single: true,
            proof: seg.proof,
            ahead: !traveled,
          },
          geometry: { type: "LineString", coordinates: seg.coords },
        };
        if (outbound) {
          if (journeyMode === "travel") continue; // progress trail only
          aheadFeatures.push(feat);
          continue;
        }
        if (!traveled) {
          aheadFeatures.push(feat);
          continue;
        }
        if (seg.proof === "thinBridge") thinFeatures.push(feat);
        else if (seg.proof === "family") famFeatures.push(feat);
        else docFeatures.push(feat);
        if (seg.index === activeStopIndex - 1) activeSegFeatures.push(feat);
      }
    }
    return { docFeatures, thinFeatures, famFeatures, activeSegFeatures, aheadFeatures };
  }

  function syncPathwaysOnMap(flyToFocus = false) {
    if (!mapLoaded || !map || !maplibreglRef) return;
    const vis = pathwaysEnabled ? "visible" : "none";
    [
      "migration-arcs-glow",
      "migration-arcs-documented",
      "migration-arcs-thin",
      "migration-arcs-family",
      "migration-active-seg",
      "migration-arcs-ahead",
      "migration-progress-glow",
      "migration-progress",
      "migration-pulses-glow",
      "migration-pulses",
      "migration-traveler-halo",
      "migration-traveler",
    ].forEach((lid) => {
      if (map.getLayer(lid)) map.setLayoutProperty(lid, "visibility", vis);
    });

    if (!pathwaysEnabled) {
      clearWaypointMarkers();
      stopPulse();
      clearTraveler();
      setProgressTrail([]);
      markers.forEach((m) => m.getElement().classList.remove("is-dimmed"));
      layoutLabels();
      return;
    }

    const pw = PATHWAY_GEOMS.find((p) => p.id === activePathwayId) || PATHWAY_GEOMS[0];
    if (!pw) return;

    const { docFeatures, thinFeatures, famFeatures, activeSegFeatures, aheadFeatures } = buildArcFeatures();
    map.getSource("migration-arcs-documented")?.setData({ type: "FeatureCollection", features: docFeatures });
    map.getSource("migration-arcs-thin")?.setData({ type: "FeatureCollection", features: thinFeatures });
    map.getSource("migration-arcs-family")?.setData({ type: "FeatureCollection", features: famFeatures });
    map.getSource("migration-active-seg")?.setData({ type: "FeatureCollection", features: activeSegFeatures });
    map.getSource("migration-arcs-ahead")?.setData({ type: "FeatureCollection", features: aheadFeatures || [] });

    markers.forEach((m) => m.getElement().classList.toggle("is-dimmed", true));
    layoutLabels();

    // Keep numbered stop markers; only rebuild when the pathway changes.
    ensureWaypointMarkers(pw);

    // While traveling, journeyTick owns traveler + progress tip — don't yank them back to the stop.
    if (journeyMode !== "travel") {
      const cur = pw.waypoints[Math.max(0, activeStopIndex)] || pw.waypoints[0];
      if (cur) {
        moveTraveler(cur.lng, cur.lat, pw.color);
        setProgressTrail(progressCoordsThrough(activeStopIndex, 1, [cur.lng, cur.lat]), pw.color);
      }
      if (flyToFocus && cur) {
        cameraTo(cur.lng, cur.lat, cur.zoom || 6.4, 720);
      }
    }
  }

  const api = {
    flyTo(lon, lat, zoom, dur = 680) {
      cameraTo(lon, lat, zoom, dur);
    },
    flyPreset(key) {
      const p = GLOBE_PRESETS[key] || GLOBE_PRESETS.atlantic;
      cameraTo(p.lon, p.lat, p.zoom, 720);
    },
    setPathways(enabled, pathwayId, flyToFocus = true, stopIdx = 0) {
      bumpCameraEpoch();
      resetJourneyPlayback();
      pathwaysEnabled = Boolean(enabled);
      const pw = PATHWAY_GEOMS.find((p) => p.id === pathwayId) || PATHWAY_GEOMS[0];
      activePathwayId = pw ? pw.id : activePathwayId;
      activeStopIndex = typeof stopIdx === "number" && stopIdx >= 0
        ? Math.min(stopIdx, Math.max(0, (pw?.waypoints.length || 1) - 1))
        : 0;
      journeyMode = "dwell";
      syncPathwaysOnMap(flyToFocus);
      emitJourney();
    },
    /** Select one pathway and always start at its earliest chronological stop. */
    selectPathway(pathwayId, { play = false } = {}) {
      bumpCameraEpoch();
      resetJourneyPlayback();
      const pw = PATHWAY_GEOMS.find((p) => p.id === pathwayId) || PATHWAY_GEOMS[0];
      if (!pw) return;
      pathwaysEnabled = true;
      activePathwayId = pw.id;
      activeStopIndex = 0;
      journeyMode = "dwell";
      clearWaypointMarkers();
      syncPathwaysOnMap(false);
      emitJourney({ selected: true });
      if (map && mapLoaded) {
        const stop = pw.waypoints[0];
        if (stop) {
          moveTraveler(stop.lng, stop.lat, pw.color);
          setProgressTrail(progressCoordsThrough(0, 1, [stop.lng, stop.lat]), pw.color);
          // One smooth transition — do not also jump via settle (that cancelled the fly).
          cameraTo(stop.lng, stop.lat, stop.zoom || 5.85, 520);
          if (!play) scheduleFirstStopSettle(pw, stop, { jump: false });
        }
      }
      if (play) playJourneyFromCurrent();
    },
    focusStop(pathwayId, stopIdx) {
      bumpCameraEpoch();
      resetJourneyPlayback();
      const pw = PATHWAY_GEOMS.find((p) => p.id === pathwayId);
      if (!pw) return;
      const clamped = Math.max(0, Math.min(pw.waypoints.length - 1, stopIdx));
      pathwaysEnabled = true;
      activePathwayId = pw.id;
      activeStopIndex = clamped;
      journeyMode = "dwell";
      syncPathwaysOnMap(false);
      const wp = pw.waypoints[clamped];
      if (wp) {
        moveTraveler(wp.lng, wp.lat, pw.color);
        setProgressTrail(progressCoordsThrough(clamped, 1, [wp.lng, wp.lat]), pw.color);
        cameraTo(wp.lng, wp.lat, wp.zoom || 6.4, 520);
        opts.onSelectWaypoint?.(pw, wp, clamped);
        emitJourney({ scrubbed: true });
      }
    },
    playJourney() {
      const pw = PATHWAY_GEOMS.find((p) => p.id === activePathwayId);
      if (!pw) return;
      // Only auto-restart after a finished run. Scrubbing to the last stop and pressing
      // play should still dwell/finish that stop — not jump back to the start.
      if (journeyFinished) {
        activeStopIndex = 0;
        journeyMode = "dwell";
        pauseSnapshot = null;
        journeyFinished = false;
      }
      playJourneyFromCurrent();
    },
    isJourneyFinished() { return journeyFinished; },
    pauseJourney() {
      pauseJourneyInternal(true);
    },
    replayJourney() {
      bumpCameraEpoch();
      resetJourneyPlayback();
      activeStopIndex = 0;
      journeyMode = "dwell";
      syncPathwaysOnMap(false);
      playJourneyFromCurrent();
    },
    isJourneyPlaying() { return journeyPlaying; },
    getActivePathwayId() { return activePathwayId; },
    getActiveStopIndex() { return activeStopIndex; },
    refreshPadding(recenter = true) {
      readPadding();
      if (!recenter || !map) return;
      // Prefer an open place pin so the sheet never covers the selection.
      const selected = stateSelectedCenter();
      if (selected) {
        cameraTo(selected.lng, selected.lat, map.getZoom(), 420);
        return;
      }
      // During travel, padding updates alone — do not yank camera to the from-stop.
      if (journeyPlaying && journeyMode === "travel") return;
      const pw = PATHWAY_GEOMS.find((p) => p.id === activePathwayId);
      const wp = pw?.waypoints?.[Math.max(0, activeStopIndex)];
      if (wp) cameraTo(wp.lng, wp.lat, map.getZoom(), 420);
    },
    fitPathway(pathwayId) {
      bumpCameraEpoch();
      resetJourneyPlayback();
      const pw = PATHWAY_GEOMS.find((p) => p.id === pathwayId);
      if (!pw || !pw.waypoints.length) {
        cameraTo(-38, 43, 1.85, 760);
        return;
      }
      activePathwayId = pw.id;
      activeStopIndex = 0;
      journeyMode = "dwell";
      syncPathwaysOnMap(false);
      const first = pw.waypoints[0];
      cameraTo(first.lng, first.lat, first.zoom || 5.5, 760);
      emitJourney();
    },
    zoomBy(factor) {
      if (!map || (journeyPlaying && journeyMode === "travel" && !userCameraHold)) return;
      const z = Math.max(MIN_GLOBE_ZOOM, Math.min(MAX_GLOBE_ZOOM, map.getZoom() + Math.log2(factor)));
      map.easeTo({ zoom: z, duration: 260, padding: readPadding() });
    },
    getZoom() { return map ? map.getZoom() : initial.zoom; },
    destroy() {
      destroyed = true;
      bumpCameraEpoch();
      resetJourneyPlayback();
      document.removeEventListener("visibilitychange", onVisibility);
      stopPulse();
      stopJourneyLoop();
      clearTraveler();
      if (ro) ro.disconnect();
      clearWaypointMarkers();
      markers.forEach((m) => m.remove());
      markers.length = 0;
      if (map) { try { map.remove(); } catch (_) {} map = null; }
      host.innerHTML = "";
    },
  };

  function stateSelectedCenter() {
    const selId = opts.getSelectedPlaceId?.();
    if (!selId) return null;
    const places = opts.getVisiblePlaces?.() || [];
    const pl = places.find((p) => p.id === selId);
    return pl ? { lng: pl.lng, lat: pl.lat } : null;
  }

  loadMapLibre().then((maplibregl) => {
    if (destroyed) return;
    maplibreglRef = maplibregl;
    map = new maplibregl.Map({
      container,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      style: {
        version: 8,
        projection: { type: "globe" },
        sources: {
          esri: {
            type: "raster",
            tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"],
            tileSize: 256,
            maxzoom: 19,
            attribution: "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, USGS, EPA, NPS",
          },
        },
        layers: [
          { id: "space", type: "background", paint: { "background-color": "#dfe7ec" } },
          {
            id: "esri",
            type: "raster",
            source: "esri",
            paint: { "raster-saturation": -0.35, "raster-contrast": -0.06, "raster-brightness-min": 0.06 },
          },
        ],
        sky: {
          "sky-color": "#cfdbe4",
          "horizon-color": "#f3ecdf",
          "fog-color": "#f6f1e7",
          "sky-horizon-blend": 0.6,
          "horizon-fog-blend": 0.6,
          "fog-ground-blend": 0.85,
          "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 0.9, 5, 0.5, 7, 0],
        },
      },
      center: [initial.lon, initial.lat],
      zoom: initial.zoom,
      minZoom: MIN_GLOBE_ZOOM,
      maxZoom: MAX_GLOBE_ZOOM,
      attributionControl: false,
      dragRotate: false,
      touchZoomRotate: true,
      dragPan: { linearity: 0.25, deceleration: 2200 },
      scrollZoom: true,
      doubleClickZoom: true,
      fadeDuration: 180,
      pitchWithRotate: false,
      touchPitch: false,
      renderWorldCopies: false,
    });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");

    map.on("load", () => {
      if (destroyed || !map) return;
      mapLoaded = true;
      try { map.resize(); } catch (_) {}
      try { map.setProjection({ type: "globe" }); } catch (_) {}

      const emptyFC = { type: "FeatureCollection", features: [] };
      map.addSource("migration-arcs-documented", { type: "geojson", data: emptyFC });
      map.addSource("migration-arcs-thin", { type: "geojson", data: emptyFC });
      map.addSource("migration-arcs-family", { type: "geojson", data: emptyFC });
      map.addSource("migration-active-seg", { type: "geojson", data: emptyFC });
      map.addSource("migration-progress", { type: "geojson", data: emptyFC });
      map.addSource("migration-arcs-ahead", { type: "geojson", data: emptyFC });
      map.addSource("migration-pulses", { type: "geojson", data: emptyFC });
      map.addSource("migration-traveler", { type: "geojson", data: emptyFC });

      // Soft warm outer halo for documented arcs
      map.addLayer({
        id: "migration-arcs-glow",
        type: "line",
        source: "migration-arcs-documented",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["case", ["get", "single"], 9, 6],
          "line-blur": 5,
          "line-opacity": ["case", ["get", "focused"], 0.30, 0.05],
        },
      });

      // 1. Solid full-weight arcs — primary-record bedrock
      map.addLayer({
        id: "migration-arcs-documented",
        type: "line",
        source: "migration-arcs-documented",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 1, ["case", ["get", "single"], 3.4, 2.3], 6, ["case", ["get", "single"], 4.0, 2.7], 12, 3.6],
          "line-opacity": ["case", ["get", "focused"], 0.94, 0.14],
        },
      });

      // 2. Dashed amber hairline — thin colonial / transatlantic gateway bridge
      map.addLayer({
        id: "migration-arcs-thin",
        type: "line",
        source: "migration-arcs-thin",
        layout: { "line-cap": "butt", "line-join": "round", visibility: "none" },
        paint: {
          "line-color": "#D97706",
          "line-width": ["interpolate", ["linear"], ["zoom"], 1, ["case", ["get", "single"], 2.8, 2.0], 6, ["case", ["get", "single"], 3.2, 2.3], 12, 3.0],
          "line-dasharray": [2.6, 2.0],
          "line-opacity": ["case", ["get", "focused"], 0.96, 0.18],
        },
      });

      // 3. Soft dotted line — family memory link
      map.addLayer({
        id: "migration-arcs-family",
        type: "line",
        source: "migration-arcs-family",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: {
          "line-color": "#7C6F5B",
          "line-width": ["case", ["get", "single"], 2.6, 1.9],
          "line-dasharray": [0.7, 1.8],
          "line-opacity": ["case", ["get", "focused"], 0.88, 0.15],
        },
      });

      // 4. Active segment glow when stepping through timeline
      map.addLayer({
        id: "migration-active-seg",
        type: "line",
        source: "migration-active-seg",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: {
          "line-color": "#F59E0B",
          "line-width": 7.5,
          "line-blur": 4,
          "line-opacity": 0.48,
        },
      });

      // Faint untraveled route ahead of the traveler
      map.addLayer({
        id: "migration-arcs-ahead",
        type: "line",
        source: "migration-arcs-ahead",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 1, 1.6, 6, 2.0, 12, 2.4],
          "line-opacity": 0.14,
          "line-dasharray": [1.4, 2.2],
        },
      });

      // Progressive trail drawn behind the traveler
      map.addLayer({
        id: "migration-progress-glow",
        type: "line",
        source: "migration-progress",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": 10,
          "line-blur": 4,
          "line-opacity": 0.35,
        },
      });
      map.addLayer({
        id: "migration-progress",
        type: "line",
        source: "migration-progress",
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": ["interpolate", ["linear"], ["zoom"], 1, 4.2, 6, 5.2, 12, 6],
          "line-opacity": 0.96,
        },
      });

      // Traveling light halo + core dot
      map.addLayer({
        id: "migration-pulses-glow",
        type: "circle",
        source: "migration-pulses",
        layout: { visibility: "none" },
        paint: {
          "circle-radius": 9,
          "circle-color": ["get", "color"],
          "circle-opacity": 0.35,
          "circle-blur": 0.65,
        },
      });
      map.addLayer({
        id: "migration-pulses",
        type: "circle",
        source: "migration-pulses",
        layout: { visibility: "none" },
        paint: {
          "circle-radius": 3.8,
          "circle-color": "#FFFDF9",
          "circle-stroke-width": 1.8,
          "circle-stroke-color": ["get", "color"],
          "circle-opacity": 0.98,
        },
      });

      // Authoritative traveler blip in the same CRS as the progress line (no HTML marker drift).
      map.addLayer({
        id: "migration-traveler-halo",
        type: "circle",
        source: "migration-traveler",
        layout: { visibility: "none" },
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 10, 8, 14, 12, 16],
          "circle-color": ["get", "color"],
          "circle-opacity": 0.28,
          "circle-blur": 0.55,
        },
      });
      map.addLayer({
        id: "migration-traveler",
        type: "circle",
        source: "migration-traveler",
        layout: { visibility: "none" },
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 5.5, 8, 7.5, 12, 9],
          "circle-color": ["get", "color"],
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#FFFDF8",
          "circle-opacity": 0.98,
        },
      });

      // Clicking any pathway arc focuses that pathway
      ["migration-arcs-documented", "migration-arcs-thin", "migration-arcs-family"].forEach((layerId) => {
        map.on("click", layerId, (e) => {
          if (!pathwaysEnabled) return;
          const feat = e.features && e.features[0];
          const pid = feat && feat.properties && feat.properties.id;
          if (pid) opts.onSelectPathway?.(pid);
        });
        map.on("mouseenter", layerId, () => { if (pathwaysEnabled) map.getCanvas().style.cursor = "pointer"; });
        map.on("mouseleave", layerId, () => { map.getCanvas().style.cursor = ""; });
      });

      buildMarkers(maplibregl);
      syncPathwaysOnMap(false);
      // Settle on the earliest stop once tiles are idle — cancelled if play/scrub starts.
      if (pathwaysEnabled) {
        const pw0 = PATHWAY_GEOMS.find((p) => p.id === activePathwayId) || PATHWAY_GEOMS[0];
        const wp0 = pw0?.waypoints?.[0];
        if (wp0) {
          moveTraveler(wp0.lng, wp0.lat, pw0.color);
          setProgressTrail(progressCoordsThrough(0, 1, [wp0.lng, wp0.lat]), pw0.color);
          cameraTo(wp0.lng, wp0.lat, wp0.zoom || 5.85, 0);
          scheduleFirstStopSettle(pw0, wp0, { jump: true });
        }
      }
      opts.onZoomChange?.(map.getZoom());
    });

    // If the user pans/zooms during playback, stop fighting them with camera follow.
    map.on("dragstart", (e) => {
      if (e.originalEvent) userCameraHold = true;
    });
    map.on("zoomstart", (e) => {
      if (e.originalEvent) userCameraHold = true;
    });
    map.on("zoom", () => opts.onZoomChange?.(map.getZoom()));
    map.on("move", () => layoutLabels());
    map.on("zoomend", () => layoutLabels());
    map.on("moveend", () => layoutLabels());
    map.on("click", (e) => {
      const t = e.originalEvent && e.originalEvent.target;
      if (t && t.closest && (t.closest(".ml-pin") || t.closest(".ml-wp"))) return;
      const hit = nearestPin(e.point, 16);
      if (hit) {
        const pl = hit.pl;
        selectPlace(pl, opts.getPlacePeople ? opts.getPlacePeople(pl.id).length : 0);
        return;
      }
      opts.onClearSelection?.();
    });

    if (window.ResizeObserver) {
      ro = new ResizeObserver(() => { if (map) map.resize(); });
      ro.observe(host);
    }
  }).catch((err) => {
    console.error(err);
    if (!destroyed) container.innerHTML = '<div class="globe-fallback">The globe could not load. Check your connection and try again.</div>';
  });

  function buildMarkers(maplibregl) {
    const places = opts.getVisiblePlaces();
    const selId = opts.getSelectedPlaceId();
    for (const pl of places) {
      const count = opts.getPlacePeople(pl.id).length;
      const color = opts.getPlaceColor(pl);
      const isSel = selId === pl.id;
      const r = count >= 8 ? 6.5 : count >= 3 ? 5.2 : 4.2;
      const label = shortPinLabel(pl);
      const el = document.createElement("button");
      el.type = "button";
      el.className = "ml-pin" + (isSel ? " is-selected" : "");
      el.setAttribute("aria-label", pl.name);
      el.style.setProperty("--pin-c", color);
      el.style.setProperty("--pin-r", r + "px");
      el.innerHTML = '<span class="ml-pin-dot"></span><span class="ml-pin-label">' + escapeHtml(label) + "</span>";
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        selectPlace(pl, count);
      });
      const marker = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([pl.lng, pl.lat]).addTo(map);
      marker._pl = pl;
      marker._count = count;
      marker._label = label;
      markers.push(marker);
    }
    layoutLabels();
  }

  function shortPinLabel(pl) {
    const raw = String(pl.shortName || pl.name || "").trim();
    // Keep Jasper-area labels short so Fairview / Jasper don't stack into one blob.
    if (/jasper/i.test(raw)) {
      if (/fairview/i.test(raw)) return "Fairview";
      if (/cemetery|cem\./i.test(raw)) return "Cemetery";
      return "Jasper";
    }
    if (raw.length > 18) return raw.slice(0, 16).replace(/\s+\S*$/, "") + "…";
    return raw;
  }

  function selectPlace(pl, count) {
    pauseJourneyInternal(false);
    markers.forEach((m) => m.getElement().classList.toggle("is-selected", m._pl.id === pl.id));
    opts.onSelectCluster({ items: [{ pl, count }], label: pl.name });
    // Defer camera until the place sheet has painted so padding includes its real height.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        readPadding();
        const z = map ? map.getZoom() : 6;
        const target = z < 4.5 ? 6.8 : Math.max(z, 8.2);
        cameraTo(pl.lng, pl.lat, target, 560);
      });
    });
  }

  function nearestPin(pt, pad) {
    if (!map) return null;
    let best = null, bestD = pad;
    for (const m of markers) {
      const p = map.project([m._pl.lng, m._pl.lat]);
      const d = Math.hypot(p.x - pt.x, p.y - pt.y);
      if (d < bestD) { bestD = d; best = { pl: m._pl, count: m._count }; }
    }
    return best;
  }

  function layoutLabels() {
    if (!map) return;
    const z = map.getZoom();
    const w = container.clientWidth, h = container.clientHeight;
    const pad = readPadding();
    // Clear a halo around the traveler so place labels never cover the blip.
    let travelerPt = null;
    if (travelerMarker && pathwaysEnabled) {
      try {
        const ll = travelerMarker.getLngLat();
        travelerPt = map.project([ll.lng, ll.lat]);
      } catch (_) { travelerPt = null; }
    }
    const ranked = markers.map((m) => {
      const p = map.project([m._pl.lng, m._pl.lat]);
      const sel = m.getElement().classList.contains("is-selected");
      return { m, x: p.x, y: p.y, sel, count: m._count };
    }).sort((a, b) => (b.sel - a.sel) || (b.count - a.count));

    const boxes = [];
    for (const item of ranked) {
      const el = item.m.getElement();
      const lbl = el.querySelector(".ml-pin-label, .ml-pin-lbl");
      if (!lbl) continue;
      if (item.x < -30 || item.x > w + 30 || item.y < -30 || item.y > h + 30) {
        lbl.style.opacity = "0";
        continue;
      }
      // Keep labels out of the covered top/bottom UI bands.
      if (item.y < pad.top + 8 || item.y > h - pad.bottom - 8) {
        lbl.style.opacity = "0";
        continue;
      }
      if (travelerPt && Math.hypot(item.x - travelerPt.x, item.y - travelerPt.y) < 46) {
        // Selected pin near traveler: shift label above so it stays readable without covering the blip.
        if (item.sel) {
          lbl.style.left = "50%";
          lbl.style.top = "auto";
          lbl.style.bottom = "calc(100% + 6px)";
          lbl.style.transform = "translateX(-50%)";
        } else {
          lbl.style.opacity = "0";
          continue;
        }
      } else {
        lbl.style.left = "calc(50% + 9px)";
        lbl.style.top = "50%";
        lbl.style.bottom = "auto";
        lbl.style.transform = "translateY(-50%)";
      }
      if (pathwaysEnabled && !item.sel && z < 8.2) {
        lbl.style.opacity = "0";
        continue;
      }
      const allow = item.sel || (z >= 7.4) || (z >= 5 && item.count >= 3) || (z >= 3 && item.count >= 6) || item.count >= 10;
      if (!allow) { lbl.style.opacity = "0"; continue; }
      // Measure real label width so nearby Jasper-area names don't stack.
      const lw = Math.max(36, Math.min(140, lbl.offsetWidth || ((item.m._label || "").length * 6.2)));
      const lh = 16;
      const above = lbl.style.bottom && lbl.style.bottom !== "auto";
      const box = above
        ? { x0: item.x - lw / 2 - 4, y0: item.y - lh - 18, x1: item.x + lw / 2 + 4, y1: item.y - 4 }
        : { x0: item.x - 8, y0: item.y - lh - 6, x1: item.x + lw + 8, y1: item.y + 6 };
      const collides = !item.sel && boxes.some((b) => !(box.x1 < b.x0 || box.x0 > b.x1 || box.y1 < b.y0 || box.y0 > b.y1));
      if (collides) { lbl.style.opacity = "0"; continue; }
      boxes.push(box);
      lbl.style.opacity = "1";
    }
  }

  return api;
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
