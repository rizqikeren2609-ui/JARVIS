
// ========================================
// JARVIS SYSTEM V1.6
// CINEMATIC HUD INTERFACE
// ========================================

let isActive = false;
let isStarting = false;
let isThinking = false;

let jarvisToken = "";
let sessionId = 0;
let speechId = 0;
let activeRecognition = null;
let typingTimer = null;
let pendingRequest = null;

// HTML ELEMENTS

const statusText = document.getElementById("status");
const responseText = document.getElementById("response");
const greetingText = document.getElementById("greeting");

const activateBtn = document.getElementById("activateBtn");
const micBtn = document.getElementById("micBtn");
const fullscreenBtn = document.getElementById("fullscreenBtn");

const equalizer = document.getElementById("equalizer");
const particles = document.getElementById("particles");

const systemIndicator = document.getElementById("systemIndicator");

const hudCore = document.getElementById("hudCore");
const hudAI = document.getElementById("hudAI");
const hudMemory = document.getElementById("hudMemory");
const hudVoice = document.getElementById("hudVoice");

const startupProgress = document.getElementById("startupProgress");
const progressPercent = document.getElementById("progressPercent");
const progressFill = document.getElementById("progressFill");

// ========================================
// CONVERSATION MEMORY
// ========================================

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

function updateMemoryHUD() {

    hudMemory.textContent =
        conversationHistory.length + " MSG";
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

    updateMemoryHUD();
}

function clearMemory() {

    conversationHistory = [];

    updateMemoryHUD();

    try {

        localStorage.removeItem(MEMORY_KEY);

        return true;

    } catch (error) {

        return false;
    }
}

// ========================================
// DYNAMIC HUD SYSTEM
// ========================================

function setState(state) {

    document.body.dataset.state = state;

    const states = {
        standby: "SYSTEM STANDBY",
        startup: "SYSTEM INITIALIZING",
        online: "SYSTEM ONLINE",
        listening: "SYSTEM LISTENING",
        thinking: "PROCESSING REQUEST",
        speaking: "SYSTEM SPEAKING"
    };

    statusText.textContent =
        states[state] || "SYSTEM ONLINE";

    systemIndicator.textContent =
        isActive
            ? "SYSTEM ACTIVE"
            : "SYSTEM STANDBY";

    hudCore.textContent =
        state === "startup"
            ? "BOOTING"
            : isActive
                ? "ONLINE"
                : "STANDBY";

    hudAI.textContent =
        state === "thinking"
            ? "PROCESSING"
            : "IDLE";

    if (state === "listening") {

        hudVoice.textContent = "LISTENING";

    } else if (state === "speaking") {

        hudVoice.textContent = "SPEAKING";

    } else if (state === "startup") {

        hudVoice.textContent = "STARTUP";

    } else {

        hudVoice.textContent = "IDLE";
    }

    startupProgress.hidden =
        state !== "startup";

    updateMemoryHUD();
}

// ========================================
// AMBIENT PARTICLE SYSTEM
// ========================================

function createParticles() {

    particles.textContent = "";

    for (let i = 0; i < 30; i++) {

        const particle =
            document.createElement("span");

        particle.className = "particle";

        particle.style.left =
            Math.random() * 100 + "%";

        particle.style.top =
            Math.random() * 100 + "%";

        particle.style.setProperty(
            "--duration",
            (8 + Math.random() * 15) + "s"
        );

        particle.style.setProperty(
            "--delay",
            (-Math.random() * 20) + "s"
        );

        particles.appendChild(particle);
    }
}

createParticles();

// ========================================
// MINI EQUALIZER
// ========================================

for (let i = 0; i < 19; i++) {

    const bar =
        document.createElement("span");

    bar.className = "eq-bar";

    const level =
        0.2 + 0.8 * Math.sin(
            Math.PI * (i + 1) / 20
        );

    bar.style.setProperty(
        "--level",
        level.toFixed(2)
    );

    bar.style.setProperty(
        "--speed",
        (0.25 + Math.random() * 0.5) + "s"
    );

    bar.style.setProperty(
        "--delay",
        (-Math.random()) + "s"
    );

    equalizer.appendChild(bar);
}

