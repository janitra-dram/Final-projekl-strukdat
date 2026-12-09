const surabayaTimurBounds = L.latLngBounds(
  [-7.345, 112.745],
  [-7.225, 112.845]
);

const map = L.map("map", {
  center: [-7.2819, 112.7953],
  zoom: 14,
  minZoom: 12,
  maxBounds: surabayaTimurBounds,
  maxBoundsViscosity: 1.0,
});

L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
  attribution: "Tiles &copy; Esri &mdash; Source: Esri, OpenStreetMap contributors",
  maxZoom: 19,
}).addTo(map);

let clickMode = "start";
let algoMode = "order";

let startPoint = null;
let destinations = [];
let nextDestId = 1;
let routeLayer = null;

const btnModeStart = document.getElementById("mode-start");
const btnModeDest = document.getElementById("mode-dest");
const hintText = document.getElementById("hint-text");
const startLabel = document.getElementById("start-label");
const destListEl = document.getElementById("dest-list");

const btnAlgoOrder = document.getElementById("algo-order");
const btnAlgoGreedy = document.getElementById("algo-greedy");
const btnCalc = document.getElementById("btn-calc");
const btnSample = document.getElementById("btn-sample");
const btnClear = document.getElementById("btn-clear");

const resultEmpty = document.getElementById("result-empty");
const resultContent = document.getElementById("result-content");
const totalDistanceEl = document.getElementById("total-distance");
const segmentListEl = document.getElementById("segment-list");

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

function createCustomIcon(text, isStart) {
  return L.divIcon({
    className: "",
    html: `<div class="custom-marker ${isStart ? "marker-start" : "marker-dest"}">${text}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function setStartPoint(lat, lng) {
  if (startPoint && startPoint.marker) {
    map.removeLayer(startPoint.marker);
  }
  const marker = L.marker([lat, lng], {
    icon: createCustomIcon("S", true),
  })
    .addTo(map)
    .bindPopup("Titik Awal (Start)");

  startPoint = { lat, lng, label: "Titik Awal (S)", marker };
  startLabel.textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

  setClickMode("dest");
  clearRouteLine();
}

function addDestination(lat, lng) {
  const id = nextDestId++;
  const label = `Tujuan ${id}`;
  const marker = L.marker([lat, lng], {
    icon: createCustomIcon(String(id), false),
  })
    .addTo(map)
    .bindPopup(label);

  destinations.push({ id, label, lat, lng, marker });
  renderDestinationList();
  clearRouteLine();
}

function removeDestination(id) {
  const idx = destinations.findIndex((d) => d.id === id);
  if (idx === -1) return;

  map.removeLayer(destinations[idx].marker);
  destinations.splice(idx, 1);
  renderDestinationList();
  clearRouteLine();
}

function renderDestinationList() {
  destListEl.innerHTML = "";
  destinations.forEach((dest) => {
    const li = document.createElement("li");
    li.className = "dest-item";
    li.innerHTML = `
      <div class="dest-info">
        <span class="badge badge-dest">${dest.id}</span>
        <span>${dest.label} (${dest.lat.toFixed(3)}, ${dest.lng.toFixed(3)})</span>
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

function calculateAndDisplayRoute() {
  if (!startPoint || destinations.length < 2) {
    alert("Pilih 1 Titik Awal dan minimal 2 Titik Tujuan terlebih dahulu.");
    return;
  }

  const orderedPoints =
    algoMode === "order"
      ? calculateInOrderRoute(startPoint, destinations)
      : calculateGreedyRoute(startPoint, destinations);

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
    hintText.innerHTML = "Klik peta untuk menentukan <strong>Titik Awal</strong>.";
  } else {
    btnModeStart.className = "btn btn-outline";
    btnModeDest.className = "btn btn-active";
    hintText.innerHTML = "Klik peta untuk menambah <strong>Titik Tujuan</strong>.";
  }
}

function setAlgoMode(mode) {
  algoMode = mode;
  if (mode === "order") {
    btnAlgoOrder.className = "btn btn-active";
    btnAlgoGreedy.className = "btn btn-outline";
  } else {
    btnAlgoOrder.className = "btn btn-outline";
    btnAlgoGreedy.className = "btn btn-active";
  }
}

function resetAll() {
  if (startPoint && startPoint.marker) {
    map.removeLayer(startPoint.marker);
  }
  startPoint = null;
  startLabel.textContent = "Belum dipilih";

  destinations.forEach((d) => map.removeLayer(d.marker));
  destinations = [];
  nextDestId = 1;
  renderDestinationList();

  clearRouteLine();
  setClickMode("start");
}

function loadSampleData() {
  resetAll();

  setStartPoint(-7.2819, 112.7953);
  addDestination(-7.2698, 112.7832);
  addDestination(-7.2505, 112.8012);
  addDestination(-7.3112, 112.7825);
  addDestination(-7.2755, 112.8085);
  calculateAndDisplayRoute();
}

map.on("click", (e) => {
  const { lat, lng } = e.latlng;
  if (clickMode === "start") {
    setStartPoint(lat, lng);
  } else {
    addDestination(lat, lng);
  }
});

btnModeStart.addEventListener("click", () => setClickMode("start"));
btnModeDest.addEventListener("click", () => setClickMode("dest"));

btnAlgoOrder.addEventListener("click", () => setAlgoMode("order"));
btnAlgoGreedy.addEventListener("click", () => setAlgoMode("greedy"));

btnCalc.addEventListener("click", calculateAndDisplayRoute);
btnSample.addEventListener("click", loadSampleData);
btnClear.addEventListener("click", resetAll);
