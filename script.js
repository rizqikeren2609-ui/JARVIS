
// ========================================
// JARVIS V1.8.0
// CONTINUOUS CONVERSATION SYSTEM
// DADDY'S HOME PROTOCOL
// ========================================

let isActive = false;
let isStarting = false;
let isThinking = false;
let isSpeaking = false;

let wakeEnabled = false;
let micListening = false;
let conversationActive = false;

let jarvisToken = "";
let sessionId = 0;
let speechId = 0;

let activeRecognition = null;
let recognitionMode = null;

let restartTimer = null;
let typingTimer = null;
let speechTimer = null;
let conversationInterval = null;
let conversationDeadline = 0;

let pendingRequest = null;
let recognitionErrors = 0;

let activationBuffer = "";
let lastActivationTime = 0;

const CONVERSATION_TIMEOUT = 15000;

const ACTIVATION_PHRASE =
    "Wake up Jarvis, daddy's home";

// ========================================
// HTML ELEMENTS
// ========================================

const $ = id => document.getElementById(id);

const statusText = $("status");
const responseText = $("response");
const responseScroll = $("responseScroll");
const greetingText = $("greeting");

const activateBtn = $("activateBtn");
const micBtn = $("micBtn");
const fullscreenBtn = $("fullscreenBtn");

const wakeBtn = $("wakeBtn");
const wakeBtnText = $("wakeBtnText");
const wakeHint = $("wakeHint");

const wakeIndicator = $("wakeIndicator");
const wakeIndicatorText = $("wakeIndicatorText");

const equalizer = $("equalizer");
const particles = $("particles");

const systemIndicator = $("systemIndicator");

const hudCore = $("hudCore");
const hudAI = $("hudAI");
const hudMemory = $("hudMemory");
const hudVoice = $("hudVoice");
const hudWake = $("hudWake");
const hudMic = $("hudMic");

const startupProgress = $("startupProgress");
const progressPercent = $("progressPercent");
const progressFill = $("progressFill");

const speechDebug = $("speechDebug");
const liveTranscript = $("liveTranscript");
const detectionStatus = $("detectionStatus");

const conversationPanel = $("conversationPanel");
const conversationStatus = $("conversationStatus");
const conversationFill = $("conversationFill");
const conversationTimer = $("conversationTimer");

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

// ========================================
// SPEECH DEBUG
// ========================================

function debugSpeech(text, status, result = "") {

    speechDebug.hidden = false;
    speechDebug.dataset.result = result;

    liveTranscript.textContent = text;
    detectionStatus.textContent = status;

    console.log("Speech:", text, status);
}

function hideSpeechDebug() {

    speechDebug.hidden = true;
}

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

        console.log("Memory unavailable");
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
// HUD SYSTEM
// ========================================

function updateWakeHUD() {

    document.body.dataset.wake =
        wakeEnabled ? "on" : "off";

    document.body.dataset.mic =
        micListening ? "on" : "off";

    document.body.dataset.conversation =
        conversationActive ? "on" : "off";

    wakeBtn.disabled = !SpeechRecognition;

    wakeBtn.setAttribute(
        "aria-pressed",
        String(wakeEnabled)
    );

    wakeBtnText.textContent =
        wakeEnabled
            ? "WAKE WORD: ON"
            : "WAKE WORD: OFF";

    hudWake.textContent =
        wakeEnabled ? "ON" : "OFF";

    hudMic.textContent =
        micListening ? "LISTENING" : "OFF";

    wakeIndicator.hidden = !(
        wakeEnabled &&
        micListening &&
        (
            recognitionMode === "wake" ||
            recognitionMode === "activation"
        )
    );

    wakeIndicatorText.textContent =
        isActive
            ? "AWAITING WAKE WORD"
            : "AWAITING ACTIVATION";

    if (!SpeechRecognition) {

        wakeHint.textContent =
            "Speech recognition unavailable.";

    } else if (conversationActive) {

        wakeHint.textContent =
            "Speak naturally, Sir.";

    } else if (wakeEnabled && !isActive) {

        wakeHint.textContent =
            'Say "' + ACTIVATION_PHRASE + '"';

    } else if (wakeEnabled) {

        wakeHint.textContent =
            'Say "Hey, Jarvis" to begin.';

    } else {

        wakeHint.textContent =
            "Enable wake word for hands-free control.";
    }

    micBtn.disabled =
        !isActive ||
        isThinking ||
        recognitionMode === "command" ||
        recognitionMode === "followup";
}

