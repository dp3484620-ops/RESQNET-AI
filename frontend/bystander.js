
/* ==========================================
   RESQNET AI - BYSTANDER MODE
========================================== */


/* ==========================================
   1. STORE LOCATION INFORMATION
========================================== */

// The reporter's location and accident location
// are stored separately.

let reporterLocation = null;

let accidentLocation = null;

let accidentMarker = null;


/* ==========================================
   2. DEFAULT MAP LOCATION
========================================== */

// Delhi is used only as the initial map view.
// It is NOT automatically treated as the accident location.

const DEFAULT_LATITUDE = 28.6139;

const DEFAULT_LONGITUDE = 77.2090;


/* ==========================================
   3. INITIALISE LEAFLET MAP
========================================== */

const accidentMap = L.map("accidentMap").setView(
    [DEFAULT_LATITUDE, DEFAULT_LONGITUDE],
    12
);


// Load OpenStreetMap tiles.

L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19
    }
).addTo(accidentMap);


/* ==========================================
   4. SELECT ACCIDENT LOCATION ON MAP
========================================== */

function setAccidentLocation(latitude, longitude) {

    accidentLocation = {
        latitude: latitude,
        longitude: longitude
    };


    // Remove previous marker.

    if (accidentMarker !== null) {

        accidentMap.removeLayer(accidentMarker);

    }


    // Add a new accident marker.

    accidentMarker = L.marker(
        [latitude, longitude],
        { draggable: true }
    ).addTo(accidentMap);


    accidentMarker.bindPopup(
        "Selected Accident Location"
    ).openPopup();


    // Allow user to move the marker.

    accidentMarker.on("dragend", function () {

        const position = accidentMarker.getLatLng();

        accidentLocation = {
            latitude: position.lat,
            longitude: position.lng
        };

        updateAccidentLocationStatus();

    });


    accidentMap.setView(
        [latitude, longitude],
        16
    );


    updateAccidentLocationStatus();

}


/* ==========================================
   5. UPDATE ACCIDENT LOCATION TEXT
========================================== */

function updateAccidentLocationStatus() {

    const status = document.getElementById(
        "accidentLocationStatus"
    );

    status.textContent =
        "Selected Accident Location: " +
        accidentLocation.latitude.toFixed(6) +
        ", " +
        accidentLocation.longitude.toFixed(6);

}


/* ==========================================
   6. CLICK MAP TO SELECT LOCATION
========================================== */

accidentMap.on("click", function (event) {

    setAccidentLocation(
        event.latlng.lat,
        event.latlng.lng
    );

});


/* ==========================================
   7. GET REPORTER GPS LOCATION
========================================== */

function getReporterLocation() {

    const status = document.getElementById(
        "reporterLocationStatus"
    );


    if (!navigator.geolocation) {

        status.textContent =
            "GPS location is not supported by this browser.";

        return;

    }


    status.textContent =
        "Requesting your location permission...";


    navigator.geolocation.getCurrentPosition(

        function (position) {

            reporterLocation = {

                latitude: position.coords.latitude,

                longitude: position.coords.longitude,

                accuracy: position.coords.accuracy

            };


            status.textContent =
                "Reporter GPS captured. Accuracy: " +
                Math.round(position.coords.accuracy) +
                " metres.";

        },


        function (error) {

            status.textContent =
                "Unable to get reporter location: " +
                error.message;

        },


        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }

    );

}


/* ==========================================
   8. USE REPORTER LOCATION FOR ACCIDENT
========================================== */

function useCurrentLocationForAccident() {

    if (reporterLocation === null) {

        alert(
            "First capture your current location using " +
            "the Get My Current Location button."
        );

        return;

    }


    setAccidentLocation(
        reporterLocation.latitude,
        reporterLocation.longitude
    );

}


/* ==========================================
   9. CONNECT LOCATION BUTTONS
========================================== */

document.getElementById(
    "reporterLocationButton"
).addEventListener(
    "click",
    getReporterLocation
);


document.getElementById(
    "accidentLocationButton"
).addEventListener(
    "click",
    useCurrentLocationForAccident
);


/* ==========================================
   10. SUBMIT ACCIDENT REPORT
========================================== */

document.getElementById(
    "bystanderReportForm"
).addEventListener("submit", async function (event) {

    event.preventDefault();


    const reportStatus = document.getElementById(
        "reportStatus"
    );


    // Accident location is compulsory for this
    // initial reporting prototype.

    if (accidentLocation === null) {

        reportStatus.textContent =
            "Please select the accident location on the map.";

        return;

    }


    const incidentData = {

        reporter_mode: "bystander",

        reporter_name:
            document.getElementById("reporterName").value,

        reporter_phone:
            document.getElementById("reporterPhone").value,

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
            document.getElementById("vehicleInvolved").value,

        description:
            "Accident Type: " +
            document.getElementById("accidentType").value +

            "\nVictim Count: " +
            document.getElementById("victimCount").value +

            "\nObserved Situation: " +
            document.getElementById("victimCondition").value +

            "\nAdditional Details: " +
            document.getElementById("accidentDescription").value,

        source: "bystander"

    };


    reportStatus.textContent =
        "Submitting accident report...";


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
                result.detail || "Unable to submit report."
            );

        }


        reportStatus.textContent =
            "Report submitted successfully. Incident Code: " +
            result.incident_code;


        console.log(
            "Incident Created:",
            result
        );


    }

    catch (error) {

        reportStatus.textContent =
            "Report submission failed: " +
            error.message;

        console.error(error);

    }

});


/* ==========================================
   11. PAGE LOADED
========================================== */

console.log(
    "RESQNET AI Bystander Mode Loaded."
);
