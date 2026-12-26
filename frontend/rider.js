
/* =====================================================
   RESQNET AI - RIDER / DRIVER MODE
   GPS + LIVE MAP + SMART GUARD + SOS
===================================================== */


/* =====================================================
   1. GLOBAL VARIABLES
===================================================== */

let USER_ID = null;

let currentLocation = null;

let riderMap = null;
let riderMarker = null;
let accuracyCircle = null;

let gpsWatchId = null;
let statusInterval = null;
let countdownInterval = null;

let tripActive = false;
let emergencyCreating = false;
let emergencyCreated = false;

let safetyOverlay = null;


/* =====================================================
   2. HELPER FUNCTIONS
===================================================== */

function getElement(id) {
    return document.getElementById(id);
}


function updateText(id, message) {
    const element = getElement(id);

    if (element) {
        element.textContent = message;
    }
}


function getStoredUserId() {
    const storedId = localStorage.getItem("resqnet_user_id");

    return storedId ? Number(storedId) : null;
}


/* =====================================================
   3. INITIALISE RIDER MAP
===================================================== */

function initializeRiderMap() {

    const mapContainer = getElement("riderMap");

    if (!mapContainer) {
        return;
    }

    if (typeof L === "undefined") {
        updateText(
            "mapLocationStatus",
            "Map library could not load. Check your internet connection."
        );

        return;
    }

    // Delhi is only the initial map view.
    // It is NOT the rider's actual location.

    riderMap = L.map("riderMap").setView(
        [28.6139, 77.2090],
        12
    );

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            maxZoom: 19,
            attribution: "&copy; OpenStreetMap contributors"
        }
    ).addTo(riderMap);

    updateText(
        "mapLocationStatus",
        "Map ready. Press Get My Current Location to display your position."
    );

}


/* =====================================================
   4. UPDATE RIDER LOCATION ON MAP
===================================================== */

function updateRiderMap(location) {

    if (!riderMap || !location) {
        return;
    }

    const latitude = location.latitude;
    const longitude = location.longitude;

    const position = [latitude, longitude];

    // Create marker for the first GPS update.

    if (!riderMarker) {

        riderMarker = L.marker(position)
            .addTo(riderMap);

        riderMarker.bindPopup("Your current GPS location");

        riderMap.setView(position, 16);

    } else {

        // Move existing marker.

        riderMarker.setLatLng(position);

        // Follow the rider without changing the zoom level.

        riderMap.panTo(position);

    }

    // Display GPS accuracy circle.

    const accuracy = Number(location.accuracy) || 0;

    if (!accuracyCircle) {

        accuracyCircle = L.circle(position, {
            radius: accuracy,
            color: "#1769aa",
            fillColor: "#60a5fa",
            fillOpacity: 0.15,
            weight: 2
        }).addTo(riderMap);

    } else {

        accuracyCircle.setLatLng(position);
        accuracyCircle.setRadius(accuracy);

    }

    updateText(
        "mapLocationStatus",
        accuracy > 0
            ? `Your location is shown on the map. GPS accuracy: approximately ${Math.round(accuracy)} metres.`
            : "Your current location is shown on the map."
    );

}


/* =====================================================
   5. REGISTER RIDER
===================================================== */

async function registerRider() {

    const storedId = getStoredUserId();

    // Check whether a previous registration exists.

    if (storedId) {

        try {

            const response = await fetch(
                `/api/users/${storedId}`
            );

            if (response.ok) {

                const user = await response.json();

                if (user.user_mode === "rider_driver") {

                    USER_ID = storedId;

                    return USER_ID;

                }

            }

        } catch (error) {

            console.error("User verification error:", error);

        }

        localStorage.removeItem("resqnet_user_id");

    }

    // Register a new rider.

    const userData = {

        user_mode: "rider_driver",

        vehicle_type: getElement("vehicleType")?.value || null,

        vehicle_number: getElement("vehicleNumber")?.value.trim() || null,

        emergency_contact_phone:
            getElement("emergencyPhone")?.value.trim() || null

    };

    const response = await fetch("/api/users/", {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(userData)

    });

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.detail || "Rider registration failed."
        );

    }

    USER_ID = data.id;

    localStorage.setItem(
        "resqnet_user_id",
        String(USER_ID)
    );

    return USER_ID;

}


/* =====================================================
   6. SAVE VEHICLE INFORMATION
===================================================== */

