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
        zoom: 7.2,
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

// Precompute smooth multi-leg coordinates AND per-leg proof segments for each pathway
const PATHWAY_GEOMS = MIGRATION_PATHWAYS.map((pw) => {
  const fullCoords = [];
  const segments = [];
  for (let i = 0; i < pw.waypoints.length - 1; i++) {
    const a = pw.waypoints[i];
    const b = pw.waypoints[i + 1];
    const seg = greatCircle([a.lng, a.lat], [b.lng, b.lat], 56);
    segments.push({
      index: i + 1,
      from: a,
      to: b,
      proof: b.proof || "documented",
      coords: seg,
    });
    if (i > 0) seg.slice(1).forEach((pt) => fullCoords.push(pt));
    else seg.forEach((pt) => fullCoords.push(pt));
  }
  return { ...pw, fullCoords, segments };
});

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
  let activePathwayId = opts.initialPathwayId || "all";
  let activeStopIndex = typeof opts.initialStopIndex === "number" ? opts.initialStopIndex : -1;
  let pulseRaf = null;

  function stopPulse() {
    if (pulseRaf) { cancelAnimationFrame(pulseRaf); pulseRaf = null; }
  }

  function startPulse() {
    stopPulse();
    if (!mapLoaded || !map || !pathwaysEnabled || destroyed || document.hidden) return;
    const t0 = performance.now();
    let lastDraw = 0;
    const tick = (now) => {
      if (destroyed || !map || !pathwaysEnabled) { pulseRaf = null; return; }
      if (now - lastDraw < 33) {
        pulseRaf = requestAnimationFrame(tick);
        return;
      }
      lastDraw = now;
      const src = map.getSource("migration-pulses");
      if (src) {
        const active = activePathwayId === "all"
          ? PATHWAY_GEOMS
          : PATHWAY_GEOMS.filter((p) => p.id === activePathwayId);
        const features = [];
        active.forEach((pw, idx) => {
          const pts = pw.fullCoords;
          if (pts.length < 2) return;
          const period = activePathwayId === "all" ? 9000 : 7200;
          const phase = ((Math.max(0, now - t0) + idx * 1400) % period) / period;
          const fIdx = phase * (pts.length - 1);
          const i0 = Math.floor(fIdx);
          const i1 = Math.min(pts.length - 1, i0 + 1);
          const frac = fIdx - i0;
          if (!pts[i0] || !pts[i1]) return;
          const lon = pts[i0][0] + (pts[i1][0] - pts[i0][0]) * frac;
          const lat = pts[i0][1] + (pts[i1][1] - pts[i0][1]) * frac;
          features.push({
            type: "Feature",
            properties: { color: pw.color, id: pw.id },
            geometry: { type: "Point", coordinates: [lon, lat] },
          });
        });
        src.setData({ type: "FeatureCollection", features });
      }
      pulseRaf = requestAnimationFrame(tick);
    };
    pulseRaf = requestAnimationFrame(tick);
  }

  const onVisibility = () => { if (document.hidden) stopPulse(); else startPulse(); };
  document.addEventListener("visibilitychange", onVisibility);

  function clearWaypointMarkers() {
    waypointMarkers.forEach((m) => m.remove());
    waypointMarkers.length = 0;
  }

  function buildArcFeatures() {
    const docFeatures = [];
    const thinFeatures = [];
    const famFeatures = [];
    const activeSegFeatures = [];

    for (const pw of PATHWAY_GEOMS) {
      const isFocused = activePathwayId === "all" || pw.id === activePathwayId;
      const isSingle = activePathwayId !== "all" && pw.id === activePathwayId;
      for (const seg of pw.segments) {
        const feat = {
          type: "Feature",
          properties: {
            id: pw.id,
            color: seg.proof === "thinBridge" ? "#D97706" : seg.proof === "family" ? "#7C6F5B" : pw.color,
            focused: isFocused,
            single: isSingle,
            proof: seg.proof,
          },
          geometry: { type: "LineString", coordinates: seg.coords },
        };
        if (seg.proof === "thinBridge") thinFeatures.push(feat);
        else if (seg.proof === "family") famFeatures.push(feat);
        else docFeatures.push(feat);

        if (isSingle && activeStopIndex > 0 && seg.index === activeStopIndex) {
          activeSegFeatures.push(feat);
        }
      }
    }
    return { docFeatures, thinFeatures, famFeatures, activeSegFeatures };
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
      "migration-pulses-glow",
      "migration-pulses",
    ].forEach((lid) => {
      if (map.getLayer(lid)) map.setLayoutProperty(lid, "visibility", vis);
    });

    clearWaypointMarkers();

    if (!pathwaysEnabled) {
      stopPulse();
      markers.forEach((m) => m.getElement().classList.remove("is-dimmed"));
      layoutLabels();
      return;
    }

    const activePaths = activePathwayId === "all"
      ? PATHWAY_GEOMS
      : PATHWAY_GEOMS.filter((p) => p.id === activePathwayId);

    const { docFeatures, thinFeatures, famFeatures, activeSegFeatures } = buildArcFeatures();
    map.getSource("migration-arcs-documented")?.setData({ type: "FeatureCollection", features: docFeatures });
    map.getSource("migration-arcs-thin")?.setData({ type: "FeatureCollection", features: thinFeatures });
    map.getSource("migration-arcs-family")?.setData({ type: "FeatureCollection", features: famFeatures });
    map.getSource("migration-active-seg")?.setData({ type: "FeatureCollection", features: activeSegFeatures });

    markers.forEach((m) => m.getElement().classList.toggle("is-dimmed", true));
    layoutLabels();

    if (activePathwayId !== "all" && activePaths[0]) {
      const pw = activePaths[0];
      pw.waypoints.forEach((wp, idx) => {
        const el = document.createElement("button");
        el.type = "button";
        const isActive = idx === activeStopIndex;
        const isThin = wp.proof === "thinBridge";
        const isFam = wp.proof === "family";
        el.className = "ml-wp"
          + (idx === 0 ? " is-origin" : idx === pw.waypoints.length - 1 ? " is-dest" : "")
          + (isActive ? " is-active" : "")
          + (isThin ? " is-thin-bridge" : isFam ? " is-family-link" : "");
        el.style.setProperty("--wp-c", isThin ? "#D97706" : pw.color);
        el.setAttribute("aria-label", wp.name + " (" + wp.year + ")");
        el.innerHTML = '<span class="ml-wp-num">' + (idx + 1) + '</span>'
          + '<span class="ml-wp-tag"><strong>' + escapeHtml(wp.name) + '</strong><em>' + escapeHtml(wp.year) + '</em></span>';
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          api.focusStop(pw.id, idx);
        });
        const marker = new maplibreglRef.Marker({ element: el, anchor: "center" }).setLngLat([wp.lng, wp.lat]).addTo(map);
        waypointMarkers.push(marker);
      });
    } else {
      PATHWAY_GEOMS.forEach((pw) => {
        const orig = pw.waypoints[0];
        const el = document.createElement("button");
        el.type = "button";
        el.className = "ml-wp ml-wp-mini";
        el.style.setProperty("--wp-c", pw.color);
        el.setAttribute("aria-label", pw.title);
        el.innerHTML = '<span class="ml-wp-dot"></span>';
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          opts.onSelectPathway?.(pw.id);
        });
        const marker = new maplibreglRef.Marker({ element: el, anchor: "center" }).setLngLat([orig.lng, orig.lat]).addTo(map);
        waypointMarkers.push(marker);
      });
    }

    startPulse();

    if (flyToFocus) {
      if (activePathwayId === "all") {
        api.flyTo(-38, 43, 1.85, 760);
      } else if (activePaths[0]) {
        if (activeStopIndex >= 0 && activePaths[0].waypoints[activeStopIndex]) {
          const wp = activePaths[0].waypoints[activeStopIndex];
          api.flyTo(wp.lng, wp.lat, wp.zoom || 6.4, 760);
        } else if (activePaths[0].view) {
          const v = activePaths[0].view;
          api.flyTo(v.lon, v.lat, v.zoom, 760);
        }
      }
    }
  }

  const api = {
    flyTo(lon, lat, zoom, dur = 680) {
      if (!map) return;
      map.flyTo({
        center: [lon, lat],
        zoom: Math.max(MIN_GLOBE_ZOOM, Math.min(MAX_GLOBE_ZOOM, zoom)),
        speed: 1.2,
        curve: 1.42,
        duration: dur,
        essential: true,
      });
    },
    flyPreset(key) {
      const p = GLOBE_PRESETS[key] || GLOBE_PRESETS.atlantic;
      api.flyTo(p.lon, p.lat, p.zoom, 720);
    },
    setPathways(enabled, pathwayId = "all", flyToFocus = true, stopIdx = -1) {
      pathwaysEnabled = Boolean(enabled);
      activePathwayId = pathwayId || "all";
      activeStopIndex = typeof stopIdx === "number" ? stopIdx : -1;
      syncPathwaysOnMap(flyToFocus);
    },
    focusStop(pathwayId, stopIdx) {
      const pw = PATHWAY_GEOMS.find((p) => p.id === pathwayId);
      if (!pw) return;
      const clamped = Math.max(0, Math.min(pw.waypoints.length - 1, stopIdx));
      pathwaysEnabled = true;
      activePathwayId = pw.id;
      activeStopIndex = clamped;
      syncPathwaysOnMap(false);
      const wp = pw.waypoints[clamped];
      if (wp) {
        api.flyTo(wp.lng, wp.lat, wp.zoom || 6.4, 740);
        opts.onSelectWaypoint?.(pw, wp, clamped);
      }
    },
    fitPathway(pathwayId) {
      const pw = PATHWAY_GEOMS.find((p) => p.id === pathwayId);
      if (!pw) {
        api.flyTo(-38, 43, 1.85, 760);
        return;
      }
      activeStopIndex = -1;
      syncPathwaysOnMap(false);
      if (pw.view) api.flyTo(pw.view.lon, pw.view.lat, pw.view.zoom, 760);
    },
    zoomBy(factor) {
      if (!map) return;
      const z = Math.max(MIN_GLOBE_ZOOM, Math.min(MAX_GLOBE_ZOOM, map.getZoom() + Math.log2(factor)));
      map.easeTo({ zoom: z, duration: 260 });
    },
    getZoom() { return map ? map.getZoom() : initial.zoom; },
    destroy() {
      destroyed = true;
      document.removeEventListener("visibilitychange", onVisibility);
      stopPulse();
      if (ro) ro.disconnect();
      clearWaypointMarkers();
      markers.forEach((m) => m.remove());
      markers.length = 0;
      if (map) { try { map.remove(); } catch (_) {} map = null; }
      host.innerHTML = "";
    },
  };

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
      map.addSource("migration-pulses", { type: "geojson", data: emptyFC });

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
      syncPathwaysOnMap(pathwaysEnabled);
      opts.onZoomChange?.(map.getZoom());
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
      const el = document.createElement("button");
      el.type = "button";
      el.className = "ml-pin" + (isSel ? " is-selected" : "");
      el.setAttribute("aria-label", pl.name);
      el.style.setProperty("--pin-c", color);
      el.style.setProperty("--pin-r", r + "px");
      el.innerHTML = '<span class="ml-pin-dot"></span><span class="ml-pin-lbl">' + escapeHtml(pl.shortName || pl.name) + "</span>";
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        selectPlace(pl, count);
      });
      const marker = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([pl.lng, pl.lat]).addTo(map);
      marker._pl = pl;
      marker._count = count;
      markers.push(marker);
    }
    layoutLabels();
  }

  function selectPlace(pl, count) {
    markers.forEach((m) => m.getElement().classList.toggle("is-selected", m._pl.id === pl.id));
    opts.onSelectCluster({ items: [{ pl, count }], label: pl.name });
    if (map) {
      const z = map.getZoom();
      const target = z < 4.5 ? 6.8 : Math.max(z, 8.6);
      if (z < target - 0.05) map.flyTo({ center: [pl.lng, pl.lat], zoom: target, speed: 1.15, curve: 1.4, essential: true });
      else map.easeTo({ center: [pl.lng, pl.lat], duration: 360 });
    }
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
    const ranked = markers.map((m) => {
      const p = map.project([m._pl.lng, m._pl.lat]);
      const sel = m.getElement().classList.contains("is-selected");
      return { m, x: p.x, y: p.y, sel, count: m._count };
    }).sort((a, b) => (b.sel - a.sel) || (b.count - a.count));

    const boxes = [];
    for (const item of ranked) {
      const lbl = item.m.getElement().querySelector(".ml-pin-lbl");
      if (!lbl) continue;
      if (item.x < -30 || item.x > w + 30 || item.y < -30 || item.y > h + 30) {
        lbl.style.opacity = "0";
        continue;
      }
      if (pathwaysEnabled && !item.sel && z < 7.5) {
        lbl.style.opacity = "0";
        continue;
      }
      const allow = item.sel || (z >= 7) || (z >= 4.2 && item.count >= 2) || (z >= 2.2 && item.count >= 4) || item.count >= 8;
      if (!allow) { lbl.style.opacity = "0"; continue; }
      const box = { x0: item.x - 42, y0: item.y - 22, x1: item.x + 42, y1: item.y + 4 };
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
