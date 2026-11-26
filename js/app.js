const screens = document.querySelectorAll(".screen");
let history = ["activate"];

function showScreen(route, { fromBack = false } = {}){
  screens.forEach(s => s.hidden = s.dataset.route !== route);
  if(!fromBack) history.push(route);
  if(route === "map") initMap();
  if(route === "locations") fillLocations(GEO_GUARD_DATA.usefulLocations);
  if(route === "emergency") updateEmergencyLocationText();
  if(typeof lucide !== "undefined") lucide.createIcons();
}

document.addEventListener("click", (e) => {
  const navEl = e.target.closest("[data-nav]");
  if(navEl){ showScreen(navEl.dataset.nav); return; }
  const backEl = e.target.closest("[data-back]");
  if(backEl){ showScreen(backEl.dataset.back, { fromBack: true }); return; }
});

document.getElementById("btn-scan").addEventListener("click", () => showScreen("consent"));
document.getElementById("btn-consent").addEventListener("click", () => showScreen("home"));

function fillHome(){
  const { vehicle, rate } = GEO_GUARD_DATA.session;
  document.getElementById("veh-name").textContent = vehicle.name;
  document.getElementById("veh-rate").textContent = rate;
  document.getElementById("veh-seats").textContent = vehicle.seats + " Seats";
  document.getElementById("veh-trans").textContent = vehicle.transmission;
  document.getElementById("veh-fuel").textContent = vehicle.fuel;
  document.getElementById("session-eta-badge").textContent = GEO_GUARD_DATA.route.etaMin + " m";
  document.getElementById("stat-distance").textContent = GEO_GUARD_DATA.route.distanceKm + " km";
  document.getElementById("stat-zones").textContent =
    GEO_GUARD_DATA.riskZones.length + GEO_GUARD_DATA.dangerShortcuts.length;
}

const LEVEL_COLOR = { red: "#E5484D", orange: "#F2994A", grey: "#9AA0A8", blue: "#2E63B8" };

const SIMULATED_TRIP_DURATION_MS = 30000;
const SIMULATED_TRIP_PAUSE_MS = 1500;

let map = null;
let simulatedMarker = null;
let simulatedMarkerDanger = null;
let recommendedSimulator = null;
let dangerSimulator = null;
let pulseTimer = null;
const pulseCircles = [];

let routeOriginMarker = null;
let routeDestMarker = null;
let liveRouteStats = null;
let routeRiskCount = null;

let routeLineOverlays = [];

let selectedDestinationId = GEO_GUARD_DATA.sampleRoutes[0].id;

function toRad(d){ return d * Math.PI / 180; }

function pathMidpoint(path){
  return path[Math.floor(path.length / 2)];
}

function segmentListMidpoint(segments){
  const midSeg = segments[Math.floor(segments.length / 2)];
  const midPoint = midSeg.path[Math.floor(midSeg.path.length / 2)];
  return { lat: midPoint[0], lng: midPoint[1] };
}

function bearingCompassLabel(fromArr, toArr){
  const lat1 = toRad(fromArr[0]), lat2 = toRad(toArr[0]);
  const dLng = toRad(toArr[1] - fromArr[1]);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  const dirs = ["Northbound", "Northeastbound", "Eastbound", "Southeastbound", "Southbound", "Southwestbound", "Westbound", "Northwestbound"];
  return dirs[Math.round(bearing / 45) % 8];
}

function findEntityById(id){
  return GEO_GUARD_DATA.riskZones.find(z => z.id === id) || GEO_GUARD_DATA.dangerShortcuts.find(s => s.id === id);
}