async function saveVehicleInformation() {

    const vehicleType = getElement("vehicleType").value;

    const vehicleNumber = getElement("vehicleNumber").value.trim();

    const emergencyPhone = getElement("emergencyPhone").value.trim();

    if (!vehicleType) {

        alert("Please select your vehicle type.");

        return false;

    }

    try {

        if (!USER_ID) {
            await registerRider();
        }

        const updateData = {

            vehicle_type: vehicleType,

            vehicle_number: vehicleNumber || null,

            emergency_contact_phone: emergencyPhone || null

        };

        const response = await fetch(
            `/api/users/${USER_ID}`,
            {

                method: "PATCH",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(updateData)

            }
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.detail || "Unable to save vehicle information."
            );

        }

        localStorage.setItem(
            "resqnet_vehicle_type",
            vehicleType
        );

        localStorage.setItem(
            "resqnet_vehicle_number",
            vehicleNumber
        );

        localStorage.setItem(
            "resqnet_emergency_phone",
            emergencyPhone
        );

        alert("Vehicle information saved successfully.");

        return true;

    } catch (error) {

        console.error(error);

        alert(error.message);

        return false;

    }

}


/* =====================================================
   7. LOAD SAVED VEHICLE INFORMATION
===================================================== */

function loadVehicleInformation() {

    const vehicleType = localStorage.getItem(
        "resqnet_vehicle_type"
    );

    const vehicleNumber = localStorage.getItem(
        "resqnet_vehicle_number"
    );

    const emergencyPhone = localStorage.getItem(
        "resqnet_emergency_phone"
    );

    if (vehicleType && getElement("vehicleType")) {
        getElement("vehicleType").value = vehicleType;
    }

    if (vehicleNumber && getElement("vehicleNumber")) {
        getElement("vehicleNumber").value = vehicleNumber;
    }

    if (emergencyPhone && getElement("emergencyPhone")) {
        getElement("emergencyPhone").value = emergencyPhone;
    }

}


/* =====================================================
   8. GET CURRENT GPS LOCATION
===================================================== */

function getCurrentGPSLocation() {

    return new Promise((resolve, reject) => {

        if (!navigator.geolocation) {

            reject(
                new Error("GPS is not supported by this browser.")
            );

            return;

        }

        navigator.geolocation.getCurrentPosition(

            function (position) {

                currentLocation = {

                    latitude: position.coords.latitude,

                    longitude: position.coords.longitude,

                    accuracy: position.coords.accuracy,

                    speed: position.coords.speed

                };

                updateRiderMap(currentLocation);

                resolve(currentLocation);

            },

            function (error) {

                let message = "Unable to obtain GPS location.";

                if (error.code === 1) {
                    message = "Location permission was denied.";
                }

                if (error.code === 2) {
                    message = "Your current location is unavailable.";
                }

                if (error.code === 3) {
                    message = "GPS request timed out.";
                }

                reject(new Error(message));

            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }

        );

    });

}


/* =====================================================
   9. MANUAL GPS BUTTON
===================================================== */

async function getGPSLocation() {

    updateText(
        "locationStatus",
        "Requesting GPS location..."
    );

    try {

        const location = await getCurrentGPSLocation();

        updateText(
            "locationStatus",
            `GPS location obtained. Accuracy: approximately ${Math.round(location.accuracy)} metres.`
        );

    } catch (error) {

        updateText(
            "locationStatus",
            error.message
        );

        alert(error.message);

    }

}


/* =====================================================
   10. START CONTINUOUS GPS MONITORING
===================================================== */

function startGPSMonitoring() {

    if (!navigator.geolocation) {

        alert("GPS is not supported by this browser.");

        return;

    }

    if (gpsWatchId !== null) {
        return;
    }

    gpsWatchId = navigator.geolocation.watchPosition(

        async function (position) {

            currentLocation = {

                latitude: position.coords.latitude,

                longitude: position.coords.longitude,

                accuracy: position.coords.accuracy,

                speed: position.coords.speed

            };

            updateRiderMap(currentLocation);

            updateText(
                "locationStatus",
                "Live GPS monitoring is active."
            );

            if (tripActive) {

                await sendLocationToSmartGuard();

            }

        },

        function (error) {

            console.error("GPS monitoring error:", error);

            updateText(
                "locationStatus",
                "GPS update failed. Check your location permission."
            );

        },

        {
            enableHighAccuracy: true,
            maximumAge: 3000,
            timeout: 15000
        }

    );

}