// ========================================
// FULLSCREEN SYSTEM
// ========================================

fullscreenBtn.addEventListener(
    "click",
    async function() {

        try {

            if (!document.fullscreenElement) {

                if (
                    document.documentElement
                        .requestFullscreen
                ) {

                    await document.documentElement
                        .requestFullscreen();

                } else {

                    alert(
                        "Fullscreen is unavailable in this browser."
                    );
                }

            } else {

                await document.exitFullscreen();
            }

        } catch (error) {

            alert(
                "Fullscreen unavailable. Try using Chrome."
            );
        }
    }
);

document.addEventListener(
    "fullscreenchange",
    function() {

        const fullscreen =
            Boolean(document.fullscreenElement);

        fullscreenBtn.textContent =
            fullscreen ? "×" : "⛶";

        fullscreenBtn.title =
            fullscreen
                ? "Exit fullscreen"
                : "Fullscreen";

        fullscreenBtn.setAttribute(
            "aria-label",
            fullscreenBtn.title
        );
    }
);

// ========================================
// TYPEWRITER EFFECT
// ========================================

function stopTyping() {

    if (typingTimer !== null) {

        clearTimeout(typingTimer);

        typingTimer = null;
    }

    responseText.classList.remove("typing");
}

function showResponse(text, animated = false) {

    stopTyping();

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!animated || reducedMotion) {

        responseText.textContent = text;

        return;
    }

    const characters = Array.from(text);

    let index = 0;

    const speed = 18;

    const step = Math.max(
        1,
        Math.ceil(characters.length / 250)
    );

    responseText.textContent = "";

    responseText.classList.add("typing");

    function typeNext() {

        index += step;

        responseText.textContent =
            characters.slice(0, index).join("");

        if (index < characters.length) {

            typingTimer =
                setTimeout(typeNext, speed);

        } else {

            typingTimer = null;

            responseText.classList.remove("typing");
        }
    }

    typeNext();
}

// ========================================
// STARTUP AUDIO SYSTEM
// ========================================

const startupAudio = new Audio(
    "https://rizqikeren2609-ui.github.io/JARVIS/jarvis-startup.mp3"
);

startupAudio.volume = 1.0;
startupAudio.preload = "auto";
startupAudio.loop = false;

function updateProgress(percent) {

    const value = Math.max(
        0,
        Math.min(100, percent)
    );

    progressPercent.textContent =
        Math.floor(value) + "%";

    progressFill.style.width =
        value + "%";
}

startupAudio.addEventListener(
    "timeupdate",
    function() {

        if (!isStarting) return;

        if (
            Number.isFinite(startupAudio.duration) &&
            startupAudio.duration > 0
        ) {

            const progress =
                startupAudio.currentTime /
                startupAudio.duration * 100;

            updateProgress(progress);
        }
    }
);

function stopStartupAudio() {

    isStarting = false;

    startupAudio.pause();

    startupAudio.currentTime = 0;

    startupProgress.hidden = true;

    updateProgress(0);
}

function finishStartup() {

    if (!isActive || !isStarting) return;

    isStarting = false;

    updateProgress(100);

    setState("online");

    micBtn.disabled = false;

    micBtn.textContent = "VOICE COMMAND";

    showResponse(
        "All systems are operational. How may I assist you?",
        true
    );

    speak(
        "Good day, Sir. All systems are operational."
    );
}

startupAudio.addEventListener(
    "ended",
    finishStartup
);

startupAudio.addEventListener(
    "error",
    finishStartup
);

// ========================================
// DIGITAL CLOCK
// ========================================

function updateClock() {

    document.getElementById("clock").textContent =
        new Date().toLocaleTimeString("id-ID");
}

setInterval(updateClock, 1000);

updateClock();

// ========================================
// JARVIS SPEECH SYSTEM
// ========================================

function stopSpeech() {

    speechId++;

    window.speechSynthesis?.cancel();
}