function svgIconUrl(svg){
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function dangerIcon(level){
  const color = LEVEL_COLOR[level];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34">
    <circle cx="17" cy="17" r="13" fill="${color}" stroke="white" stroke-width="3"/>
    <text x="17" y="22" font-size="16" font-weight="bold" text-anchor="middle" fill="white" font-family="Arial">!</text>
  </svg>`;
  return {
    url: svgIconUrl(svg),
    scaledSize: new google.maps.Size(34, 34),
    anchor: new google.maps.Point(17, 17)
  };
}

function dotIcon(color){
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18">
    <circle cx="9" cy="9" r="7" fill="${color}" stroke="white" stroke-width="3"/>
  </svg>`;
  return {
    url: svgIconUrl(svg),
    scaledSize: new google.maps.Size(18, 18),
    anchor: new google.maps.Point(9, 9)
  };
}

function pinIcon(color){
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="38" viewBox="0 0 28 38">
    <path d="M14 0C6.3 0 0 6.3 0 14c0 10.5 14 24 14 24s14-13.5 14-24C28 6.3 21.7 0 14 0z" fill="${color}"/>
    <circle cx="14" cy="14" r="5.5" fill="white"/>
  </svg>`;
  return {
    url: svgIconUrl(svg),
    scaledSize: new google.maps.Size(28, 38),
    anchor: new google.maps.Point(14, 38)
  };
}

function routeLabelIcon(text, bgColor){
  const paddingX = 14;
  const charWidth = 6.6;
  const width = Math.round(text.length * charWidth) + paddingX * 2;
  const height = 26;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${(height - 2) / 2}" fill="${bgColor}" stroke="white" stroke-width="2"/>
    <text x="${width / 2}" y="${height / 2 + 4}" font-size="12" font-weight="700" text-anchor="middle" fill="white" font-family="Arial, sans-serif">${text}</text>
  </svg>`;
  return {
    url: svgIconUrl(svg),
    scaledSize: new google.maps.Size(width, height),
    anchor: new google.maps.Point(width / 2, height / 2)
  };
}

function registerPulse(centerArr, level, baseRadius){
  if(level !== "red") return null;
  const circle = new google.maps.Circle({
    center: { lat: centerArr[0], lng: centerArr[1] },
    radius: baseRadius,
    strokeWeight: 0,
    fillColor: LEVEL_COLOR[level],
    fillOpacity: 0.35,
    clickable: false,
    zIndex: 2,
    map: map
  });
  const entry = { circle, base: baseRadius, phase: Math.random() * Math.PI * 2 };
  pulseCircles.push(entry);
  return entry;
}

function startPulseLoop(){
  if(pulseTimer) return;
  pulseTimer = setInterval(() => {
    const t = Date.now() / 500;
    pulseCircles.forEach(p => {
      const s = (Math.sin(t + p.phase) + 1) / 2;
      p.circle.setRadius(p.base * (1 + s * 0.6));
      p.circle.setOptions({ fillOpacity: 0.35 * (1 - s) + 0.05 });
    });
  }, 60);
}

function loadGoogleMapsScript(){
  return new Promise((resolve, reject) => {
    if(window.google && window.google.maps){ resolve(); return; }
    if(!GOOGLE_MAPS_API_KEY || GOOGLE_MAPS_API_KEY === "YOUR_API_KEY_HERE"){
      reject(new Error("missing-key"));
      return;
    }
    window.gm_authFailure = () => {
      const warning = document.getElementById("map-key-warning");
      if(warning) warning.hidden = false;
    };
    window.__onGoogleMapsLoaded = () => resolve();
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_API_KEY)}&libraries=geometry&callback=__onGoogleMapsLoaded`;
    script.async = true;
    script.onerror = () => reject(new Error("load-failed"));
    document.head.appendChild(script);
  });
}

async function initMap(){
  if(map){ google.maps.event.trigger(map, "resize"); return; }
  try{
    await loadGoogleMapsScript();
  } catch(err){
    document.getElementById("map-key-warning").hidden = false;
    return;
  }
  document.getElementById("map-key-warning").hidden = true;
  buildMap();
}

function buildMap(){
  const { currentLocation } = GEO_GUARD_DATA.route;
  map = new google.maps.Map(document.getElementById("map-canvas"), {
    center: { lat: currentLocation[0], lng: currentLocation[1] },
    zoom: 12,
    disableDefaultUI: true,
    zoomControl: true,
    clickableIcons: false
  });

  simulatedMarker = new google.maps.Marker({
    position: { lat: currentLocation[0], lng: currentLocation[1] },
    map: map,
    icon: dotIcon("#2E63B8"),
    title: "You are here (simulated — safest route)"
  });
  simulatedMarkerDanger = new google.maps.Marker({
    position: { lat: currentLocation[0], lng: currentLocation[1] },
    map: null,
    icon: dotIcon(LEVEL_COLOR.red),
    title: "Simulated vehicle — dangerous shortcut"
  });
  recommendedSimulator = createRouteSimulator(() => simulatedMarker);
  dangerSimulator = createRouteSimulator(() => simulatedMarkerDanger);

  GEO_GUARD_DATA.riskZones.forEach(zone => {
    zone._circle = new google.maps.Circle({
      center: { lat: zone.center[0], lng: zone.center[1] },
      radius: zone.radiusM,
      strokeColor: LEVEL_COLOR[zone.level],
      strokeWeight: 2,
      fillColor: LEVEL_COLOR[zone.level],
      fillOpacity: 0.28,
      zIndex: 1,
      map: map
    });
    zone._circle.addListener("click", () => openRiskSheet(zone));
    zone._marker = new google.maps.Marker({
      position: { lat: zone.center[0], lng: zone.center[1] },
      map: map,
      icon: dangerIcon(zone.level),
      title: zone.name
    });
    zone._marker.addListener("click", () => openRiskSheet(zone));
    registerPulse(zone.center, zone.level, zone.radiusM);
  });

  GEO_GUARD_DATA.dangerShortcuts.forEach(shortcut => {
    shortcut.path = shortcut.fallbackPath;
    drawShortcutGeometry(shortcut);
  });

  startPulseLoop();
  renderSelectedRoute();
}

function drawShortcutGeometry(shortcut){
  const latlngs = shortcut.path.map(p => ({ lat: p[0], lng: p[1] }));
  shortcut._haloLine = new google.maps.Polyline({ path: latlngs, strokeColor: "#ffffff", strokeWeight: 11, strokeOpacity: 0.95, zIndex: 10, map: map });
  shortcut._colorLine = new google.maps.Polyline({ path: latlngs, strokeColor: LEVEL_COLOR[shortcut.level], strokeWeight: 7, strokeOpacity: 1, zIndex: 11, map: map });
  shortcut._colorLine.addListener("click", () => openRiskSheet(shortcut));
  shortcut._dashLine = new google.maps.Polyline({
    path: latlngs,
    strokeOpacity: 0,
    zIndex: 12,
    clickable: false,
    icons: [{
      icon: { path: "M 0,-1 0,1", strokeOpacity: 1, strokeColor: "#ffffff", scale: 3 },
      offset: "0",
      repeat: "16px"
    }],
    map: map
  });
  const mid = pathMidpoint(shortcut.path);
  shortcut._marker = new google.maps.Marker({
    position: { lat: mid[0], lng: mid[1] },
    map: map,
    icon: dangerIcon(shortcut.level),
    title: shortcut.name
  });
  shortcut._marker.addListener("click", () => openRiskSheet(shortcut));
  shortcut._pulseEntry = registerPulse(mid, shortcut.level, 220);
}

function getSelectedDestination(){
  return GEO_GUARD_DATA.sampleRoutes.find(r => r.id === selectedDestinationId);
}

function clearRouteOverlays(){
  routeLineOverlays.forEach(o => o.setMap(null));
  routeLineOverlays = [];
  if(routeOriginMarker){ routeOriginMarker.setMap(null); routeOriginMarker = null; }
  if(routeDestMarker){ routeDestMarker.setMap(null); routeDestMarker = null; }
}

function createRouteSimulator(getMarker){
  let animFrame = null;
  let restartTimer = null;

  function stop(){
    if(animFrame){ cancelAnimationFrame(animFrame); animFrame = null; }
    if(restartTimer){ clearTimeout(restartTimer); restartTimer = null; }
  }

  function start(fullPath){
    stop();
    const marker = getMarker();
    if(!fullPath || fullPath.length < 2 || !marker) return;

    const cumulative = [0];
    for(let i = 1; i < fullPath.length; i++){
      const d = google.maps.geometry.spherical.computeDistanceBetween(
        new google.maps.LatLng(fullPath[i - 1].lat, fullPath[i - 1].lng),
        new google.maps.LatLng(fullPath[i].lat, fullPath[i].lng)
      );
      cumulative.push(cumulative[i - 1] + d);
    }
    const total = cumulative[cumulative.length - 1];
    const startTime = performance.now();

    function step(now){
      const fraction = Math.min((now - startTime) / SIMULATED_TRIP_DURATION_MS, 1);
      const targetDist = fraction * total;
      let idx = 0;
      while(idx < cumulative.length - 2 && cumulative[idx + 1] < targetDist) idx++;
      const segStart = cumulative[idx], segEnd = cumulative[idx + 1];
      const segFraction = segEnd > segStart ? (targetDist - segStart) / (segEnd - segStart) : 0;
      const a = fullPath[idx], b = fullPath[idx + 1];
      marker.setPosition({
        lat: a.lat + (b.lat - a.lat) * segFraction,
        lng: a.lng + (b.lng - a.lng) * segFraction
      });

      if(fraction < 1){
        animFrame = requestAnimationFrame(step);
      } else {
        restartTimer = setTimeout(() => start(fullPath), SIMULATED_TRIP_PAUSE_MS);
      }
    }
    animFrame = requestAnimationFrame(step);
  }

  return { start, stop };
}

function renderSelectedRoute(){
  clearRouteOverlays();
  const dest = getSelectedDestination();
  const bounds = new google.maps.LatLngBounds();
  const recommendedOption = dest.options.find(o => o.routeType === "recommended") || dest.options[0];

  const recLatLngs = recommendedOption.segments.flatMap(s => s.path).map(p => ({ lat: p[0], lng: p[1] }));
  recLatLngs.forEach(p => bounds.extend(p));
  const recFlaggedCount = recommendedOption.segments.filter(s => s.level === "red" || s.level === "orange").length;

  const recLine = new google.maps.Polyline({
    path: recLatLngs, strokeColor: LEVEL_COLOR.blue, strokeWeight: 5, strokeOpacity: 0.9, zIndex: 4, map: map
  });
  recLine.set("title", `${optionLabel(recommendedOption)} — ${t("route.badgeRecommended")}`);
  recLine.addListener("click", () => openRouteSheet(recommendedOption, dest, recFlaggedCount));
  routeLineOverlays.push(recLine);
  routeLineOverlays.push(new google.maps.Marker({
    position: segmentListMidpoint(recommendedOption.segments),
    map: map,
    icon: routeLabelIcon(t("route.safest"), LEVEL_COLOR.blue),
    zIndex: 20,
    clickable: false
  }));

  let hasShortcut = false;

  dest.options.forEach(opt => {
    if(opt === recommendedOption) return;
    const isShortcut = opt.routeType === "shortcut";
    const divergentSegments = opt.segments.filter(s => s.divergent);
    const segsToShow = divergentSegments.length ? divergentSegments : opt.segments;
    const latlngs = segsToShow.flatMap(s => s.path).map(p => ({ lat: p[0], lng: p[1] }));
    latlngs.forEach(p => bounds.extend(p));
    const flaggedCount = opt.segments.filter(s => s.level === "red" || s.level === "orange").length;
    const altColor = isShortcut ? LEVEL_COLOR.red : LEVEL_COLOR.orange;

    routeLineOverlays.push(new google.maps.Polyline({
      path: latlngs, strokeColor: "#ffffff", strokeWeight: 9, strokeOpacity: 0.9, zIndex: 5, map: map
    }));
    const line = new google.maps.Polyline({
      path: latlngs, strokeColor: altColor, strokeWeight: 6, strokeOpacity: 0.95, zIndex: 6, map: map
    });
    line.set("title", `${optionLabel(opt)} — ${isShortcut ? t("route.badgeShortcut") : t("route.alternative")}`);
    line.addListener("click", () => openRouteSheet(opt, dest, flaggedCount));
    routeLineOverlays.push(line);
    routeLineOverlays.push(new google.maps.Marker({
      position: segmentListMidpoint(segsToShow),
      map: map,
      icon: routeLabelIcon(isShortcut ? t("route.dangerous") : t("route.alternative"), altColor),
      zIndex: 21,
      clickable: false
    }));

    if(isShortcut){
      hasShortcut = true;
      simulatedMarkerDanger.setMap(map);
      const dangerFullPath = opt.segments.flatMap(s => s.path).map(p => ({ lat: p[0], lng: p[1] }));
      dangerSimulator.start(dangerFullPath);
    }
  });

  if(!hasShortcut){
    simulatedMarkerDanger.setMap(null);
    dangerSimulator.stop();
  }

  const firstSeg = recommendedOption.segments[0];
  const lastSeg = recommendedOption.segments[recommendedOption.segments.length - 1];
  const startPoint = firstSeg.path[0];
  const endPoint = lastSeg.path[lastSeg.path.length - 1];
  routeOriginMarker = new google.maps.Marker({ position: { lat: startPoint[0], lng: startPoint[1] }, map: map, icon: dotIcon("#2E63B8"), title: "Start" });
  routeDestMarker = new google.maps.Marker({ position: { lat: endPoint[0], lng: endPoint[1] }, map: map, icon: pinIcon("#1C3F7A"), title: destLabel(dest) });

  map.fitBounds(bounds, 40);

  liveRouteStats = { distanceKm: recommendedOption.distanceKm, etaMin: recommendedOption.etaMin };
  routeRiskCount = recFlaggedCount;
  refreshHomeRouteStats();

  recommendedSimulator.start(recLatLngs);
}

function optionLabel(opt){ return t("option." + opt.id + ".label"); }
function optionNote(opt){ return t("option." + opt.id + ".note"); }
function destLabel(dest){ return t("dest." + dest.id + ".label"); }

function openRouteSheet(option, dest, flaggedCount){
  const sheet = document.getElementById("zone-sheet");
  const content = document.getElementById("zone-sheet-content");
  const isShortcut = option.routeType === "shortcut";
  const badgeColor = isShortcut ? LEVEL_COLOR.red : LEVEL_COLOR.blue;
  const badgeLabel = isShortcut ? t("route.badgeShortcut") : t("route.badgeRecommended");
  const sectionWord = flaggedCount === 1 ? t("route.flaggedSection") : t("route.flaggedSections");

  const segmentRows = option.segments.map((seg, i) => `
    <div class="route-seg-row" data-seg-index="${i}">
      <span class="level-tag" style="background:${LEVEL_COLOR[seg.level]};">${seg.level.toUpperCase()}</span>
      <span class="route-seg-name">${seg.name}</span>
      <span class="route-seg-chevron" data-lucide="chevron-right"></span>
    </div>
  `).join("");

  content.innerHTML = `
    <span class="level-tag" style="display:inline-block;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:${badgeColor};">${badgeLabel}</span>
    <h3 style="margin:10px 0 2px;">${optionLabel(option)}</h3>
    <p class="small muted" style="margin:0 0 10px;">${t("route.to")} ${destLabel(dest)} · ${option.distanceKm} km · ${option.etaMin} min · ${flaggedCount} ${sectionWord}</p>
    <div class="callout${isShortcut ? " warn" : ""}" style="margin-bottom:14px;">${optionNote(option)}</div>
    <div class="eyebrow" style="margin-bottom:8px;">${t("route.sectionsHeader")}</div>
    <div>${segmentRows}</div>
  `;
  sheet.hidden = false;

  content.querySelectorAll(".route-seg-row").forEach(row => {
    row.addEventListener("click", () => openSegmentSheet(option.segments[parseInt(row.dataset.segIndex, 10)]));
  });
  if(typeof lucide !== "undefined") lucide.createIcons();
}

function openSegmentSheet(seg){
  const sheet = document.getElementById("zone-sheet");
  const content = document.getElementById("zone-sheet-content");
  const direction = bearingCompassLabel(seg.path[0], seg.path[seg.path.length - 1]);
  const entity = seg.matchedEntityId ? findEntityById(seg.matchedEntityId) : null;
  let body;
  if(entity && (seg.level === "red" || seg.level === "orange")){
    body = `
      <div class="stat-block">
        <div class="mini"><div class="k">${t("label.category")}</div><div class="v">${entity.category}</div></div>
        <div class="mini"><div class="k">${t("label.incidentCount")}</div><div class="v">${entity.incidentCount}</div></div>
        <div class="mini"><div class="k">${t("label.reportingPeriod")}</div><div class="v">${entity.reportingPeriod}</div></div>
        <div class="mini"><div class="k">${t("label.lastUpdate")}</div><div class="v">${entity.lastUpdate}</div></div>
      </div>
      <p class="small muted"><strong>${t("label.scope")}:</strong> ${entity.scope}</p>
      <p class="small muted"><strong>${t("label.source")}:</strong> ${entity.source}</p>
      <p class="small muted"><strong>${t("label.verification")}:</strong> ${entity.verification}</p>
      <div class="eyebrow" style="margin-top:10px;">${t("sheet.precautions")}</div>
      <ul class="bullet-list">${entity.precautions.map(p => `<li>${p}</li>`).join("")}</ul>
    `;
  } else if(entity && seg.level === "grey"){
    body = `
      <p class="small">${t("sheet.noSpecificData")}</p>
      <p class="small muted">${t("sheet.areaContextIntro", { name: entity.name })}</p>
      <p class="small muted"><strong>${t("sheet.contextCategory")}:</strong> ${entity.category}</p>
      <p class="small muted"><strong>${t("label.reportingPeriod")}:</strong> ${entity.reportingPeriod}</p>
      <p class="small muted"><strong>${t("label.source")}:</strong> ${entity.source}</p>
      <div class="callout" style="margin-top:10px;">${t("sheet.greyMeaning")}</div>
    `;
  } else if(seg.level === "blue"){
    body = `
      <p class="small">${t("sheet.monitoredHighway")}</p>
      <div class="callout" style="margin-top:10px;">${t("sheet.blueMeaning")}</div>
    `;
  } else {
    body = `
      <p class="small">${t("sheet.noDataAvailable")}</p>
      <div class="callout" style="margin-top:10px;">${t("sheet.absenceNotEvidence")}</div>
    `;
  }

  content.innerHTML = `
    <span class="level-tag ${seg.level}" style="display:inline-block;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:${LEVEL_COLOR[seg.level]};">${seg.level.toUpperCase()} · ${t("segment.badgeRouteSegment")}</span>
    <h3 style="margin:10px 0 2px;">${seg.name}</h3>
    <p class="small muted" style="margin:0 0 10px;">${direction}</p>
    ${body}
    <div class="callout" style="margin-top:12px;">${t("route.hardcodedNote")}</div>
  `;
  sheet.hidden = false;
}

function refreshHomeRouteStats(){
  const distEl = document.getElementById("stat-distance");
  const etaEl = document.getElementById("session-eta-badge");
  const zonesEl = document.getElementById("stat-zones");
  if(liveRouteStats){
    distEl.textContent = liveRouteStats.distanceKm + " km";
    etaEl.textContent = liveRouteStats.etaMin + " m";
  }
  if(routeRiskCount !== null){
    zonesEl.textContent = routeRiskCount;
  }
}

function openRiskSheet(entity){
  const sheet = document.getElementById("zone-sheet");
  const content = document.getElementById("zone-sheet-content");
  const kindLabel = entity.path ? (entity.level === "grey" ? t("segment.badgeNamedRoadLimited") : t("segment.badgeNamedRiskRoad")) : t("segment.badgeRiskArea");
  content.innerHTML = `
    <span class="level-tag ${entity.level}" style="display:inline-block;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:${LEVEL_COLOR[entity.level]};">${entity.level.toUpperCase()} · ${kindLabel}</span>
    <h3 style="margin:10px 0 4px;">${entity.name}</h3>
    <div class="stat-block">
      <div class="mini"><div class="k">${t("label.category")}</div><div class="v">${entity.category}</div></div>
      <div class="mini"><div class="k">${t("label.incidentCount")}</div><div class="v">${entity.incidentCount}</div></div>
      <div class="mini"><div class="k">${t("label.reportingPeriod")}</div><div class="v">${entity.reportingPeriod}</div></div>
      <div class="mini"><div class="k">${t("label.lastUpdate")}</div><div class="v">${entity.lastUpdate}</div></div>
    </div>
    <p class="small muted"><strong>${t("label.scope")}:</strong> ${entity.scope}</p>
    <p class="small muted"><strong>${t("label.source")}:</strong> ${entity.source}</p>
    <p class="small muted"><strong>${t("label.verification")}:</strong> ${entity.verification}</p>
    <div class="eyebrow" style="margin-top:10px;">${t("sheet.precautions")}</div>
    <ul class="bullet-list">${entity.precautions.map(p => `<li>${p}</li>`).join("")}</ul>
    <div class="callout" style="margin-top:12px;">${t("sheet.historicalIndicator")}</div>
  `;
  sheet.hidden = false;
}
document.querySelector(".sheet-handle").addEventListener("click", () => {
  document.getElementById("zone-sheet").hidden = true;
});

document.getElementById("recenter-btn").addEventListener("click", () => {
  if(!map) return;
  const c = GEO_GUARD_DATA.route.currentLocation;
  map.setCenter({ lat: c[0], lng: c[1] });
  map.setZoom(12);
});

function fillRiskIntel(){
  const levelColor = { red: t("risk.badgeHigherRisk"), orange: t("risk.badgeElevated") };
  const zoneCards = GEO_GUARD_DATA.riskZones.map(z => `
    <div class="card risk-card">
      <span class="level-tag ${z.level}">${levelColor[z.level] || z.level}</span>
      <h3 style="margin:4px 0 8px; font-size:16px;">${z.name}</h3>
      <div class="stat-block">
        <div class="mini"><div class="k">${t("label.category")}</div><div class="v">${z.category}</div></div>
        <div class="mini"><div class="k">${t("label.incidentCount")}</div><div class="v">${z.incidentCount}</div></div>
      </div>
      <p class="small muted"><strong>${t("label.period")}:</strong> ${z.reportingPeriod}</p>
      <p class="small muted"><strong>${t("label.scope")}:</strong> ${z.scope}</p>
      <p class="small muted"><strong>${t("label.source")}:</strong> ${z.source}</p>
    </div>
  `).join("");

  const shortcutLabel = { red: t("risk.badgeNamedRoad"), orange: t("risk.badgeNamedRoad"), grey: t("risk.badgeNamedRoadLimited") };
  const shortcutCards = GEO_GUARD_DATA.dangerShortcuts.map(s => `
    <div class="card risk-card">
      <span class="level-tag ${s.level}">${shortcutLabel[s.level] || s.level}</span>
      <h3 style="margin:4px 0 8px; font-size:16px;">${s.name}</h3>
      <div class="stat-block">
        <div class="mini"><div class="k">${t("label.category")}</div><div class="v">${s.category}</div></div>
        <div class="mini"><div class="k">${t("label.incidentCount")}</div><div class="v">${s.incidentCount}</div></div>
      </div>
      <p class="small muted"><strong>${t("label.period")}:</strong> ${s.reportingPeriod}</p>
      <p class="small muted"><strong>${t("label.scope")}:</strong> ${s.scope}</p>
      <p class="small muted"><strong>${t("label.source")}:</strong> ${s.source}</p>
    </div>
  `).join("");

  const generalCards = GEO_GUARD_DATA.generalStats.map(s => `
    <div class="card risk-card">
      <span class="level-tag grey">${t("risk.badgeGeneral")}</span>
      <h3 style="margin:4px 0 8px; font-size:16px;">${s.title}</h3>
      <p class="small"><strong>${s.value}</strong></p>
      <p class="small muted"><strong>${t("label.period")}:</strong> ${s.period}</p>
      <p class="small muted"><strong>${t("label.scope")}:</strong> ${s.scope}</p>
      <p class="small muted"><strong>${t("label.source")}:</strong> ${s.source}</p>
    </div>
  `).join("");

  document.getElementById("risk-list").innerHTML = `
    <div class="callout" style="margin-bottom:16px;">${t("risk.callout")}</div>
    ${zoneCards}${shortcutCards}${generalCards}
  `;
}

function fillEmergencyContacts(){
  document.getElementById("contact-list").innerHTML = GEO_GUARD_DATA.emergencyContacts.map(c => `
    <div class="contact-row">
      <div>
        <div class="label">${t("contact." + c.id + ".label")}</div>
        <div class="note">${t("contact." + c.id + ".note")}</div>
      </div>
      <a class="call-btn" href="tel:${c.tel}">${t("emergency.callBtn")} ${c.value}</a>
    </div>
  `).join("");
}

const ISSUE_RECOMMENDATIONS = {
  collision: { contactId: "pecc" },
  medical: { contactId: "cell" },
  security: { contactId: "cell" },
  theft: { contactId: "pecc" },
  breakdown: { contactId: "roadside" },
  flattire: { contactId: "roadside" },
  obstruction: { contactId: "pecc" },
  wildlife: { contactId: "pecc" }
};

function showRecommendedAction(issue){
  const rec = ISSUE_RECOMMENDATIONS[issue];
  const container = document.getElementById("recommended-action");
  if(!rec){ container.hidden = true; return; }
  const contact = GEO_GUARD_DATA.emergencyContacts.find(c => c.id === rec.contactId) || GEO_GUARD_DATA.emergencyContacts[0];
  container.innerHTML = `
    <div class="recommended-card">
      <div class="eyebrow">${t("emergency.recommended")}</div>
      <h3>${t("issue." + issue + ".title")}</h3>
      <p>${t("issue." + issue + ".note")}</p>
      <a class="call-btn-big" href="tel:${contact.tel}">${t("emergency.callBtn")} ${t("contact." + contact.id + ".label")} · ${contact.value}</a>
    </div>
  `;
  container.hidden = false;
  container.scrollIntoView({ behavior: "smooth", block: "center" });
}

document.querySelectorAll(".emergency-circle-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".emergency-circle-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    showRecommendedAction(btn.dataset.issue);
  });
});

function fillLocations(list){
  const groups = {};
  list.forEach(loc => {
    groups[loc.category] = groups[loc.category] || [];
    groups[loc.category].push(loc);
  });
  let html = "";
  Object.keys(groups).forEach(cat => {
    html += `<div class="loc-group-title">${cat}</div>`;
    groups[cat].forEach(loc => {
      html += `
        <div class="loc-row">
          <div class="name">${loc.name}</div>
          <div class="addr">${loc.address}</div>
          <div class="dist">${loc.distanceKm} km away</div>
        </div>`;
    });
  });
  document.getElementById("locations-list").innerHTML = html;
}

function updateEmergencyLocationText(){
  const el = document.getElementById("emergency-location");
  el.textContent = t("emergency.locationSimulated", { place: GEO_GUARD_DATA.route.from });
}

document.getElementById("btn-share").addEventListener("click", () => {
  const name = document.getElementById("contact-name").value.trim();
  const phone = document.getElementById("contact-phone").value.trim();
  const result = document.getElementById("share-result");
  if(!name || !phone){
    result.textContent = t("trusted.errMissing");
    return;
  }
  if(!document.getElementById("share-toggle").checked){
    result.textContent = t("trusted.errToggleOff");
    return;
  }
  const code = Math.random().toString(36).slice(2, 8);
  result.textContent = t("trusted.shareResult", { name, link: `geoguard.app/share/${code}` });
});

document.getElementById("btn-end-session").addEventListener("click", () => {
  if(confirm(t("settings.endSessionConfirm"))){
    showScreen("activate", { fromBack: true });
  }
});

function applyStaticTranslations(){
  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
}

function refreshTranslatedContent(){
  applyStaticTranslations();
  fillRiskIntel();
  fillEmergencyContacts();
  const activeIssueBtn = document.querySelector(".emergency-circle-btn.active");
  if(activeIssueBtn) showRecommendedAction(activeIssueBtn.dataset.issue);
  if(map) renderSelectedRoute();
  if(typeof lucide !== "undefined") lucide.createIcons();
}

const LANGUAGE_STORAGE_KEY = "geoguard_language";
const languageSelect = document.getElementById("language-select");
try{
  const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if(savedLanguage && TRANSLATIONS[savedLanguage]){
    currentLanguage = savedLanguage;
    languageSelect.value = savedLanguage;
  }
} catch(err){ /* localStorage unavailable (private browsing, etc.) */ }
languageSelect.addEventListener("change", () => {
  currentLanguage = TRANSLATIONS[languageSelect.value] ? languageSelect.value : "en";
  try{ localStorage.setItem(LANGUAGE_STORAGE_KEY, currentLanguage); } catch(err){ /* ignore */ }
  refreshTranslatedContent();
});

applyStaticTranslations();
fillHome();
fillRiskIntel();
fillEmergencyContacts();
fillLocations(GEO_GUARD_DATA.usefulLocations);
showScreen("activate");