/* =====================================================
   11. SEND GPS LOCATION TO SMART GUARD
===================================================== */

async function sendLocationToSmartGuard() {

    if (!USER_ID || !currentLocation || !tripActive) {
        return;
    }

    try {

        const response = await fetch(
            `/api/smart-guard/location/${USER_ID}`,
            {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    latitude: currentLocation.latitude,

                    longitude: currentLocation.longitude,

                    accuracy: currentLocation.accuracy,

                    speed: currentLocation.speed

                })

            }
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.detail || "Smart Guard location update failed."
            );

        }

        updateText(
            "tripStatus",
            data.message || data.status
        );

        if (data.status === "awaiting_confirmation") {

            showSafetyPrompt(data.countdown_seconds);

        }

        if (data.status === "suspected_emergency") {

            await handleSuspectedEmergency();

        }

    } catch (error) {

        console.error("Smart Guard error:", error);

    }

}


/* =====================================================
   12. START TRIP
===================================================== */

async function startTrip() {

    if (tripActive) {

        alert("Your trip is already active.");

        return;

    }

    try {

        await registerRider();

        const vehicleSaved = await saveVehicleInformation();

        if (!vehicleSaved) {
            return;
        }

        // Obtain the initial GPS position.

        try {

            await getCurrentGPSLocation();

        } catch (gpsError) {

            alert(
                gpsError.message +
                "\nPlease enable location access before starting Smart Guard."
            );

            return;

        }

        const response = await fetch(
            `/api/smart-guard/start/${USER_ID}`,
            {
                method: "POST"
            }
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.detail || "Unable to start trip."
            );

        }

        tripActive = true;

        emergencyCreating = false;
        emergencyCreated = false;

        updateText(
            "tripStatus",
            "Trip started. Smart Guard monitoring is active."
        );

        startGPSMonitoring();

        startStatusChecking();

        alert("Your trip has started successfully.");

    } catch (error) {

        console.error(error);

        alert(error.message);

    }

}


/* =====================================================
   13. CHECK SMART GUARD STATUS
===================================================== */

function startStatusChecking() {

    if (statusInterval) {
        clearInterval(statusInterval);
    }

    statusInterval = setInterval(async function () {

        if (!USER_ID || !tripActive) {
            return;
        }

        try {

            const response = await fetch(
                `/api/smart-guard/status/${USER_ID}`
            );

            const data = await response.json();

            if (!response.ok) {
                return;
            }

            if (data.status === "awaiting_confirmation") {

                showSafetyPrompt(data.countdown_seconds);

            }

            if (data.status === "suspected_emergency") {

                await handleSuspectedEmergency();

            }

            if (data.status === "monitoring") {

                updateText(
                    "tripStatus",
                    "Smart Guard is monitoring your journey."
                );

            }

        } catch (error) {

            console.error("Status checking error:", error);

        }

    }, 5000);

}


/* =====================================================
   14. DISPLAY SAFETY CONFIRMATION
===================================================== */

function showSafetyPrompt(seconds) {

    if (safetyOverlay) {
        return;
    }

    let remainingSeconds = Number(seconds) || 120;

    safetyOverlay = document.createElement("div");

    safetyOverlay.id = "safetyPrompt";

    safetyOverlay.style.position = "fixed";
    safetyOverlay.style.top = "0";
    safetyOverlay.style.left = "0";
    safetyOverlay.style.width = "100%";
    safetyOverlay.style.height = "100%";
    safetyOverlay.style.background = "rgba(0,0,0,0.75)";
    safetyOverlay.style.display = "flex";
    safetyOverlay.style.alignItems = "center";
    safetyOverlay.style.justifyContent = "center";
    safetyOverlay.style.zIndex = "9999";

    safetyOverlay.innerHTML = `

        <div style="
            background:white;
            padding:30px;
            border-radius:12px;
            width:90%;
            max-width:420px;
            text-align:center;
        ">

            <h2 style="color:#dc2626;">
                Are You OK?
            </h2>

            <p>
                Smart Guard detected an unusual stop.
                Please confirm your safety.
            </p>

            <h1 id="safetyCountdown">
                ${remainingSeconds}
            </h1>

            <p>Seconds remaining</p>

            <button id="imOkButton">
                I AM OK
            </button>

            <button id="needHelpButton">
                NEED HELP
            </button>

        </div>

    `;

    document.body.appendChild(safetyOverlay);

    getElement("imOkButton").addEventListener(
        "click",
        function () {
            respondToSafetyPrompt("im_ok");
        }
    );

    getElement("needHelpButton").addEventListener(
        "click",
        function () {
            respondToSafetyPrompt("need_help");
        }
    );

    countdownInterval = setInterval(function () {

        remainingSeconds--;

        const countdown = getElement("safetyCountdown");

        if (countdown) {
            countdown.textContent = Math.max(0, remainingSeconds);
        }

        if (remainingSeconds <= 0) {

            clearInterval(countdownInterval);

            // The backend checks the actual timeout
            // and changes the trip status.

            removeSafetyPrompt();

        }

    }, 1000);

}


