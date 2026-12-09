const surabayaTimurBounds = L.latLngBounds(
  [-7.345, 112.745],
  [-7.225, 112.845]
);

const map = L.map("map", {
  center: [-7.2824, 112.7949],
  zoom: 14,
  minZoom: 12,
  maxBounds: surabayaTimurBounds,
  maxBoundsViscosity: 1.0,
});

L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
  attribution: "Tiles &copy; Esri &mdash; Source: Esri, OpenStreetMap contributors",
  maxZoom: 19,
}).addTo(map);

const FIXED_PLACES = [
  { id: "its", name: "ITS", lat: -7.2824, lng: 112.7949 },
  { id: "galaxy", name: "Galaxy Mall", lat: -7.2756, lng: 112.7806 },
  { id: "pakuwon", name: "Pakuwon City", lat: -7.2747, lng: 112.8065 },
  { id: "hangtuah", name: "Universitas Hang Tuah", lat: -7.293378, lng: 112.792538 },
  { id: "kogu", name: "Kogu Space", lat: -7.289413, lng: 112.776617 },
];

const GRAPH_CONNECTIONS = [
  ["its", "galaxy"],
  ["its", "pakuwon"],
  ["its", "kogu"],
  ["galaxy", "kogu"],
  ["pakuwon", "kogu"],
  ["kogu", "hangtuah"],
  ["pakuwon", "hangtuah"],
];

let clickMode = "start";
let algoMode = "order";
let showGraph = false;

let startPoint = null;
let destinations = [];
let routeLayer = null;
let graphLayerGroup = L.layerGroup();
const placeMarkers = {};

const btnModeStart = document.getElementById("mode-start");
const btnModeDest = document.getElementById("mode-dest");
const hintText = document.getElementById("hint-text");
const startLabel = document.getElementById("start-label");
const destListEl = document.getElementById("dest-list");

const btnAlgoOrder = document.getElementById("algo-order");
const btnAlgoGreedy = document.getElementById("algo-greedy");
const btnAlgoDijkstra = document.getElementById("algo-dijkstra");
const btnGraph = document.getElementById("btn-graph");
const btnCalc = document.getElementById("btn-calc");
const btnSample = document.getElementById("btn-sample");
const btnClear = document.getElementById("btn-clear");

const resultEmpty = document.getElementById("result-empty");
const resultContent = document.getElementById("result-content");
const totalDistanceEl = document.getElementById("total-distance");
const segmentListEl = document.getElementById("segment-list");
const treeSectionEl = document.getElementById("tree-section");
const treeOutputEl = document.getElementById("tree-output");

