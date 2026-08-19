/**
 * Ambient Sound Generator
 * Uses Web Audio API to generate white noise, rain, and café ambience procedurally.
 */

export function createSoundManager() {
    let audioCtx = null;
    let gainNode = null;
    let sourceNode = null;
    let currentSound = 'none';
    let volume = 0.3;
    let playing = false;

    function ensureContext() {
        if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return;
            audioCtx = new AudioContextClass();
            gainNode = audioCtx.createGain();
            gainNode.gain.value = volume;
            gainNode.connect(audioCtx.destination);
        }
        if (audioCtx && audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
            audioCtx.resume();
        }
    }

    function generateWhiteNoise() {
        const bufferSize = audioCtx.sampleRate * 2; // 2 seconds
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        // Low-pass filter for softer noise
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 4000;
        source.connect(filter);
        filter.connect(gainNode);
        return source;
    }

    function generateRain() {
        const bufferSize = audioCtx.sampleRate * 3;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        // Brown noise (cumulative random) for rain-like sound
        let last = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (last + 0.02 * white) / 1.02;
            last = data[i];
            data[i] *= 3.5;
        }
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 800;
        filter.Q.value = 0.5;
        source.connect(filter);
        filter.connect(gainNode);
        return source;
    }

    function generateCafe() {
        const bufferSize = audioCtx.sampleRate * 4;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        // Mix of pink-ish noise with subtle amplitude modulation
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.0168980;
            const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
            b6 = white * 0.115926;
            // Amplitude modulation for "murmur" effect
            const mod = 0.7 + 0.3 * Math.sin(2 * Math.PI * i / (audioCtx.sampleRate * 2.7));
            data[i] = pink * 0.06 * mod;
        }
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gainNode);
        return source;
    }

    function play(type) {
        ensureContext();
        stopSource();
        currentSound = type || 'whitenoise';

        switch (currentSound) {
            case 'whitenoise':
                sourceNode = generateWhiteNoise();
                break;
            case 'rain':
                sourceNode = generateRain();
                break;
            case 'cafe':
                sourceNode = generateCafe();
                break;
            default:
                currentSound = 'none';
                return;
        }
        sourceNode.start();
        playing = true;
    }

    function stopSource() {
        if (sourceNode) {
            try { sourceNode.stop(); } catch { /* already stopped */ }
            sourceNode = null;
        }
        playing = false;
    }

    function stop() {
        stopSource();
        currentSound = 'none';
    }

    function setVolume(v) {
        volume = Math.max(0, Math.min(1, v));
        if (gainNode) gainNode.gain.value = volume;
    }

    function getState() {
        return { currentSound, volume, playing };
    }

    function playChime() {
        try {
            ensureContext();
            if (!audioCtx) return;

            const now = audioCtx.currentTime || 0;
            const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 arpeggio

            notes.forEach((freq, index) => {
                const osc = audioCtx.createOscillator();
                const noteGain = audioCtx.createGain();

                osc.type = 'sine';
                if (osc.frequency && typeof osc.frequency.setValueAtTime === 'function') {
                    osc.frequency.setValueAtTime(freq, now + index * 0.15);
                } else if (osc.frequency) {
                    osc.frequency.value = freq;
                }

                const startTime = now + index * 0.15;
                const stopTime = startTime + 0.4;

                const initialGain = gainNode ? 1 : volume;
                if (noteGain.gain && typeof noteGain.gain.setValueAtTime === 'function' && typeof noteGain.gain.exponentialRampToValueAtTime === 'function') {
                    noteGain.gain.setValueAtTime(initialGain, startTime);
                    noteGain.gain.exponentialRampToValueAtTime(0.001, stopTime);
                } else if (noteGain.gain) {
                    noteGain.gain.value = initialGain;
                }

                if (gainNode) {
                    noteGain.connect(gainNode);
                } else {
                    noteGain.connect(audioCtx.destination);
                }
                osc.connect(noteGain);

                if (typeof osc.start === 'function') {
                    osc.start(startTime);
                }
                if (typeof osc.stop === 'function') {
                    osc.stop(stopTime);
                }
            });
        } catch {
            // Context/Audio unsupported or blocked
        }
    }

    return { play, stop, setVolume, getState, playChime };
}