/* =====================================================
   15. REMOVE SAFETY PROMPT
===================================================== */

function removeSafetyPrompt() {

    if (countdownInterval) {

        clearInterval(countdownInterval);

        countdownInterval = null;

    }

    if (safetyOverlay) {

        safetyOverlay.remove();

        safetyOverlay = null;

    }

}


/* =====================================================
   16. RESPOND TO SAFETY PROMPT
===================================================== */

async function respondToSafetyPrompt(responseType) {

    if (!USER_ID) {
        return;
    }

    try {

        const response = await fetch(
            `/api/smart-guard/respond/${USER_ID}`,
            {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    response: responseType

                })

            }
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.detail || "Unable to submit safety response."
            );

        }

        removeSafetyPrompt();

        if (data.status === "monitoring") {

            updateText(
                "tripStatus",
                "You confirmed that you are safe. Monitoring continues."
            );

        }

        if (data.status === "suspected_emergency") {

            await handleSuspectedEmergency();

        }

    } catch (error) {

        alert(error.message);

    }

}


/* =====================================================
   17. HANDLE SUSPECTED EMERGENCY
===================================================== */

async function handleSuspectedEmergency() {

    removeSafetyPrompt();

    updateText(
        "tripStatus",
        "No safety confirmation received or help requested. Creating an incident report."
    );

    if (!emergencyCreated && !emergencyCreating) {

        await createEmergencyIncident(
            "Smart Guard generated a suspected emergency alert."
        );

    }

}


/* =====================================================
   18. CREATE EMERGENCY INCIDENT
===================================================== */

async function createEmergencyIncident(description) {

    if (!USER_ID || emergencyCreating || emergencyCreated) {
        return;
    }

    emergencyCreating = true;

    try {

        const vehicleType =
            getElement("vehicleType")?.value ||
            localStorage.getItem("resqnet_vehicle_type");

        const vehicleNumber =
            getElement("vehicleNumber")?.value.trim() ||
            localStorage.getItem("resqnet_vehicle_number");

        const emergencyPhone =
            getElement("emergencyPhone")?.value.trim() ||
            localStorage.getItem("resqnet_emergency_phone");

        const incidentData = {

            reporter_id: USER_ID,

            reporter_mode: "rider_driver",

            reporter_name: null,

            reporter_phone: emergencyPhone || null,

            accident_latitude: currentLocation?.latitude ?? null,

            accident_longitude: currentLocation?.longitude ?? null,

            accident_address: null,

            location_accuracy: currentLocation?.accuracy ?? null,

            reporter_latitude: currentLocation?.latitude ?? null,

            reporter_longitude: currentLocation?.longitude ?? null,

            victim_latitude: null,

            victim_longitude: null,

            vehicle_type: vehicleType || null,

            vehicle_number: vehicleNumber || null,

            description: description,

            source: "smart_guard"

        };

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

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.detail || "Unable to create emergency incident."
            );

        }

        emergencyCreated = true;

        updateText(
            "sosStatus",
            `Incident created successfully. Incident ID: ${data.incident_code || data.id}`
        );

        updateText(
            "tripStatus",
            "A suspected emergency incident has been recorded."
        );

        alert(
            "Emergency incident recorded.\nIncident ID: " +
            (data.incident_code || data.id) +
            "\nThis prototype does not automatically dispatch an ambulance."
        );

    } catch (error) {

        console.error("Emergency incident error:", error);

        alert(
            "Unable to create incident: " + error.message
        );

    } finally {

        emergencyCreating = false;

    }

}


/* =====================================================
   19. MANUAL SOS BUTTON
===================================================== */

