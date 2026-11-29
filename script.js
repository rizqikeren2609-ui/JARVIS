// JARVIS SYSTEM

let isActive = false;

// Mengambil elemen HTML
const statusText = document.getElementById("status");
const responseText = document.getElementById("response");
const greetingText = document.getElementById("greeting");
const activateBtn = document.getElementById("activateBtn");

// Menghubungkan tombol dengan fungsi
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

// Fungsi suara
/**
 * @param {string} text
 */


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

    const jarvisVoice =
        voices.find(v =>
            v.lang === "en-GB" &&
            /male|daniel|george/i.test(v.name) &&
            !/female/i.test(v.name)
        ) ||
        voices.find(v => v.lang === "en-GB");

    if (jarvisVoice) {
        speech.voice = jarvisVoice;
    }

    speech.lang = "en-GB";
    speech.rate = 0.85;
    speech.pitch = 0.75;
    speech.volume = 1;

    speech.onerror = function(event) {
        if (event.error === "interrupted" ||
            event.error === "canceled") return;

        responseText.textContent =
            "Audio error: " + event.error;
    };

    synth.speak(speech);
}



// Fungsi aktivasi
function activateJarvis() {

    if (!isActive) {

        isActive = true;

        statusText.textContent = "SYSTEM ONLINE";
        greetingText.textContent = "Welcome back, Sir.";

        responseText.textContent =
            "All systems are operational. How may I assist you?";

        activateBtn.textContent = "DEACTIVATE JARVIS";

        speak("Good day, Sir. All systems are operational.");

    } else {

        isActive = false;

        statusText.textContent = "SYSTEM STANDBY";
        greetingText.textContent = "Goodbye, Sir.";

        responseText.textContent =
            "JARVIS is entering standby mode.";

        activateBtn.textContent = "ACTIVATE JARVIS";

        speak("Until next time, Sir.");
    }
}
