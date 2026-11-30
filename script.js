
// JARVIS SYSTEM V1.3
// STARTUP AUDIO UPDATE

let isActive = false;

// Mengambil elemen HTML
const statusText = document.getElementById("status");
const responseText = document.getElementById("response");
const greetingText = document.getElementById("greeting");
const activateBtn = document.getElementById("activateBtn");

// JARVIS STARTUP AUDIO
const startupAudio = new Audio(
    "https://rizqikeren2609-ui.github.io/JARVIS/jarvis-startup.mp3"
);

startupAudio.volume = 1.0;
startupAudio.preload = "auto";
startupAudio.loop = false;

let isStarting = false;

function stopStartupAudio() {
    isStarting = false;
    startupAudio.pause();
    startupAudio.currentTime = 0;
}

startupAudio.addEventListener("ended", function() {
    if (isActive && isStarting) {
        isStarting = false;

        responseText.textContent =
            "All systems are operational. How may I assist you?";

        speak("Good day, Sir. All systems are operational.");
    }
});

// Menghubungkan tombol aktivasi
activateBtn.addEventListener(
    "click",
    activateJarvis
);

// Jam digital
function updateClock() {
    const now = new Date();

    document.getElementById("clock").textContent =
        now.toLocaleTimeString("id-ID");
}

setInterval(updateClock, 1000);
updateClock();

// Fungsi suara JARVIS
function speak(text) {
    if (!("speechSynthesis" in window)) {
        responseText.textContent =
            "Speech system unavailable.";
        return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();

    const speech =
        new SpeechSynthesisUtterance(text);

    const voices = synth.getVoices();

    const jarvisVoice = voices.find(v =>
        v.lang === "en-GB" &&
        /male|daniel|george|ryan|arthur/i.test(v.name) &&
        !/female/i.test(v.name)
    );

    if (jarvisVoice) {
        speech.voice = jarvisVoice;
    }

    speech.lang = "en-GB";
    speech.rate = 0.85;
    speech.pitch = 0.65;
    speech.volume = 1;

    speech.onerror = function(event) {
        if (
            event.error === "canceled" ||
            event.error === "interrupted"
        ) return;

        responseText.textContent =
            "Audio error: " + event.error;
    };

    synth.speak(speech);
}

// Fungsi aktivasi JARVIS
function activateJarvis() {

    if (!isActive) {

        isActive = true;

        statusText.textContent = "SYSTEM ONLINE";
        greetingText.textContent = "Welcome back, Sir.";

        responseText.textContent =
            "Initializing JARVIS systems...";

        activateBtn.textContent = "DEACTIVATE JARVIS";

        window.speechSynthesis?.cancel();

        // Memutar audio startup
        startupAudio.currentTime = 0;
        isStarting = true;

        startupAudio.play().catch(function(error) {

            if (!isActive || !isStarting) return;

            isStarting = false;

            console.log("Startup audio error:", error);

            responseText.textContent =
                "All systems are operational. How may I assist you?";

            speak("Good day, Sir. All systems are operational.");
        });

    } else {

        isActive = false;

        // Menghentikan audio startup
        stopStartupAudio();

        statusText.textContent = "SYSTEM STANDBY";
        greetingText.textContent = "Goodbye, Sir.";

        responseText.textContent =
            "JARVIS is entering standby mode.";

        activateBtn.textContent = "ACTIVATE JARVIS";

        speak("Until next time, Sir.");
    }
}

// JARVIS VOICE COMMAND

const micBtn = document.getElementById("micBtn");

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

micBtn.addEventListener("click", function() {

    if (!isActive) {
        responseText.textContent =
            "Please activate JARVIS first.";
        return;
    }

    if (!SpeechRecognition) {
        responseText.textContent =
            "Speech recognition unavailable.";
        return;
    }

    try {

        // Menghentikan audio sebelum mendengarkan
        stopStartupAudio();

        window.speechSynthesis?.cancel();

        const recognition = new SpeechRecognition();

        recognition.lang = "en-US";
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        micBtn.disabled = true;

        responseText.textContent =
            "Starting microphone...";

        recognition.onstart = function() {
            micBtn.textContent = "LISTENING...";
            responseText.textContent =
                "Listening, Sir...";
        };

        recognition.onresult = function(event) {

            const command =
                event.results[0][0].transcript
                .toLowerCase();

            if (isActive) {
                processCommand(command);
            }
        };

        recognition.onerror = function(event) {
            responseText.textContent =
                "Microphone error: " + event.error;
        };

        recognition.onend = function() {

            micBtn.disabled = false;
            micBtn.textContent = "VOICE COMMAND";

            if (responseText.textContent ===
                "Listening, Sir...") {

                responseText.textContent =
                    "No command detected. Try again.";
            }
        };

        recognition.start();

    } catch (error) {

        micBtn.disabled = false;

        responseText.textContent =
            "System error: " + String(error);
    }
});

// JARVIS AI CONNECTION

let jarvisToken = "";

async function askGemini(command) {

    if (!jarvisToken) {

        jarvisToken = prompt(
            "Enter JARVIS access token:"
        );

        if (!jarvisToken) {
            return "Access cancelled, Sir.";
        }
    }

    try {

        const response = await fetch(
            "https://jarvis-backend.rizqikeren2609.workers.dev",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + jarvisToken
                },
                body: JSON.stringify({
                    message: command
                })
            }
        );

        const data = await response.json();

        if (response.status === 401) {

            jarvisToken = "";

            return "Access denied, Sir. Incorrect token.";
        }

        if (!response.ok) {

            return "AI error: " + data.error +
                (data.code ? " (" + data.code + ")" : "");
        }

        return data.reply;

    } catch (error) {

        return "Connection failed, Sir.";
    }
}

// JARVIS COMMAND PROCESSOR

async function processCommand(command) {

    let answer;

    const normalized =
        command.toLowerCase().trim();

    if (normalized === "hello") {

        answer =
            "Hello, Sir. How may I assist you?";

    } else if (
        normalized === "time" ||
        normalized === "what time is it"
    ) {

        answer = "The current time is " +
            new Date().toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit"
            }) + ", Sir.";

    } else if (normalized === "who are you") {

        answer =
            "I am JARVIS, your personal AI assistant.";

    } else if (normalized === "how are you") {

        answer =
            "All systems are functioning normally, Sir.";

    } else if (normalized === "thank you") {

        answer =
            "Always a pleasure, Sir.";

    } else if (normalized === "shutdown") {

        if (isActive) activateJarvis();

        return;

    } else {

        responseText.textContent =
            "Thinking, Sir...";

        answer = await askGemini(command);
    }

    if (!isActive) return;

    responseText.textContent = answer;

    speak(answer);
}
