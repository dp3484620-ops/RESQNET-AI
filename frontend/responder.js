
// ==========================================
// RESQNET AI - EMERGENCY RESPONDER DASHBOARD
// ==========================================


// ==========================================
// 1. INITIALISE MAP
// ==========================================

const responderMap = L.map("responderMap").setView(
    [28.6139, 77.2090],
    6
);

L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19
    }
).addTo(responderMap);


// Store map markers

let incidentMarkers = [];

let allIncidents = [];


// ==========================================
// 2. FETCH INCIDENTS FROM BACKEND
// ==========================================

async function loadIncidents() {

    const status = document.getElementById(
        "responderStatus"
    );

    const tableBody = document.getElementById(
        "incidentTableBody"
    );

    status.textContent = "Loading accident reports...";

    try {

        const response = await fetch("/api/incidents/");

        if (!response.ok) {

            throw new Error("Unable to retrieve incident reports.");
        }

        allIncidents = await response.json();

        displayIncidents(allIncidents);

        updateDashboardStatistics(allIncidents);

        displayIncidentMarkers(allIncidents);

        status.textContent =
            "Incident reports loaded successfully.";

    }

    catch (error) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="6">
                    Unable to load incident reports.
                </td>
            </tr>
        `;

        status.textContent = error.message;

        console.error(error);
    }
}


// ==========================================
// 3. DISPLAY INCIDENTS IN TABLE
// ==========================================

function displayIncidents(incidents) {

    const tableBody = document.getElementById(
        "incidentTableBody"
    );

    tableBody.innerHTML = "";

    if (incidents.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="6">
                    No accident reports available.
                </td>
            </tr>
        `;

        return;
    }

    incidents.forEach(function (incident) {

        const row = document.createElement("tr");

        const reportedAt = incident.created_at
            ? new Date(incident.created_at).toLocaleString()
            : "Not available";

        row.innerHTML = `
            <td>${escapeHTML(incident.incident_code || "N/A")}</td>

            <td>${escapeHTML(incident.reporter_mode || "N/A")}</td>

            <td>${escapeHTML(incident.vehicle_type || "Unknown")}</td>

            <td>
                <span class="status-label">
                    ${escapeHTML(incident.status || "Unknown")}
                </span>
            </td>

            <td>${escapeHTML(reportedAt)}</td>

            <td>
                <button
                    type="button"
                    class="action-button"
                    data-incident-id="${Number(incident.id)}"
                >
                    View
                </button>
            </td>
        `;

        tableBody.appendChild(row);

    });

    tableBody.querySelectorAll("[data-incident-id]").forEach(
        function (button) {

            button.addEventListener("click", function () {

                const incidentId = Number(
                    this.dataset.incidentId
                );

                const selectedIncident = incidents.find(
                    incident => incident.id === incidentId
                );

                if (selectedIncident) {
                    showIncidentDetails(selectedIncident);
                }

            });

        }
    );
}


// ==========================================
// 4. UPDATE DASHBOARD STATISTICS
// ==========================================

function updateDashboardStatistics(incidents) {

    document.getElementById(
        "totalIncidents"
    ).textContent = incidents.length;

    const reportedCount = incidents.filter(
        incident => incident.status === "reported"
    ).length;

    const reviewCount = incidents.filter(
        incident => incident.status === "under_review"
    ).length;

    const resolvedCount = incidents.filter(
        incident => incident.status === "resolved"
    ).length;

    document.getElementById(
        "reportedIncidents"
    ).textContent = reportedCount;

    document.getElementById(
        "reviewIncidents"
    ).textContent = reviewCount;

    document.getElementById(
        "resolvedIncidents"
    ).textContent = resolvedCount;
}


// ==========================================
// 5. DISPLAY INCIDENTS ON MAP
// ==========================================

function displayIncidentMarkers(incidents) {

    // Remove old markers

    incidentMarkers.forEach(function (marker) {

        responderMap.removeLayer(marker);

    });

    incidentMarkers = [];

    const validIncidents = incidents.filter(
        incident =>
            typeof incident.accident_latitude === "number" &&
            typeof incident.accident_longitude === "number"
    );

    validIncidents.forEach(function (incident) {

        const marker = L.marker([
            incident.accident_latitude,
            incident.accident_longitude
        ]).addTo(responderMap);

        marker.bindPopup(`
            <strong>${escapeHTML(incident.incident_code || "Incident")}</strong>
            <br>
            Status: ${escapeHTML(incident.status || "Unknown")}
            <br>
            Vehicle: ${escapeHTML(incident.vehicle_type || "Unknown")}
        `);

        marker.on("click", function () {

            showIncidentDetails(incident);

        });

        incidentMarkers.push(marker);

    });

    // Zoom to incident locations when available

    if (incidentMarkers.length > 0) {

        const markerGroup = L.featureGroup(incidentMarkers);

        responderMap.fitBounds(
            markerGroup.getBounds().pad(0.2)
        );

    }
}


