// JARVIS SYSTEM V1.4
// STARTUP AUDIO + CONVERSATION MEMORY

let isActive = false;
let isStarting = false;
let jarvisToken = "";
let sessionId = 0;
let isThinking = false;
let activeRecognition = null;

// HTML ELEMENTS

const statusText = document.getElementById("status");
const responseText = document.getElementById("response");
const greetingText = document.getElementById("greeting");
const activateBtn = document.getElementById("activateBtn");
const micBtn = document.getElementById("micBtn");

// STARTUP AUDIO

const startupAudio = new Audio(
    "https://rizqikeren2609-ui.github.io/JARVIS/jarvis-startup.mp3"
);

startupAudio.volume = 1.0;
startupAudio.preload = "auto";
startupAudio.loop = false;

function stopStartupAudio() {
    isStarting = false;
    startupAudio.pause();
    startupAudio.currentTime = 0;
}

function finishStartup() {

    if (!isActive || !isStarting) return;

    isStarting = false;

    responseText.textContent =
        "All systems are operational. How may I assist you?";

    speak("Good day, Sir. All systems are operational.");
}

startupAudio.addEventListener("ended", finishStartup);
startupAudio.addEventListener("error", finishStartup);

// CONVERSATION MEMORY

const MEMORY_KEY = "jarvis_memory_v1";
const MAX_HISTORY = 10;

let conversationHistory = [];

try {

    const saved = JSON.parse(
        localStorage.getItem(MEMORY_KEY) || "[]"
    );

    if (Array.isArray(saved)) {

        conversationHistory = saved
            .filter(item =>
                item &&
                ["user", "model"].includes(item.role) &&
                typeof item.text === "string"
            )
            .slice(-MAX_HISTORY);
    }

} catch (error) {

    conversationHistory = [];
}

function saveMemory(command, answer) {

    conversationHistory.push(
        {
            role: "user",
            text: command.slice(0, 4000)
        },
        {
            role: "model",
            text: answer.slice(0, 4000)
        }
    );

    conversationHistory =
        conversationHistory.slice(-MAX_HISTORY);

    try {

        localStorage.setItem(
            MEMORY_KEY,
            JSON.stringify(conversationHistory)
        );

    } catch (error) {

        console.log("Memory storage unavailable");
    }
}

function clearMemory() {

    conversationHistory = [];

    try {

        localStorage.removeItem(MEMORY_KEY);

        return true;

    } catch (error) {

        console.log("Memory storage unavailable");

        return false;
    }
}

// DIGITAL CLOCK

function updateClock() {

    const now = new Date();

    document.getElementById("clock").textContent =
        now.toLocaleTimeString("id-ID");
}

setInterval(updateClock, 1000);
updateClock();

// JARVIS VOICE SYSTEM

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

        console.log("Audio error:", event.error);
    };

    synth.speak(speech);
}

// JARVIS ACTIVATION SYSTEM

activateBtn.addEventListener(
    "click",
    activateJarvis
);

function activateJarvis() {

    sessionId++;

    if (!isActive) {

        isActive = true;
        isThinking = false;

        statusText.textContent =
            "SYSTEM ONLINE";

        greetingText.textContent =
            "Welcome back, Sir.";

        responseText.textContent =
            "Initializing JARVIS systems...";

        activateBtn.textContent =
            "DEACTIVATE JARVIS";

        micBtn.disabled = false;

        window.speechSynthesis?.cancel();

        startupAudio.currentTime = 0;
        isStarting = true;

        const currentSession = sessionId;

        startupAudio.play().catch(function(error) {

            if (currentSession !== sessionId) return;

            console.log("Startup audio error:", error);

            finishStartup();
        });

    } else {

        isActive = false;
        isThinking = false;

        stopStartupAudio();

        if (activeRecognition) {

            try {
                activeRecognition.abort();
            } catch (error) {
                console.log(error);
            }

            activeRecognition = null;
        }

        statusText.textContent =
            "SYSTEM STANDBY";

        greetingText.textContent =
            "Goodbye, Sir.";

        responseText.textContent =
            "JARVIS is entering standby mode.";

        activateBtn.textContent =
            "ACTIVATE JARVIS";

        micBtn.disabled = false;
        micBtn.textContent = "VOICE COMMAND";

        speak("Until next time, Sir.");
    }
}

// VOICE COMMAND SYSTEM

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

