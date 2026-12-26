
// ==========================================
// RESQNET AI - REMOTE REPORTER
// ==========================================


// ==========================================
// 1. STORE LOCATION INFORMATION
// ==========================================

let reporterLocation = null;
let accidentLocation = null;
let accidentMarker = null;


// ==========================================
// 2. INITIAL MAP LOCATION
// ==========================================

// Delhi is only the initial map view.
// It is NOT assumed to be the accident location.

const DEFAULT_LATITUDE = 28.6139;
const DEFAULT_LONGITUDE = 77.2090;


// ==========================================
// 3. INITIALISE OPENSTREETMAP
// ==========================================

const remoteAccidentMap = L.map("remoteAccidentMap").setView(
    [DEFAULT_LATITUDE, DEFAULT_LONGITUDE],
    12
);

L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19
    }
).addTo(remoteAccidentMap);


// ==========================================
// 4. UPDATE ACCIDENT LOCATION ON MAP
// ==========================================

function setRemoteAccidentLocation(latitude, longitude) {

    accidentLocation = {
        latitude: latitude,
        longitude: longitude
    };

    // Remove previous marker

    if (accidentMarker !== null) {
        remoteAccidentMap.removeLayer(accidentMarker);
    }

    // Create a new draggable marker

    accidentMarker = L.marker(
        [latitude, longitude],
        { draggable: true }
    ).addTo(remoteAccidentMap);

    accidentMarker
        .bindPopup("Selected Accident Location")
        .openPopup();

    // Allow user to correct the location

    accidentMarker.on("dragend", function () {

        const position = accidentMarker.getLatLng();

        accidentLocation = {
            latitude: position.lat,
            longitude: position.lng
        };

        updateRemoteAccidentLocationStatus();
    });

    // Zoom into selected location

    remoteAccidentMap.setView(
        [latitude, longitude],
        16
    );

    updateRemoteAccidentLocationStatus();
}


// ==========================================
// 5. DISPLAY SELECTED ACCIDENT LOCATION
// ==========================================

function updateRemoteAccidentLocationStatus() {

    const status = document.getElementById(
        "remoteAccidentLocationStatus"
    );

    if (accidentLocation === null) {

        status.textContent = "No accident location selected yet.";
        return;
    }

    status.textContent =
        "Selected Accident Location: " +
        accidentLocation.latitude.toFixed(6) +
        ", " +
        accidentLocation.longitude.toFixed(6);
}


// ==========================================
// 6. SELECT LOCATION BY CLICKING MAP
// ==========================================

remoteAccidentMap.on("click", function (event) {

    const latitude = event.latlng.lat;
    const longitude = event.latlng.lng;

    setRemoteAccidentLocation(
        latitude,
        longitude
    );
});


// ==========================================
// 7. GET REPORTER'S CURRENT GPS LOCATION
// ==========================================

function getRemoteReporterLocation() {

    const status = document.getElementById(
        "remoteReporterLocationStatus"
    );

    if (!navigator.geolocation) {

        status.textContent =
            "GPS location is not supported by this browser.";

        return;
    }

    status.textContent =
        "Requesting permission to access your GPS location...";

    navigator.geolocation.getCurrentPosition(

        function (position) {

            reporterLocation = {

                latitude: position.coords.latitude,

                longitude: position.coords.longitude,

                accuracy: position.coords.accuracy
            };

            status.textContent =
                "Reporter GPS captured successfully. Accuracy: " +
                Math.round(position.coords.accuracy) +
                " metres.";
        },

        function (error) {

            status.textContent =
                "Unable to get your location: " +
                error.message;
        },

        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
}


// ==========================================
// 8. USE REPORTER LOCATION AS ACCIDENT LOCATION
// ==========================================

function useRemoteReporterLocationForAccident() {

    if (reporterLocation === null) {

        alert(
            "First capture your current GPS location."
        );

        return;
    }

    setRemoteAccidentLocation(
        reporterLocation.latitude,
        reporterLocation.longitude
    );
}


// ==========================================
// 9. CONNECT GPS BUTTONS
// ==========================================

document.getElementById(
    "getRemoteReporterLocation"
).addEventListener(
    "click",
    getRemoteReporterLocation
);


document.getElementById(
    "useRemoteReporterLocation"
).addEventListener(
    "click",
    useRemoteReporterLocationForAccident
);


// ==========================================
// 10. SUBMIT REMOTE ACCIDENT REPORT
// ==========================================

document.getElementById(
    "remoteReportForm"
).addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        const reportStatus = document.getElementById(
            "remoteReportStatus"
        );

        // Accident location must be selected

        if (accidentLocation === null) {

            reportStatus.textContent =
                "Please select the actual accident location on the map.";

            return;
        }

        // Collect accident information

        const accidentDescription =

            "Accident Type: " +
            document.getElementById("remoteAccidentType").value +

            "\nInformation Source: " +
            document.getElementById("informationSource").value +

            "\nEstimated Victims: " +
            (document.getElementById("remoteVictimCount").value || "Unknown") +

            "\nLandmark: " +
            document.getElementById("remoteLandmark").value +

            "\nHighway Kilometre: " +
            document.getElementById("remoteKilometre").value +

            "\nAdditional Information: " +
            document.getElementById("remoteAccidentDescription").value;


        // Prepare data for backend

        const incidentData = {

            reporter_mode: "remote_reporter",

            reporter_name:
                document.getElementById("remoteReporterName").value,

            reporter_phone:
                document.getElementById("remoteReporterPhone").value,

            accident_latitude:
                accidentLocation.latitude,

            accident_longitude:
                accidentLocation.longitude,

            reporter_latitude:
                reporterLocation
                    ? reporterLocation.latitude
                    : null,

            reporter_longitude:
                reporterLocation
                    ? reporterLocation.longitude
                    : null,

            vehicle_type:
                document.getElementById("remoteVehicleType").value || null,

            description: accidentDescription,

            source: "remote_reporter"
        };


        // Submit report

        reportStatus.textContent =
            "Submitting your accident report...";

        try {

            const response = await fetch(
                "/api/incidents/",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(incidentData)
                }
            );

            const result = await response.json();

            if (!response.ok) {

                throw new Error(
                    result.detail || "Unable to submit accident report."
                );
            }

            reportStatus.textContent =
                "Report submitted successfully! Incident Code: " +
                result.incident_code;

            console.log(
                "Remote Accident Report:",
                result
            );

        }

        catch (error) {

            reportStatus.textContent =
                "Report submission failed: " +
                error.message;

            console.error(error);
        }

    }
);


console.log(
    "RESQNET AI Remote Reporter Mode Loaded."
);