function speak(text) {

    if (!("speechSynthesis" in window)) {

        setState(
            isActive ? "online" : "standby"
        );

        return;
    }

    stopSpeech();

    const currentSpeech = speechId;
    const currentSession = sessionId;

    const synth = window.speechSynthesis;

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

    function validSpeech() {

        return (
            currentSpeech === speechId &&
            currentSession === sessionId
        );
    }

    speech.onstart = function() {

        if (!validSpeech()) return;

        if (isActive) {

            setState("speaking");
        }
    };

    speech.onend = function() {

        if (!validSpeech()) return;

        setState(
            isActive ? "online" : "standby"
        );
    };

    speech.onerror = function(event) {

        if (!validSpeech()) return;

        setState(
            isActive ? "online" : "standby"
        );

        if (
            event.error === "canceled" ||
            event.error === "interrupted"
        ) return;

        console.log(
            "Audio error:",
            event.error
        );
    };

    try {

        synth.speak(speech);

    } catch (error) {

        setState(
            isActive ? "online" : "standby"
        );
    }
}

// ========================================
// ACTIVATION SYSTEM
// ========================================

activateBtn.addEventListener(
    "click",
    activateJarvis
);

function activateJarvis() {

    sessionId++;

    stopTyping();

    if (!isActive) {

        isActive = true;
        isThinking = false;

        stopSpeech();

        setState("startup");

        greetingText.textContent =
            "Welcome back, Sir.";

        showResponse(
            "Initializing JARVIS systems..."
        );

        activateBtn.textContent =
            "DEACTIVATE JARVIS";

        micBtn.disabled = false;

        micBtn.textContent =
            "VOICE COMMAND";

        updateProgress(0);

        startupAudio.currentTime = 0;

        isStarting = true;

        const currentSession = sessionId;

        startupAudio.play().catch(function(error) {

            if (
                currentSession !== sessionId
            ) return;

            console.log(
                "Startup audio error:",
                error
            );

            finishStartup();
        });

    } else {

        isActive = false;
        isThinking = false;

        stopStartupAudio();
        stopSpeech();

        if (pendingRequest) {

            pendingRequest.abort();

            pendingRequest = null;
        }

        if (activeRecognition) {

            try {

                activeRecognition.abort();

            } catch (error) {

                console.log(error);
            }

            activeRecognition = null;
        }

        setState("standby");

        greetingText.textContent =
            "Goodbye, Sir.";

        showResponse(
            "JARVIS is entering standby mode."
        );

        activateBtn.textContent =
            "ACTIVATE JARVIS";

        micBtn.disabled = false;

        micBtn.textContent =
            "VOICE COMMAND";

        speak("Until next time, Sir.");
    }
}

// ========================================
// VOICE COMMAND SYSTEM
// ========================================

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

micBtn.addEventListener(
    "click",
    function() {

        if (!isActive) {

            showResponse(
                "Please activate JARVIS first."
            );

            return;
        }

        if (isThinking || activeRecognition) {

            return;
        }

        if (!SpeechRecognition) {

            showResponse(
                "Speech recognition unavailable."
            );

            return;
        }

        try {

            stopStartupAudio();
            stopSpeech();
            stopTyping();

            const recognition =
                new SpeechRecognition();

            const currentSession = sessionId;

            activeRecognition = recognition;

            recognition.lang = "en-US";
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.maxAlternatives = 1;

            micBtn.disabled = true;

            setState("listening");

            showResponse(
                "Starting microphone..."
            );

            recognition.onstart = function() {

                if (
                    currentSession !== sessionId
                ) return;

                setState("listening");

                micBtn.textContent =
                    "LISTENING...";

                showResponse(
                    "Listening, Sir..."
                );
            };

            recognition.onresult = function(event) {

                if (
                    !isActive ||
                    currentSession !== sessionId
                ) return;

                const command =
                    event.results[0][0]
                    .transcript.trim();

                processCommand(command);
            };

            recognition.onerror = function(event) {

                if (
                    !isActive ||
                    currentSession !== sessionId
                ) return;

                setState("online");

                showResponse(
                    "Microphone error: " + event.error
                );
            };

            recognition.onend = function() {

                if (
                    activeRecognition === recognition
                ) {

                    activeRecognition = null;
                }

                if (
                    currentSession !== sessionId
                ) return;

                micBtn.disabled = isThinking;

                micBtn.textContent = isThinking
                    ? "THINKING..."
                    : "VOICE COMMAND";

                if (
                    isActive &&
                    document.body.dataset.state ===
                        "listening"
                ) {

                    setState("online");

                    showResponse(
                        "No command detected. Try again."
                    );
                }
            };

            recognition.start();

        } catch (error) {

            activeRecognition = null;

            micBtn.disabled = false;

            micBtn.textContent =
                "VOICE COMMAND";

            setState("online");

            showResponse(
                "System error: " + String(error)
            );
        }
    }
);