// ==========================================
// 6. DISPLAY SELECTED INCIDENT DETAILS
// ==========================================

function showIncidentDetails(incident) {

    const details = document.getElementById(
        "selectedIncidentDetails"
    );

    const latitude = incident.accident_latitude;
    const longitude = incident.accident_longitude;

    const locationText =
        latitude !== null && longitude !== null
            ? `${latitude}, ${longitude}`
            : "Location not available";

    details.innerHTML = `

        <p><strong>Incident Code:</strong>
        ${escapeHTML(incident.incident_code || "N/A")}</p>

        <p><strong>Reporter Mode:</strong>
        ${escapeHTML(incident.reporter_mode || "N/A")}</p>

        <p><strong>Vehicle:</strong>
        ${escapeHTML(incident.vehicle_type || "Unknown")}</p>

        <p><strong>Accident Address:</strong>
        ${escapeHTML(incident.accident_address || "Not available")}</p>

        <p><strong>Location:</strong>
        ${escapeHTML(locationText)}</p>

        <p><strong>Description:</strong></p>

        <pre style="white-space: pre-wrap; overflow-wrap: anywhere;">${escapeHTML(incident.description || "No additional details")}</pre>

        <p><strong>Current Status:</strong>
        ${escapeHTML(incident.status || "Unknown")}</p>

        <p><strong>Verified:</strong>
        ${incident.is_verified ? "Yes" : "No"}</p>

        <label for="newIncidentStatus">
            Update Incident Status:
        </label>

        <select id="newIncidentStatus">

            <option value="reported">Reported</option>

            <option value="under_review">Under Review</option>

            <option value="verified">Verified</option>

            <option value="ambulance_assigned">Ambulance Assigned</option>

            <option value="hospital_notified">Hospital Notified</option>

            <option value="resolved">Resolved</option>

            <option value="cancelled">Cancelled</option>

        </select>

        <button
            type="button"
            class="action-button"
            id="updateIncidentStatusButton"
        >
            Update Status
        </button>

    `;

    document.getElementById(
        "newIncidentStatus"
    ).value = incident.status;

    document.getElementById(
        "updateIncidentStatusButton"
    ).addEventListener("click", function () {

        updateIncidentStatus(incident.id);

    });

    // Zoom into selected incident if coordinates exist

    if (latitude !== null && longitude !== null) {

        responderMap.setView(
            [latitude, longitude],
            15
        );

    }
}


// ==========================================
// 7. UPDATE INCIDENT STATUS
// ==========================================

async function updateIncidentStatus(incidentId) {

    const newStatus = document.getElementById(
        "newIncidentStatus"
    ).value;

    const statusMessage = document.getElementById(
        "responderStatus"
    );

    statusMessage.textContent =
        "Updating incident status...";

    try {

        const response = await fetch(
            `/api/incidents/${incidentId}/status`,
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {

            throw new Error(
                result.detail || "Unable to update incident status."
            );
        }

        statusMessage.textContent =
            "Incident status updated successfully.";

        await loadIncidents();

        const updatedIncident = allIncidents.find(
            incident => incident.id === incidentId
        );

        if (updatedIncident) {

            showIncidentDetails(updatedIncident);

        }

    }

    catch (error) {

        statusMessage.textContent = error.message;

        console.error(error);
    }
}


// ==========================================
// 8. PROTECT HTML FROM UNTRUSTED TEXT
// ==========================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function (character) {

        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return replacements[character];

    });
}


// ==========================================
// 9. REFRESH BUTTON
// ==========================================

document.getElementById(
    "refreshIncidents"
).addEventListener(
    "click",
    loadIncidents
);


// ==========================================
// 10. LOAD DASHBOARD
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    console.log(
        "RESQNET AI Responder Dashboard Loaded."
    );

    loadIncidents();

});