micBtn.addEventListener("click", function() {

    if (!isActive) {

        responseText.textContent =
            "Please activate JARVIS first.";

        return;
    }

    if (isThinking || activeRecognition) return;

    if (!SpeechRecognition) {

        responseText.textContent =
            "Speech recognition unavailable.";

        return;
    }

    try {

        stopStartupAudio();

        window.speechSynthesis?.cancel();

        const recognition = new SpeechRecognition();

        const currentSession = sessionId;

        activeRecognition = recognition;

        recognition.lang = "en-US";
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        micBtn.disabled = true;

        responseText.textContent =
            "Starting microphone...";

        recognition.onstart = function() {

            if (currentSession !== sessionId) return;

            micBtn.textContent =
                "LISTENING...";

            responseText.textContent =
                "Listening, Sir...";
        };

        recognition.onresult = function(event) {

            if (
                !isActive ||
                currentSession !== sessionId
            ) return;

            const command =
                event.results[0][0].transcript.trim();

            processCommand(command);
        };

        recognition.onerror = function(event) {

            if (
                !isActive ||
                currentSession !== sessionId
            ) return;

            responseText.textContent =
                "Microphone error: " + event.error;
        };

        recognition.onend = function() {

            if (activeRecognition === recognition) {
                activeRecognition = null;
            }

            if (currentSession !== sessionId) return;

            micBtn.disabled = isThinking;

            micBtn.textContent = isThinking
                ? "THINKING..."
                : "VOICE COMMAND";

            if (
                isActive &&
                responseText.textContent === "Listening, Sir..."
            ) {

                responseText.textContent =
                    "No command detected. Try again.";
            }
        };

        recognition.start();

    } catch (error) {

        activeRecognition = null;
        micBtn.disabled = false;
        micBtn.textContent = "VOICE COMMAND";

        responseText.textContent =
            "System error: " + String(error);
    }
});

// GEMINI AI CONNECTION

async function askGemini(command, currentSession) {

    if (!jarvisToken) {

        jarvisToken = prompt(
            "Enter JARVIS access token:"
        );

        if (!jarvisToken) {

            jarvisToken = "";

            return "Access cancelled, Sir.";
        }

        jarvisToken = jarvisToken.trim();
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
                    message: command,
                    history: conversationHistory
                })
            }
        );

        const data = await response.json();

        if (
            !isActive ||
            currentSession !== sessionId
        ) return "";

        if (response.status === 401) {

            jarvisToken = "";

            return "Access denied, Sir. Incorrect token.";
        }

        if (!response.ok) {

            return "AI error: " + data.error +
                (data.code ? " (" + data.code + ")" : "");
        }

        if (
            typeof data.reply !== "string" ||
            !data.reply.trim()
        ) {

            return "No AI response received, Sir.";
        }

        // SAVE SUCCESSFUL CONVERSATION

        saveMemory(command, data.reply);

        return data.reply;

    } catch (error) {

        return "Connection failed, Sir.";
    }
}

// JARVIS COMMAND PROCESSOR

async function processCommand(command) {

    if (!isActive || isThinking) return;

    let answer;

    const currentSession = sessionId;

    const normalized = command
        .toLowerCase()
        .trim()
        .replace(/[.!?]+$/, "");

    // CLEAR MEMORY

    if (
        normalized === "clear memory" ||
        normalized === "forget everything" ||
        normalized === "hapus memori"
    ) {

        const cleared = clearMemory();

        answer = cleared
            ? "Conversation memory cleared, Sir."
            : "Session memory cleared, but local storage could not be cleared, Sir.";

    // MEMORY STATUS

    } else if (
        normalized === "memory status" ||
        normalized === "check memory"
    ) {

        answer =
            "Memory system operational, Sir. " +
            conversationHistory.length +
            " messages currently stored.";

    // BASIC COMMANDS

    } else if (normalized === "hello") {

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

        activateJarvis();

        return;

    // ADVANCED AI COMMANDS

    } else {

        isThinking = true;

        micBtn.disabled = true;

        micBtn.textContent =
            "THINKING...";

        responseText.textContent =
            "Thinking, Sir...";

        try {

            answer = await askGemini(
                command,
                currentSession
            );

        } finally {

            if (currentSession === sessionId) {

                isThinking = false;

                micBtn.disabled =
                    activeRecognition !== null;

                micBtn.textContent =
                    "VOICE COMMAND";
            }
        }
    }

    if (
        !isActive ||
        currentSession !== sessionId ||
        !answer
    ) return;

    responseText.textContent = answer;

    speak(answer);
}

// SYSTEM INITIALIZATION

console.log("JARVIS V1.4 ONLINE");
console.log("CONVERSATION MEMORY READY");