// ========================================
// GEMINI AI CONNECTION
// ========================================

async function askGemini(
    command,
    currentSession
) {

    if (!jarvisToken) {

        jarvisToken = (
            prompt("Enter JARVIS access token:") || ""
        ).trim();

        if (!jarvisToken) {

            return "Access cancelled, Sir.";
        }
    }

    const controller = new AbortController();

    pendingRequest = controller;

    const timeout = setTimeout(
        () => controller.abort(),
        90000
    );

    try {

        const response = await fetch(
            "https://jarvis-backend.rizqikeren2609.workers.dev",
            {
                method: "POST",

                signal: controller.signal,

                headers: {
                    "Content-Type": "application/json",

                    "Authorization":
                        "Bearer " + jarvisToken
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
                (data.code
                    ? " (" + data.code + ")"
                    : "");
        }

        if (
            typeof data.reply !== "string" ||
            !data.reply.trim()
        ) {

            return "No AI response received, Sir.";
        }

        saveMemory(command, data.reply);

        return data.reply;

    } catch (error) {

        if (
            !isActive ||
            currentSession !== sessionId
        ) return "";

        if (error.name === "AbortError") {

            return "Request timed out, Sir. Please try again.";
        }

        return "Connection failed, Sir.";

    } finally {

        clearTimeout(timeout);

        if (pendingRequest === controller) {

            pendingRequest = null;
        }
    }
}

// ========================================
// COMMAND PROCESSOR
// ========================================

async function processCommand(command) {

    if (!isActive || isThinking) return;

    let answer;

    const currentSession = sessionId;

    const normalized = command
        .toLowerCase()
        .trim()
        .replace(/[.!?]+$/, "");

    setState("online");

    // MEMORY COMMANDS

    if (
        normalized === "clear memory" ||
        normalized === "forget everything" ||
        normalized === "hapus memori"
    ) {

        const cleared = clearMemory();

        answer = cleared
            ? "Conversation memory cleared, Sir."
            : "Session memory cleared, but local storage could not be cleared, Sir.";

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

        answer =
            "The current time is " +
            new Date().toLocaleTimeString(
                "en-US",
                {
                    hour: "2-digit",
                    minute: "2-digit"
                }
            ) + ", Sir.";

    } else if (
        normalized === "who are you"
    ) {

        answer =
            "I am JARVIS, your personal AI assistant.";

    } else if (
        normalized === "how are you"
    ) {

        answer =
            "All systems are functioning normally, Sir.";

    } else if (
        normalized === "thank you"
    ) {

        answer =
            "Always a pleasure, Sir.";

    } else if (
        normalized === "shutdown"
    ) {

        activateJarvis();

        return;

    // GEMINI AI

    } else {

        isThinking = true;

        micBtn.disabled = true;

        micBtn.textContent =
            "THINKING...";

        setState("thinking");

        showResponse(
            "Thinking, Sir..."
        );

        try {

            answer = await askGemini(
                command,
                currentSession
            );

        } finally {

            if (
                currentSession === sessionId
            ) {

                isThinking = false;

                micBtn.disabled =
                    activeRecognition !== null;

                micBtn.textContent =
                    "VOICE COMMAND";

                setState("online");
            }
        }
    }

    if (
        !isActive ||
        currentSession !== sessionId ||
        !answer
    ) return;

    showResponse(answer, true);

    speak(answer);
}

// ========================================
// SYSTEM INITIALIZATION
// ========================================

updateProgress(0);

updateMemoryHUD();

setState("standby");

console.log("JARVIS V1.6 ONLINE");
console.log("CINEMATIC HUD READY");
console.log("FULLSCREEN SYSTEM READY");
console.log("TYPEWRITER SYSTEM READY");
console.log("CONVERSATION MEMORY READY");
