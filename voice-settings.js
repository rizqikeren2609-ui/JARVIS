/* JARVIS V1.9.2 - VOICE SETTINGS */

"use strict";

(() => {
    const KEY = "jarvis_voice_settings_v1";
    const synth = window.speechSynthesis;

    const defaults = {
        voice: "",
        pitch: 0.65,
        rate: 0.85,
        volume: 1
    };

    let settings = { ...defaults };

    try {
        const saved = JSON.parse(
            localStorage.getItem(KEY) || "{}"
        );

        settings = { ...defaults, ...saved };
    } catch {}

    function clamp(value, min, max, fallback) {
        const n = Number(value);
        return Number.isFinite(n)
            ? Math.max(min, Math.min(max, n))
            : fallback;
    }

    function applyVoice(utterance, config = settings) {
        utterance.lang = "en-GB";

        utterance.pitch = clamp(
            config.pitch, 0.5, 1.5, 0.65
        );

        utterance.rate = clamp(
            config.rate, 0.5, 1.5, 0.85
        );

        utterance.volume = clamp(
            config.volume, 0, 1, 1
        );

        const voices = synth?.getVoices() || [];

        const selected = voices.find(
            voice => voice.voiceURI === config.voice
        );

        if (selected) {
            utterance.voice = selected;
            utterance.lang = selected.lang;
        }

        return utterance;
    }

    window.JarvisVoice = {
        apply: applyVoice,
        getSettings: () => ({ ...settings })
    };

    function initialize() {
        if (document.getElementById("voiceSettingsBtn")) {
            return;
        }

        const controls = document.querySelector(".controls");

        if (!controls) return;

        const button = document.createElement("button");

        button.id = "voiceSettingsBtn";
        button.type = "button";
        button.textContent = "VOICE SETTINGS";

        controls.appendChild(button);

        const modal = document.createElement("dialog");

        modal.id = "voiceSettingsModal";

        modal.innerHTML = `
            <div class="voice-modal-content">

                <div class="voice-modal-header">
                    <h2>VOICE SETTINGS</h2>
                    <button id="closeVoiceSettings"
                        type="button">×</button>
                </div>

                <label for="voiceSelect">
                    VOICE ENGINE
                </label>

                <select id="voiceSelect"></select>

                <label for="voicePitch">
                    VOICE PITCH
                    <strong id="pitchValue"></strong>
                </label>

                <input id="voicePitch"
                    type="range"
                    min="0.5"
                    max="1.5"
                    step="0.05">

                <label for="voiceRate">
                    SPEECH RATE
                    <strong id="rateValue"></strong>
                </label>

                <input id="voiceRate"
                    type="range"
                    min="0.5"
                    max="1.5"
                    step="0.05">

                <label for="voiceVolume">
                    VOICE VOLUME
                    <strong id="volumeValue"></strong>
                </label>

                <input id="voiceVolume"
                    type="range"
                    min="0"
                    max="1"
                    step="0.05">

                <button id="testVoiceBtn" type="button">
                    TEST VOICE
                </button>

                <button id="saveVoiceBtn" type="button">
                    SAVE CONFIGURATION
                </button>

                <button id="resetVoiceBtn" type="button">
                    RESET DEFAULT
                </button>

                <p id="voiceFeedback"
                    aria-live="polite"></p>

                <p class="voice-footer">
                    JARVIS NATURAL VOICE SYSTEM
                    <br>VERSION 1.9.2
                </p>

            </div>
        `;

        document.body.appendChild(modal);

        const $v = id => document.getElementById(id);

        const select = $v("voiceSelect");
        const pitch = $v("voicePitch");
        const rate = $v("voiceRate");
        const volume = $v("voiceVolume");
        const feedback = $v("voiceFeedback");

        let preview = null;

        function populateVoices() {
            const previous = select.value || settings.voice;

            select.replaceChildren();

            const defaultOption = new Option(
                "British English - System Default",
                ""
            );

            select.add(defaultOption);

            const voices = synth?.getVoices() || [];

            voices
                .filter(voice =>
                    /^en[-_]/i.test(voice.lang)
                )
                .sort((a, b) =>
                    a.name.localeCompare(b.name)
                )
                .forEach(voice => {
                    select.add(new Option(
                        voice.name + " (" + voice.lang + ")",
                        voice.voiceURI
                    ));
                });

            select.value = previous;

            if (select.selectedIndex < 0) {
                select.value = "";
            }
        }

        function updateValues() {
            $v("pitchValue").textContent =
                Number(pitch.value).toFixed(2);

            $v("rateValue").textContent =
                Number(rate.value).toFixed(2);

            $v("volumeValue").textContent =
                Math.round(Number(volume.value) * 100) + "%";
        }

        function loadControls(config) {
            select.value = config.voice;

            if (select.selectedIndex < 0) {
                select.value = "";
            }

            pitch.value = config.pitch;
            rate.value = config.rate;
            volume.value = config.volume;

            updateValues();
        }

        function readControls() {
            return {
                voice: select.value,
                pitch: Number(pitch.value),
                rate: Number(rate.value),
                volume: Number(volume.value)
            };
        }

        function stopPreview() {
            preview = null;
            synth?.cancel();
        }

        [pitch, rate, volume].forEach(input => {
            input.addEventListener("input", updateValues);
        });

        button.addEventListener("click", () => {
            if (
                isThinking ||
                isStarting ||
                isSpeaking
            ) {
                alert(
                    "Please wait until JARVIS finishes, Sir."
                );
                return;
            }

            endConversation();
            stopRecognition();

            populateVoices();
            loadControls(settings);

            feedback.textContent = "";

            modal.showModal();
        });

        $v("closeVoiceSettings")
            .addEventListener("click", () => {
                modal.close();
            });

        modal.addEventListener("close", () => {
            stopPreview();

            setState(
                isActive ? "online" : "standby"
            );

            scheduleRecognition(800);
        });

        $v("testVoiceBtn")
            .addEventListener("click", () => {
                if (!synth) {
                    feedback.textContent =
                        "Voice engine unavailable.";
                    return;
                }

                stopPreview();

                const utterance =
                    new SpeechSynthesisUtterance(
                        "Good evening, Sir. " +
                        "All systems are fully operational. " +
                        "How may I assist you today?"
                    );

                preview = utterance;

                applyVoice(
                    utterance,
                    readControls()
                );

                feedback.textContent =
                    "Testing voice configuration...";

                utterance.onend = () => {
                    if (preview !== utterance) return;

                    preview = null;

                    feedback.textContent =
                        "Voice test complete, Sir.";
                };

                utterance.onerror = () => {
                    if (preview !== utterance) return;

                    preview = null;

                    feedback.textContent =
                        "Voice test failed.";
                };

                synth.speak(utterance);
            });

        $v("saveVoiceBtn")
            .addEventListener("click", () => {
                const updated = readControls();

                try {
                    localStorage.setItem(
                        KEY,
                        JSON.stringify(updated)
                    );

                    settings = updated;

                    feedback.textContent =
                        "Voice configuration saved, Sir.";
                } catch {
                    feedback.textContent =
                        "Unable to save configuration.";
                }
            });

        $v("resetVoiceBtn")
            .addEventListener("click", () => {
                stopPreview();

                loadControls(defaults);

                feedback.textContent =
                    "Defaults restored. Press SAVE to apply.";
            });

        synth?.addEventListener(
            "voiceschanged",
            populateVoices
        );

        populateVoices();
        loadControls(settings);
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize
        );
    } else {
        initialize();
    }

})();
