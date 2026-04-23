// campus boundaries
const southWest = L.latLng(30.2660, 77.9930);
const northEast = L.latLng(30.2700, 77.9990);
const campusBounds = L.latLngBounds(southWest, northEast);

// map setup
const map = L.map('map', {
    center: [30.267652, 77.995176],
    zoom: 17,
    minZoom: 16,
    maxZoom: 18,
    maxBounds: campusBounds,
    maxBoundsViscosity: 1.0
});

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

let markers = [];
let source = null;
let destination = null;
let pathLine = null;

// 🟣 USER LOCATION MARKER
let userMarker = null;

// Custom icons
const greenIcon = new L.Icon({
    iconUrl: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png',
    iconSize: [32, 32],
    iconAnchor: [16, 32]
});

const redIcon = new L.Icon({
    iconUrl: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
    iconSize: [32, 32],
    iconAnchor: [16, 32]
});

// 🟣 Purple icon
const purpleIcon = new L.Icon({
    iconUrl: 'https://maps.google.com/mapfiles/ms/icons/purple-dot.png',
    iconSize: [32, 32],
    iconAnchor: [16, 32]
});


// =======================
// 🔍 SEARCH FUNCTIONALITY
// =======================

const sourceInput = document.getElementById("sourceInput");
const destInput = document.getElementById("destInput");

sourceInput.addEventListener("keypress", function(e) {
    if (e.key === "Enter") {
        let value = this.value.trim();

        if (!nodes[value]) {
            alert("Invalid Source");
            return;
        }

        setSource(value);
    }
});

destInput.addEventListener("keypress", function(e) {
    if (e.key === "Enter") {
        let value = this.value.trim();

        if (!nodes[value]) {
            alert("Invalid Destination");
            return;
        }

        setDestination(value);
    }
});


// -------- DIJKSTRA --------
function dijkstra(start, end) {
    let dist = {}, prev = {}, visited = {};

    for (let node in nodes) {
        dist[node] = Infinity;
        prev[node] = null;
        visited[node] = false;
    }

    dist[start] = 0;

    for (let i = 0; i < Object.keys(nodes).length; i++) {

        let u = null;

        for (let node in nodes) {
            if (!visited[node] && (u === null || dist[node] < dist[u])) {
                u = node;
            }
        }

        if (u === null) break;

        visited[u] = true;

        if (!edges[u]) continue;

        for (let neighbor in edges[u]) {
            let alt = dist[u] + edges[u][neighbor];

            if (alt < dist[neighbor]) {
                dist[neighbor] = alt;
                prev[neighbor] = u;
            }
        }
    }

    let path = [];
    let u = end;

    while (u) {
        path.unshift(u);
        u = prev[u];
    }

    return { path, distance: dist[end] };
}

// -------- DRAW PATH --------
function drawPath(path) {
    if (pathLine) map.removeLayer(pathLine);

    let latlngs = path.map(p => [nodes[p].lat, nodes[p].lng]);

    pathLine = L.polyline(latlngs, {
        color: 'yellow',
        weight: 5
    }).addTo(map);
}

// -------- TIME FORMAT FIX --------
function showInfo(distance) {
    let meters = distance;
    let speed = 4 * 1000 / 60;
    let totalMinutes = meters / speed;

    let text = "";

    if (totalMinutes < 1) {
        let seconds = Math.round(totalMinutes * 60);
        text = `Distance: ${meters.toFixed(0)} m | Time: ${seconds} sec`;
    } else {
        let mins = Math.floor(totalMinutes);
        let secs = Math.round((totalMinutes - mins) * 60);
        text = `Distance: ${meters.toFixed(0)} m | Time: ${mins} min ${secs} sec`;
    }

    document.getElementById("infoText").innerText = text;
    document.getElementById("infoBox").classList.remove("hidden");
}

// -------- CLEAR --------
function clearAll() {
    source = null;
    destination = null;

    if (pathLine) {
        map.removeLayer(pathLine);
        pathLine = null;
    }

    document.getElementById("infoBox").classList.add("hidden");

    addMarkers();
}

document.getElementById("clearBtn").addEventListener("click", clearAll);

// -------- MARKERS --------
function addMarkers() {

    markers.forEach(marker => map.removeLayer(marker));
    markers = [];

    for (let place in nodes) {

        if (place.includes("Road Point")) continue;

        let popupContent = `<b>${place}</b><br/>`;

        if (!source) {
            popupContent += `<button onclick="setSource('${place}')">Source</button>`;
        } else if (!destination && place !== source) {
            popupContent += `<button onclick="setDestination('${place}')">Destination</button>`;
        }

        let icon = null;

        if (place === source) icon = greenIcon;
        else if (place === destination) icon = redIcon;

        const marker = L.marker(
            [nodes[place].lat, nodes[place].lng],
            icon ? { icon } : {}
        )
            .addTo(map)
            .bindPopup(popupContent);

        markers.push(marker);
    }
}

// -------- SET SOURCE --------
function setSource(place) {
    source = place;
    destination = null;
    addMarkers();
}

// -------- SET DESTINATION --------
function setDestination(place) {
    destination = place;

    let result = dijkstra(source, destination);

    drawPath(result.path);
    showInfo(result.distance);
    addMarkers();
}

// -------- 🟣 LIVE LOCATION (ADDED ONLY) --------

if (navigator.geolocation) {

    function updateLocation() {
        navigator.geolocation.getCurrentPosition(position => {

            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            if (userMarker) {
                userMarker.setLatLng([lat, lng]);
            } else {
                userMarker = L.marker([lat, lng], { icon: purpleIcon })
                    .addTo(map)
                    .bindPopup("You are here")
                    .openPopup();
            }

        }, () => {
            alert("Location permission denied");
        });
    }

    // initial call
    updateLocation();

    // update every 5 sec
    setInterval(updateLocation, 5000);
}

// initial load
addMarkers();