function haversineDistance(p1, p2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(p2.lat - p1.lat);
  const dLng = toRad(p2.lng - p1.lng);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(p1.lat)) *
      Math.cos(toRad(p2.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function getPlaceById(id) {
  return FIXED_PLACES.find((p) => p.id === id);
}

function buildAdjacencyList() {
  const adj = {};
  FIXED_PLACES.forEach((p) => {
    adj[p.id] = [];
  });

  GRAPH_CONNECTIONS.forEach(([u, v]) => {
    const p1 = getPlaceById(u);
    const p2 = getPlaceById(v);
    const weight = haversineDistance(p1, p2);
    adj[u].push({ node: v, weight });
    adj[v].push({ node: u, weight });
  });

  return adj;
}

const ADJACENCY_LIST = buildAdjacencyList();

function drawGraphEdges() {
  graphLayerGroup.clearLayers();
  GRAPH_CONNECTIONS.forEach(([u, v]) => {
    const p1 = getPlaceById(u);
    const p2 = getPlaceById(v);
    L.polyline(
      [
        [p1.lat, p1.lng],
        [p2.lat, p2.lng],
      ],
      {
        color: "#888888",
        weight: 2,
        opacity: 0.7,
        dashArray: "4, 4",
      }
    ).addTo(graphLayerGroup);
  });
}

function toggleGraph() {
  showGraph = !showGraph;
  if (showGraph) {
    drawGraphEdges();
    graphLayerGroup.addTo(map);
    btnGraph.className = "btn btn-active btn-full";
    btnGraph.textContent = "Sembunyikan Garis Graph";
  } else {
    map.removeLayer(graphLayerGroup);
    btnGraph.className = "btn btn-outline btn-full";
    btnGraph.textContent = "Tampilkan Garis Graph";
  }
}

function createCustomIcon(text, isStart) {
  return L.divIcon({
    className: "",
    html: `<div class="custom-marker ${isStart ? "marker-start" : "marker-dest"}">${text}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function updateMarkerIcons() {
  FIXED_PLACES.forEach((place) => {
    const marker = placeMarkers[place.id];
    if (!marker) return;

    if (startPoint && startPoint.id === place.id) {
      marker.setIcon(createCustomIcon("S", true));
    } else {
      const destIdx = destinations.findIndex((d) => d.id === place.id);
      if (destIdx !== -1) {
        marker.setIcon(createCustomIcon(String(destIdx + 1), false));
      } else {
        marker.setIcon(createCustomIcon("•", false));
      }
    }
  });
}

function setStartPoint(place) {
  destinations = destinations.filter((d) => d.id !== place.id);
  startPoint = { id: place.id, label: place.name, lat: place.lat, lng: place.lng };
  startLabel.textContent = place.name;

  renderDestinationList();
  updateMarkerIcons();
  setClickMode("dest");
  clearRouteLine();
}

function addDestination(place) {
  if (startPoint && startPoint.id === place.id) {
    alert(`${place.name} sudah dipilih sebagai Titik Awal.`);
    return;
  }
  if (destinations.some((d) => d.id === place.id)) {
    alert(`${place.name} sudah ada di daftar tujuan.`);
    return;
  }

  destinations.push({
    id: place.id,
    label: place.name,
    lat: place.lat,
    lng: place.lng,
  });

  renderDestinationList();
  updateMarkerIcons();
  clearRouteLine();
}

function removeDestination(id) {
  destinations = destinations.filter((d) => d.id !== id);
  renderDestinationList();
  updateMarkerIcons();
  clearRouteLine();
}

function renderDestinationList() {
  destListEl.innerHTML = "";
  destinations.forEach((dest, idx) => {
    const li = document.createElement("li");
    li.className = "dest-item";
    li.innerHTML = `
      <div class="dest-info">
        <span class="badge badge-dest">${idx + 1}</span>
        <span>${dest.label}</span>
      </div>
      <button class="btn-remove" title="Hapus" type="button">&times;</button>
    `;
    li.querySelector(".btn-remove").addEventListener("click", () => {
      removeDestination(dest.id);
    });
    destListEl.appendChild(li);
  });
}

function calculateInOrderRoute(start, dests) {
  return [start, ...dests];
}

function calculateGreedyRoute(start, dests) {
  const unvisited = [...dests];
  const route = [start];
  let current = start;

  while (unvisited.length > 0) {
    let nearestIdx = 0;
    let minDist = haversineDistance(current, unvisited[0]);

    for (let i = 1; i < unvisited.length; i++) {
      const dist = haversineDistance(current, unvisited[i]);
      if (dist < minDist) {
        minDist = dist;
        nearestIdx = i;
      }
    }

    const nextPoint = unvisited.splice(nearestIdx, 1)[0];
    route.push(nextPoint);
    current = nextPoint;
  }

  return route;
}

function runDijkstra(startId) {
  const distances = {};
  const previous = {};
  const visited = new Set();

  FIXED_PLACES.forEach((p) => {
    distances[p.id] = Infinity;
    previous[p.id] = null;
  });
  distances[startId] = 0;

  while (visited.size < FIXED_PLACES.length) {
    let currentId = null;
    let minDist = Infinity;

    FIXED_PLACES.forEach((p) => {
      if (!visited.has(p.id) && distances[p.id] < minDist) {
        minDist = distances[p.id];
        currentId = p.id;
      }
    });

    if (currentId === null) break;
    visited.add(currentId);

    ADJACENCY_LIST[currentId].forEach((neighbor) => {
      if (visited.has(neighbor.node)) return;
      const newDist = distances[currentId] + neighbor.weight;
      if (newDist < distances[neighbor.node]) {
        distances[neighbor.node] = newDist;
        previous[neighbor.node] = currentId;
      }
    });
  }

  return { distances, previous };
}

function getShortestPath(startId, endId) {
  const { previous } = runDijkstra(startId);
  const path = [];
  let curr = endId;

  while (curr !== null) {
    const place = getPlaceById(curr);
    path.unshift({
      id: place.id,
      label: place.name,
      lat: place.lat,
      lng: place.lng,
    });
    curr = previous[curr];
  }

  return path;
}

function calculateDijkstraRoute(start, dests) {
  const stops = [start, ...dests];
  const fullRoute = [start];

  for (let i = 0; i < stops.length - 1; i++) {
    const subPath = getShortestPath(stops[i].id, stops[i + 1].id);
    for (let j = 1; j < subPath.length; j++) {
      fullRoute.push(subPath[j]);
    }
  }

  return fullRoute;
}

function buildShortestPathTreeText(startId) {
  const { distances, previous } = runDijkstra(startId);
  const children = {};
  FIXED_PLACES.forEach((p) => {
    children[p.id] = [];
  });

  FIXED_PLACES.forEach((p) => {
    const parent = previous[p.id];
    if (parent !== null) {
      children[parent].push(p.id);
    }
  });

  const lines = [];
  function dfs(nodeId, prefix, isLast) {
    const place = getPlaceById(nodeId);
    const distStr = distances[nodeId].toFixed(2);
    if (nodeId === startId) {
      lines.push(`${place.name} (0.00 km)`);
    } else {
      const connector = isLast ? "└── " : "├── ";
      lines.push(`${prefix}${connector}${place.name} (${distStr} km)`);
    }

    const childList = children[nodeId];
    childList.forEach((childId, idx) => {
      const nextPrefix = nodeId === startId ? "" : prefix + (isLast ? "    " : "│   ");
      dfs(childId, nextPrefix, idx === childList.length - 1);
    });
  }

  dfs(startId, "", true);
  return lines.join("\n");
}

function calculateAndDisplayRoute() {
  if (!startPoint || destinations.length < 2) {
    alert("Pilih 1 Titik Awal dan minimal 2 Titik Tujuan terlebih dahulu.");
    return;
  }

  let orderedPoints;
  if (algoMode === "order") {
    orderedPoints = calculateInOrderRoute(startPoint, destinations);
  } else if (algoMode === "greedy") {
    orderedPoints = calculateGreedyRoute(startPoint, destinations);
  } else {
    orderedPoints = calculateDijkstraRoute(startPoint, destinations);
  }

  clearRouteLine();
  const latLngs = orderedPoints.map((p) => [p.lat, p.lng]);
  routeLayer = L.polyline(latLngs, {
    color: "#000000",
    weight: 4,
    opacity: 0.9,
    dashArray: algoMode === "greedy" ? "8, 6" : null,
  }).addTo(map);

  map.fitBounds(routeLayer.getBounds(), { padding: [40, 40] });

  let totalDistance = 0;
  segmentListEl.innerHTML = "";

  for (let i = 0; i < orderedPoints.length - 1; i++) {
    const from = orderedPoints[i];
    const to = orderedPoints[i + 1];
    const dist = haversineDistance(from, to);
    totalDistance += dist;

    const li = document.createElement("li");
    li.innerHTML = `<strong>${from.label}</strong> &rarr; <strong>${to.label}</strong> : ${dist.toFixed(2)} km`;
    segmentListEl.appendChild(li);
  }

  totalDistanceEl.textContent = `${totalDistance.toFixed(2)} km`;

  if (algoMode === "dijkstra") {
    treeOutputEl.textContent = buildShortestPathTreeText(startPoint.id);
    treeSectionEl.classList.remove("hidden");
  } else {
    treeSectionEl.classList.add("hidden");
  }

  resultEmpty.classList.add("hidden");
  resultContent.classList.remove("hidden");
}

function clearRouteLine() {
  if (routeLayer) {
    map.removeLayer(routeLayer);
    routeLayer = null;
  }
  resultEmpty.classList.remove("hidden");
  resultContent.classList.add("hidden");
}

function setClickMode(mode) {
  clickMode = mode;
  if (mode === "start") {
    btnModeStart.className = "btn btn-active";
    btnModeDest.className = "btn btn-outline";
    hintText.innerHTML = "Klik salah satu lokasi di peta untuk menentukan <strong>Titik Awal</strong>.";
  } else {
    btnModeStart.className = "btn btn-outline";
    btnModeDest.className = "btn btn-active";
    hintText.innerHTML = "Klik lokasi di peta untuk menambah <strong>Titik Tujuan</strong>.";
  }
}

function setAlgoMode(mode) {
  algoMode = mode;
  btnAlgoOrder.className = mode === "order" ? "btn btn-active" : "btn btn-outline";
  btnAlgoGreedy.className = mode === "greedy" ? "btn btn-active" : "btn btn-outline";
  btnAlgoDijkstra.className = mode === "dijkstra" ? "btn btn-active" : "btn btn-outline";
}

function resetAll() {
  startPoint = null;
  startLabel.textContent = "Belum dipilih";
  destinations = [];
  renderDestinationList();
  updateMarkerIcons();
  clearRouteLine();
  setClickMode("start");
}

function loadSampleData() {
  resetAll();
  setStartPoint(FIXED_PLACES[0]);
  addDestination(FIXED_PLACES[1]);
  addDestination(FIXED_PLACES[2]);
  addDestination(FIXED_PLACES[3]);
  addDestination(FIXED_PLACES[4]);
  calculateAndDisplayRoute();
}

FIXED_PLACES.forEach((place) => {
  const marker = L.marker([place.lat, place.lng], {
    icon: createCustomIcon("•", false),
  })
    .addTo(map)
    .bindTooltip(place.name, { direction: "top", offset: [0, -10] });

  marker.on("click", () => {
    if (clickMode === "start") {
      setStartPoint(place);
    } else {
      addDestination(place);
    }
  });

  placeMarkers[place.id] = marker;
});

btnModeStart.addEventListener("click", () => setClickMode("start"));
btnModeDest.addEventListener("click", () => setClickMode("dest"));

btnAlgoOrder.addEventListener("click", () => setAlgoMode("order"));
btnAlgoGreedy.addEventListener("click", () => setAlgoMode("greedy"));
btnAlgoDijkstra.addEventListener("click", () => setAlgoMode("dijkstra"));

btnGraph.addEventListener("click", toggleGraph);
btnCalc.addEventListener("click", calculateAndDisplayRoute);
btnSample.addEventListener("click", loadSampleData);
btnClear.addEventListener("click", resetAll);