function setState(state) {

    document.body.dataset.state = state;

    const states = {
        standby: "SYSTEM STANDBY",
        startup: "SYSTEM INITIALIZING",
        online: "SYSTEM ONLINE",
        wake: "AWAITING WAKE WORD",
        listening: "SYSTEM LISTENING",
        conversation: "CONVERSATION MODE",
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

    const voiceStates = {
        listening: "LISTENING",
        conversation: "LISTENING",
        speaking: "SPEAKING",
        startup: "STARTUP"
    };

    hudVoice.textContent =
        voiceStates[state] || "IDLE";

    startupProgress.hidden =
        state !== "startup";

    updateMemoryHUD();
    updateWakeHUD();
}

// ========================================
// AMBIENT PARTICLES
// ========================================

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
// FULLSCREEN
// ========================================

fullscreenBtn.addEventListener(
    "click",
    async function() {

        try {

            if (!document.fullscreenElement) {

                await document.documentElement
                    .requestFullscreen();

            } else {

                await document.exitFullscreen();
            }

        } catch (error) {

            alert("Fullscreen unavailable.");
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
// TYPEWRITER RESPONSE
// ========================================

function stopTyping() {

    clearTimeout(typingTimer);

    typingTimer = null;

    responseText.classList.remove("typing");
}

function showResponse(text, animated = false) {

    stopTyping();

    responseScroll.scrollTop = 0;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!animated || reducedMotion) {

        responseText.textContent = text;

        return;
    }

    const characters = Array.from(text);

    let index = 0;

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
                setTimeout(typeNext, 18);

        } else {

            typingTimer = null;

            responseText.classList.remove("typing");
        }
    }

    typeNext();
}

// ========================================
// STARTUP AUDIO
// ========================================

const startupAudio = new Audio(
    "https://rizqikeren2609-ui.github.io/JARVIS/jarvis-startup.mp3"
);

startupAudio.volume = 1;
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

            updateProgress(
                startupAudio.currentTime /
                startupAudio.duration * 100
            );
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

function finishStartup(completed = false) {

    if (!isActive || !isStarting) return;

    isStarting = false;

    updateProgress(completed ? 100 : 0);

    setState("online");

    const greeting =
        "Welcome home, Sir. All systems are operational.";

    showResponse(greeting, true);

    speak(greeting, false);
}

startupAudio.addEventListener(
    "ended",
    () => finishStartup(true)
);

startupAudio.addEventListener(
    "error",
    () => finishStartup(false)
);

// ========================================
// DIGITAL CLOCK
// ========================================

function updateClock() {

    $("clock").textContent =
        new Date().toLocaleTimeString("id-ID");
}

setInterval(updateClock, 1000);

updateClock();

// ========================================
// CONVERSATION TIMEOUT SYSTEM
// ========================================

function pauseConversationTimer() {

    clearInterval(conversationInterval);

    conversationInterval = null;
    conversationDeadline = 0;

    conversationPanel.hidden = true;
}

function endConversation() {

    pauseConversationTimer();

    conversationActive = false;

    updateWakeHUD();
}

function startConversationTimer() {

    if (
        !isActive ||
        !wakeEnabled ||
        !conversationActive
    ) return;

    pauseConversationTimer();

    conversationDeadline =
        Date.now() + CONVERSATION_TIMEOUT;

    conversationPanel.hidden = false;

    conversationStatus.textContent =
        "AWAITING FOLLOW-UP";

    function tick() {

        const remaining = Math.max(
            0,
            conversationDeadline - Date.now()
        );

        const seconds =
            Math.ceil(remaining / 1000);

        conversationTimer.textContent =
            "Conversation timeout: " +
            seconds + "s";

        conversationFill.style.width =
            remaining /
            CONVERSATION_TIMEOUT * 100 + "%";

        if (remaining <= 0) {

            endConversation();

            stopRecognition();

            setState("online");

            scheduleRecognition(800);
        }
    }

    conversationInterval =
        setInterval(tick, 200);

    tick();
}

function beginConversation() {

    if (
        !isActive ||
        !wakeEnabled ||
        document.hidden
    ) return;

    conversationActive = true;

    updateWakeHUD();

    scheduleRecognition(700);
}

// ========================================
// MICROPHONE CONTROL
// ========================================

function cancelRestart() {

    clearTimeout(restartTimer);

    restartTimer = null;
}

function stopRecognition() {

    cancelRestart();

    if (activeRecognition) {

        const recognition = activeRecognition;

        activeRecognition = null;

        recognition.onstart = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.onspeechstart = null;
        recognition.onaudiostart = null;
        recognition.onspeechend = null;

        try {

            recognition.abort();

        } catch (error) {

            console.log(error);
        }
    }

    recognitionMode = null;
    micListening = false;

    micBtn.textContent =
        isThinking
            ? "THINKING..."
            : "VOICE COMMAND";

    updateWakeHUD();
}

// ========================================
// AUTOMATIC RECOGNITION
// ========================================

function scheduleRecognition(delay = 800) {

    cancelRestart();

    if (
        !wakeEnabled ||
        isStarting ||
        isThinking ||
        isSpeaking ||
        document.hidden
    ) return;

    const currentSession = sessionId;

    restartTimer = setTimeout(function() {

        restartTimer = null;

        if (
            currentSession !== sessionId ||
            !wakeEnabled ||
            isStarting ||
            isThinking ||
            isSpeaking ||
            activeRecognition ||
            document.hidden
        ) return;

        let nextMode;

        if (!isActive) {

            nextMode = "activation";

        } else if (conversationActive) {

            nextMode = "followup";

        } else {

            nextMode = "wake";
        }

        startRecognition(nextMode);

    }, delay);
}

// ========================================
// SPEECH SYNTHESIS
// ========================================

function stopSpeech() {

    speechId++;

    clearTimeout(speechTimer);

    speechTimer = null;
    isSpeaking = false;

    window.speechSynthesis?.cancel();
}

function speak(text, continueConversation = false) {

    pauseConversationTimer();

    stopRecognition();
    stopSpeech();

    const currentSpeech = speechId;
    const currentSession = sessionId;

    isSpeaking = true;

    let finished = false;

    function finishSpeech() {

        if (
            finished ||
            currentSpeech !== speechId ||
            currentSession !== sessionId
        ) return;

        finished = true;

        clearTimeout(speechTimer);

        isSpeaking = false;

        setState(
            isActive ? "online" : "standby"
        );

        if (
            continueConversation &&
            isActive &&
            wakeEnabled
        ) {

            beginConversation();

        } else {

            endConversation();

            if (wakeEnabled) {

                scheduleRecognition(1000);
            }
        }
    }

    if (!("speechSynthesis" in window)) {

        finishSpeech();

        return;
    }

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

    speech.onstart = function() {

        if (
            currentSpeech !== speechId ||
            currentSession !== sessionId
        ) return;

        if (isActive) {

            setState("speaking");
        }
    };

    speech.onend = finishSpeech;
    speech.onerror = finishSpeech;

    speechTimer = setTimeout(function() {

        if (
            currentSpeech !== speechId ||
            currentSession !== sessionId
        ) return;

        synth.cancel();

        finishSpeech();

    }, Math.max(15000, text.length * 150));

    try {

        synth.speak(speech);

    } catch (error) {

        finishSpeech();
    }
}

// ========================================
// ACTIVATION SYSTEM
// ========================================

function activateJarvis() {

    if (isActive) return;

    sessionId++;

    endConversation();

    stopRecognition();
    stopSpeech();
    stopTyping();

    isActive = true;
    isThinking = false;
    isStarting = true;

    recognitionErrors = 0;
    activationBuffer = "";
    lastActivationTime = 0;

    hideSpeechDebug();

    setState("startup");

    greetingText.textContent =
        "Welcome home, Sir.";

    showResponse(
        "Initializing JARVIS systems..."
    );

    activateBtn.textContent =
        "DEACTIVATE JARVIS";

    micBtn.textContent =
        "VOICE COMMAND";

    updateProgress(0);

    startupAudio.currentTime = 0;

    const currentSession = sessionId;

    startupAudio.play().catch(function(error) {

        if (
            currentSession !== sessionId
        ) return;

        console.log(
            "Startup audio unavailable:",
            error
        );

        finishStartup(false);
    });

    updateWakeHUD();
}

// ========================================
// SHUTDOWN SYSTEM
// ========================================

function deactivateJarvis() {

    if (!isActive) return;

    sessionId++;

    isActive = false;
    isThinking = false;

    activationBuffer = "";
    lastActivationTime = 0;

    endConversation();

    stopRecognition();
    stopSpeech();
    stopTyping();
    stopStartupAudio();

    if (pendingRequest) {

        pendingRequest.abort();

        pendingRequest = null;
    }

    hideSpeechDebug();

    setState("standby");

    greetingText.textContent =
        "Goodbye, Sir.";

    showResponse(
        "JARVIS is entering standby mode."
    );

    activateBtn.textContent =
        "ACTIVATE JARVIS";

    micBtn.textContent =
        "VOICE COMMAND";

    updateWakeHUD();

    speak("Until next time, Sir.", false);
}

activateBtn.addEventListener(
    "click",
    function() {

        if (isActive) {

            deactivateJarvis();

        } else {

            activateJarvis();
        }
    }
);

// ========================================
// WAKE WORD TOGGLE
// ========================================

wakeBtn.addEventListener(
    "click",
    function() {

        if (!SpeechRecognition) return;

        wakeEnabled = !wakeEnabled;

        recognitionErrors = 0;
        activationBuffer = "";
        lastActivationTime = 0;

        updateWakeHUD();

        if (wakeEnabled) {

            debugSpeech(
                "Waiting for speech...",
                "INITIALIZING MICROPHONE",
                "listening"
            );

            if (
                isStarting ||
                isThinking ||
                isSpeaking
            ) {

                wakeHint.textContent =
                    "Wake word will start when ready.";

                return;
            }

            const wasListening =
                activeRecognition !== null;

            stopRecognition();

            if (wasListening) {

                scheduleRecognition(1000);

            } else {

                startRecognition(
                    isActive ? "wake" : "activation"
                );
            }

        } else {

            endConversation();

            stopRecognition();

            hideSpeechDebug();

            if (
                !isStarting &&
                !isThinking &&
                !isSpeaking
            ) {

                setState(
                    isActive ? "online" : "standby"
                );

                showResponse(
                    "Wake word disabled, Sir."
                );
            }
        }
    }
);

// ========================================
// FLEXIBLE SPEECH DETECTION
// ========================================

function normalizeSpeech(text) {

    return text
        .toLowerCase()
        .replace(/[’']/g, "")
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function detectActivation(transcript) {

    const text = normalizeSpeech(transcript);

    const pattern =
        /\bwake\s*up\s+(?:jarvis|jar ves|jar viss|jar vice|jarvice|jarviss|jarvus|jervis|jarv is|javis)\s+(?:daddys|daddy s|daddy is|daddies|daddy|daddys at|daddy is at)\s+home\b/i;

    return pattern.test(text);
}

function detectWakeWord(transcript) {

    const pattern =
        /\b(?:hey|hi|hello|okay|ok)\s*[, ]*\s*(?:jarvis|jar ves|jarvice|jarviss|jarvus|jervis|javis)\b/i;

    const match = transcript.match(pattern);

    if (!match) return null;

    return {

        command: transcript
            .slice(match.index + match[0].length)
            .replace(/^[,.\s!?]+/, "")
            .trim()
    };
}

// ========================================
// SPEECH RECOGNITION ENGINE
// ========================================

function startRecognition(mode = "command") {

    if (
        !SpeechRecognition ||
        activeRecognition ||
        isStarting ||
        isThinking ||
        isSpeaking ||
        document.hidden
    ) return;

    if (
        mode === "activation" &&
        (isActive || !wakeEnabled)
    ) return;

    if (
        mode !== "activation" &&
        !isActive
    ) return;

    if (
        ["wake", "followup"].includes(mode) &&
        !wakeEnabled
    ) return;

    if (
        mode === "followup" &&
        !conversationActive
    ) return;

    cancelRestart();

    const recognition =
        new SpeechRecognition();

    const currentSession = sessionId;

    activeRecognition = recognition;
    recognitionMode = mode;

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    let receivedCommand = null;
    let wakeDetected = false;
    let activationDetected = false;
    let recognitionError = null;
    let completed = false;
    let stopTimer = null;

    function validRecognition() {

        return (
            currentSession === sessionId &&
            activeRecognition === recognition
        );
    }

    function completeRecognition() {

        if (
            completed ||
            !validRecognition()
        ) return;

        completed = true;

        clearTimeout(stopTimer);

        activeRecognition = null;
        recognitionMode = null;
        micListening = false;

        micBtn.textContent =
            "VOICE COMMAND";

        setState(
            isActive ? "online" : "standby"
        );

        if (
            activationDetected &&
            wakeEnabled &&
            !isActive
        ) {

            activateJarvis();

            return;
        }

        if (wakeDetected && isActive) {

            if (!wakeEnabled) return;

            conversationActive = true;

            if (receivedCommand) {

                processCommand(receivedCommand);

            } else {

                showResponse("Yes, Sir?", true);

                speak("Yes, Sir?", true);
            }

            return;
        }

        if (receivedCommand && isActive) {

            pauseConversationTimer();

            processCommand(receivedCommand);

            return;
        }

        if (mode === "followup") {

            if (!wakeEnabled) {

                endConversation();

            } else if (conversationActive) {

                if (!conversationDeadline) {

                    startConversationTimer();
                }

                scheduleRecognition(
                    recognitionError === "network"
                        ? 3000
                        : 500
                );

                return;
            }
        }

        if (
            mode === "command" &&
            !recognitionError
        ) {

            showResponse(
                "No command detected, Sir."
            );
        }

        if (wakeEnabled) {

            scheduleRecognition(
                recognitionError === "network"
                    ? 3000
                    : 800
            );
        }

        updateWakeHUD();
    }

    function requestRecognitionStop() {

        if (stopTimer) return;

        stopTimer = setTimeout(function() {

            if (!validRecognition()) return;

            try {

                recognition.abort();

            } catch (error) {

                console.log(error);
            }

            completeRecognition();

        }, 1800);

        try {

            recognition.stop();

        } catch (error) {

            console.log(error);
        }
    }

    recognition.onstart = function() {

        if (!validRecognition()) return;

        micListening = true;

        if (mode === "activation") {

            setState("standby");

            showResponse(
                'Say "' +
                ACTIVATION_PHRASE +
                '" to activate.'
            );

        } else if (mode === "wake") {

            setState("wake");

            // Keep the previous AI answer visible.

        } else if (mode === "followup") {

            setState("conversation");

            micBtn.textContent =
                "LISTENING...";

            if (!conversationDeadline) {

                startConversationTimer();
            }

        } else {

            setState("listening");

            showResponse(
                "Listening, Sir..."
            );

            micBtn.textContent =
                "LISTENING...";
        }

        debugSpeech(
            liveTranscript.textContent ||
                "Waiting for speech...",
            "MICROPHONE LISTENING",
            "listening"
        );

        updateWakeHUD();
    };

    recognition.onaudiostart = function() {

        if (!validRecognition()) return;

        debugSpeech(
            liveTranscript.textContent ||
                "Waiting for speech...",
            "AUDIO CAPTURE ACTIVE",
            "listening"
        );
    };

    recognition.onspeechstart = function() {

        if (!validRecognition()) return;

        if (mode === "followup") {

            pauseConversationTimer();
        }

        debugSpeech(
            "Receiving your voice...",
            "VOICE DETECTED",
            "listening"
        );
    };

    recognition.onresult = function(event) {

        if (!validRecognition()) return;

        if (
            activationDetected ||
            wakeDetected ||
            receivedCommand !== null
        ) return;

        for (
            let i = event.resultIndex;
            i < event.results.length;
            i++
        ) {

            const result = event.results[i];

            const transcript =
                result[0].transcript.trim();

            if (!transcript) continue;

            debugSpeech(
                transcript,
                result.isFinal
                    ? "TRANSCRIPT RECEIVED"
                    : "RECOGNIZING SPEECH...",
                "listening"
            );

            if (!result.isFinal) continue;

            recognitionErrors = 0;

            if (mode === "activation") {

                const now = Date.now();

                if (
                    now - lastActivationTime > 10000
                ) {

                    activationBuffer = "";
                }

                lastActivationTime = now;

                let matched = false;

                for (
                    let a = 0;
                    a < result.length;
                    a++
                ) {

                    const alternative =
                        result[a].transcript.trim();

                    const combined = (
                        activationBuffer +
                        " " +
                        alternative
                    ).slice(-200);

                    if (
                        detectActivation(alternative) ||
                        detectActivation(combined)
                    ) {

                        matched = true;

                        debugSpeech(
                            combined.trim(),
                            "ACTIVATION PHRASE MATCHED",
                            "matched"
                        );

                        break;
                    }
                }

                if (!matched) {

                    activationBuffer = (
                        activationBuffer +
                        " " +
                        transcript
                    ).slice(-200);

                    debugSpeech(
                        transcript,
                        "PHRASE NOT MATCHED",
                        "listening"
                    );

                    continue;
                }

                activationDetected = true;

                requestRecognitionStop();

                return;

            } else if (mode === "wake") {

                let detected = null;

                for (
                    let a = 0;
                    a < result.length;
                    a++
                ) {

                    detected = detectWakeWord(
                        result[a].transcript.trim()
                    );

                    if (detected) break;
                }

                if (!detected) {

                    debugSpeech(
                        transcript,
                        "WAITING FOR HEY JARVIS",
                        "listening"
                    );

                    continue;
                }

                wakeDetected = true;

                receivedCommand =
                    detected.command;

                debugSpeech(
                    transcript,
                    "WAKE WORD MATCHED",
                    "matched"
                );

                requestRecognitionStop();

                return;

            } else {

                pauseConversationTimer();

                receivedCommand = transcript;

                const detected =
                    detectWakeWord(transcript);

                if (detected?.command) {

                    receivedCommand =
                        detected.command;
                }

                debugSpeech(
                    transcript,
                    mode === "followup"
                        ? "FOLLOW-UP RECEIVED"
                        : "COMMAND RECEIVED",
                    "matched"
                );

                requestRecognitionStop();

                return;
            }
        }
    };

    recognition.onerror = function(event) {

        if (!validRecognition()) return;

        recognitionError = event.error;

        micListening = false;

        debugSpeech(
            liveTranscript.textContent ||
                "No transcript received",
            "MICROPHONE: " +
                event.error.toUpperCase(),
            "error"
        );

        const fatalErrors = [
            "not-allowed",
            "service-not-allowed",
            "audio-capture",
            "language-not-supported"
        ];

        if (
            fatalErrors.includes(event.error)
        ) {

            wakeEnabled = false;

            endConversation();

            showResponse(
                "Microphone unavailable: " +
                event.error
            );

        } else if (
            event.error !== "no-speech" &&
            event.error !== "aborted"
        ) {

            recognitionErrors++;

            if (recognitionErrors >= 3) {

                wakeEnabled = false;

                endConversation();

                showResponse(
                    "Wake word paused. Enable it again."
                );
            }
        }

        updateWakeHUD();

        requestRecognitionStop();
    };

    recognition.onend = completeRecognition;

    try {

        recognition.start();

    } catch (error) {

        stopRecognition();

        wakeEnabled = false;

        endConversation();

        setState(
            isActive ? "online" : "standby"
        );

        debugSpeech(
            error.message ||
                "Microphone start failed",
            "RECOGNITION START ERROR",
            "error"
        );

        showResponse(
            "Microphone could not start. Please try again."
        );

        updateWakeHUD();
    }
}

// ========================================
// MANUAL VOICE COMMAND
// ========================================

micBtn.addEventListener(
    "click",
    function() {

        if (!isActive || isThinking) return;

        if (!SpeechRecognition) {

            showResponse(
                "Speech recognition unavailable."
            );

            return;
        }

        if (
            activeRecognition &&
            ["command", "followup"].includes(
                recognitionMode
            )
        ) return;

        const wasListening =
            activeRecognition !== null;

        endConversation();

        stopStartupAudio();
        stopSpeech();
        stopTyping();
        stopRecognition();

        setState("online");

        if (wasListening) {

            const currentSession = sessionId;

            restartTimer = setTimeout(function() {

                restartTimer = null;

                if (
                    currentSession === sessionId &&
                    isActive &&
                    !document.hidden
                ) {

                    startRecognition("command");
                }

            }, 1000);

        } else {

            startRecognition("command");
        }
    }
);

// ========================================
// SMART AI RESPONSE
// ========================================

function buildSmartPrompt(command) {

    return (
        "Respond as JARVIS, a professional personal AI assistant. " +
        "Address the user as Sir. " +
        "Be natural, intelligent, concise and helpful. " +
        "Normally answer in 1 to 3 sentences. " +
        "Give longer explanations only when requested " +
        "or necessary for accuracy. " +
        "Use plain text suitable for speech synthesis. " +
        "Do not invent information. " +
        "Answer in the language used by the user. " +
        "\n\nUser request: " + command
    );
}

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
                    message: buildSmartPrompt(command),
                    history: conversationHistory
                })
            }
        );

        if (
            !isActive ||
            currentSession !== sessionId
        ) return "";

        if (response.status === 401) {

            jarvisToken = "";

            return "Access denied, Sir. Incorrect token.";
        }

        const data = await response.json();

        if (
            !isActive ||
            currentSession !== sessionId
        ) return "";

        if (!response.ok) {

            if (
                String(data.error || "")
                    .toLowerCase()
                    .includes("location")
            ) {

                return "Sir, the AI service is temporarily unavailable for this network location. Please try again or change networks.";
            }

            return "AI error: " +
                (data.error || response.status) +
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

    pauseConversationTimer();

    stopRecognition();

    let answer;
    let continueConversation = wakeEnabled;

    const currentSession = sessionId;

    const normalized = normalizeSpeech(command);

    setState("online");

    if (
        normalized === "end conversation" ||
        normalized === "thats all" ||
        normalized === "that is all" ||
        normalized === "thats all jarvis" ||
        normalized === "stop conversation"
    ) {

        endConversation();

        continueConversation = false;

        answer =
            "Very well, Sir. I will be here if you need me.";

    } else if (
        normalized === "disable wake word" ||
        normalized === "stop listening"
    ) {

        wakeEnabled = false;

        endConversation();

        hideSpeechDebug();

        updateWakeHUD();

        continueConversation = false;

        answer =
            "Wake word disabled, Sir.";

    } else if (
        normalized === "shutdown" ||
        normalized === "shut down" ||
        normalized === "go to sleep" ||
        normalized === "standby"
    ) {

        deactivateJarvis();

        return;

    } else if (
        normalized === "clear memory" ||
        normalized === "forget everything" ||
        normalized === "hapus memori"
    ) {

        const cleared = clearMemory();

        answer = cleared
            ? "Conversation memory cleared, Sir."
            : "Session memory cleared, but local storage could not be cleared.";

    } else if (
        normalized === "memory status" ||
        normalized === "check memory"
    ) {

        answer =
            "Memory system operational, Sir. " +
            conversationHistory.length +
            " messages currently stored.";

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

    speak(
        answer,
        continueConversation && wakeEnabled
    );
}

// ========================================
// MICROPHONE PRIVACY
// ========================================

document.addEventListener(
    "visibilitychange",
    function() {

        if (document.hidden) {

            wakeEnabled = false;

            activationBuffer = "";
            lastActivationTime = 0;

            endConversation();

            stopRecognition();

            hideSpeechDebug();

            if (
                !isStarting &&
                !isThinking &&
                !isSpeaking
            ) {

                setState(
                    isActive ? "online" : "standby"
                );

                showResponse(
                    "Wake word paused. Enable it again to continue."
                );
            }

            updateWakeHUD();
        }
    }
);

// ========================================
// SYSTEM INITIALIZATION
// ========================================

updateProgress(0);

updateMemoryHUD();

endConversation();

updateWakeHUD();

hideSpeechDebug();

setState("standby");

showResponse(
    "Enable wake word to activate JARVIS by voice."
);

console.log("JARVIS V1.8.0 ONLINE");
console.log("DADDY'S HOME PROTOCOL READY");
console.log("CONTINUOUS CONVERSATION READY");
console.log("15 SECOND TIMEOUT READY");
console.log("SMART RESPONSE READY");
console.log("CONVERSATION MEMORY READY");

// ========================================
// END JARVIS V1.8.0
// ========================================