async function sendSOS() {

    const confirmed = confirm(
        "Do you want to create an emergency SOS incident?"
    );

    if (!confirmed) {
        return;
    }

    try {

        if (!USER_ID) {
            await registerRider();
        }

        // Try to get the latest location.

        try {

            await getCurrentGPSLocation();

        } catch (gpsError) {

            console.warn(
                "SOS will be created without GPS location:",
                gpsError.message
            );

        }

        // Manual SOS is separate from Smart Guard alerts.

        const vehicleType =
            getElement("vehicleType")?.value ||
            localStorage.getItem("resqnet_vehicle_type");

        const vehicleNumber =
            getElement("vehicleNumber")?.value.trim() ||
            localStorage.getItem("resqnet_vehicle_number");

        const emergencyPhone =
            getElement("emergencyPhone")?.value.trim() ||
            localStorage.getItem("resqnet_emergency_phone");

        const incidentData = {

            reporter_id: USER_ID,

            reporter_mode: "rider_driver",

            reporter_phone: emergencyPhone || null,

            accident_latitude: currentLocation?.latitude ?? null,

            accident_longitude: currentLocation?.longitude ?? null,

            location_accuracy: currentLocation?.accuracy ?? null,

            reporter_latitude: currentLocation?.latitude ?? null,

            reporter_longitude: currentLocation?.longitude ?? null,

            vehicle_type: vehicleType || null,

            vehicle_number: vehicleNumber || null,

            description: "Manual emergency SOS submitted by rider.",

            source: "manual_sos"

        };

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

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.detail || "SOS submission failed."
            );

        }

        updateText(
            "sosStatus",
            `SOS incident recorded. Incident ID: ${data.incident_code || data.id}`
        );

        alert(
            "SOS incident recorded successfully.\nIncident ID: " +
            (data.incident_code || data.id)
        );

    } catch (error) {

        console.error(error);

        updateText(
            "sosStatus",
            "SOS submission failed."
        );

        alert(error.message);

    }

}


/* =====================================================
   20. END TRIP
===================================================== */

async function endTrip() {

    if (!tripActive) {

        alert("There is no active trip.");

        return;

    }

    const confirmed = confirm(
        "Are you sure you want to end this trip?"
    );

    if (!confirmed) {
        return;
    }

    try {

        const response = await fetch(
            `/api/smart-guard/end/${USER_ID}`,
            {
                method: "POST"
            }
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.detail || "Unable to end trip."
            );

        }

        tripActive = false;

        stopGPSMonitoring();

        stopStatusChecking();

        removeSafetyPrompt();

        updateText(
            "tripStatus",
            "Trip ended. Smart Guard monitoring has stopped."
        );

        alert("Trip ended successfully.");

    } catch (error) {

        // The backend currently blocks ending a trip
        // when an emergency is still suspected.

        alert(error.message);

    }

}


/* =====================================================
   21. STOP GPS MONITORING
===================================================== */

function stopGPSMonitoring() {

    if (gpsWatchId !== null) {

        navigator.geolocation.clearWatch(gpsWatchId);

        gpsWatchId = null;

    }

}


/* =====================================================
   22. STOP STATUS CHECKING
===================================================== */

function stopStatusChecking() {

    if (statusInterval) {

        clearInterval(statusInterval);

        statusInterval = null;

    }

}


/* =====================================================
   23. CONNECT BUTTONS AND FORM
===================================================== */

function setupRiderButtons() {

    const vehicleForm = getElement("vehicleForm");

    if (vehicleForm) {

        vehicleForm.addEventListener(
            "submit",
            async function (event) {

                event.preventDefault();

                await saveVehicleInformation();

            }
        );

    }

    const locationButton = getElement("locationButton");

    if (locationButton) {

        locationButton.addEventListener(
            "click",
            getGPSLocation
        );

    }

    const startButton = getElement("startTripButton");

    if (startButton) {

        startButton.addEventListener(
            "click",
            startTrip
        );

    }

    const endButton = getElement("endTripButton");

    if (endButton) {

        endButton.addEventListener(
            "click",
            endTrip
        );

    }

    const sosButton = getElement("sosButton");

    if (sosButton) {

        sosButton.addEventListener(
            "click",
            sendSOS
        );

    }

}


/* =====================================================
   24. PAGE INITIALISATION
===================================================== */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        console.log("RESQNET AI Rider Mode Loaded.");

        loadVehicleInformation();

        initializeRiderMap();

        setupRiderButtons();

    }
);
