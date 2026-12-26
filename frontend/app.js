
// ==========================================
// RESQNET AI - MAIN APPLICATION JAVASCRIPT
// ==========================================


// ==========================================
// 1. USER MODES
// ==========================================

const USER_MODES = {

    rider_driver: {
        name: "Rider / Driver",
        description: "Vehicle safety and Smart Guard monitoring.",
        page: "/rider"
    },

    bystander: {
        name: "Bystander",
        description: "Report an accident near your location.",
        page: "/bystander"
    },

    remote_reporter: {
        name: "Remote Reporter",
        description: "Report an accident from another location.",
        page: "/remote-reporter"
    },

    emergency_responder: {
        name: "Emergency Responder",
        description: "Access emergency response facilities.",
        page: "/responder-login"
    }

};


// ==========================================
// 2. CHECK BACKEND CONNECTION
// ==========================================

async function checkBackendConnection() {

    try {

        const response = await fetch("/api/health");

        if (!response.ok) {
            throw new Error("Backend connection failed.");
        }

        const result = await response.json();

        console.log("RESQNET AI Backend:", result.message);

        return true;

    } catch (error) {

        console.error("Backend connection error:", error);

        return false;

    }

}


// ==========================================
// 3. LOAD AVAILABLE USER MODES
// ==========================================

async function loadUserModes() {

    try {

        const response = await fetch("/api/modes/");

        if (!response.ok) {
            throw new Error("Unable to load user modes.");
        }

        const result = await response.json();

        console.log("Available RESQNET AI modes:", result);

        return result;

    } catch (error) {

        console.error("Mode loading error:", error);

        return null;

    }

}


// ==========================================
// 4. SELECT USER MODE
// ==========================================

function selectUserMode(modeId) {

    const selectedMode = USER_MODES[modeId];

    if (!selectedMode) {

        alert("Invalid user mode selected.");

        return;

    }


    // Emergency Responder must authenticate first

    if (modeId === "emergency_responder") {

        window.location.href = "/responder-login";

        return;

    }


    // Save selected mode

    sessionStorage.setItem(
        "resqnet_user_mode",
        modeId
    );


    // Open selected mode page

    window.location.href = selectedMode.page;

}


// ==========================================
// 5. CONNECT MODE BUTTONS
// ==========================================

function setupModeButtons() {

    const modeButtons = document.querySelectorAll(".mode-card");

    modeButtons.forEach(function(button) {

        button.addEventListener("click", function() {

            const modeId = button.dataset.mode;

            selectUserMode(modeId);

        });

    });

}


// ==========================================
// 6. INITIALIZE APPLICATION
// ==========================================

document.addEventListener("DOMContentLoaded", async function() {

    console.log("RESQNET AI Application Started.");

    await checkBackendConnection();

    await loadUserModes();

    setupModeButtons();

});


// Make mode selection available to HTML onclick handlers

window.selectUserMode = selectUserMode;
