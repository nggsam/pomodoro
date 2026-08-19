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
            const AudioContextClass = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
            if (AudioContextClass) {
                audioCtx = new AudioContextClass();
                gainNode = audioCtx.createGain();
                gainNode.gain.value = volume;
                gainNode.connect(audioCtx.destination);
            }
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            try {
                const res = audioCtx.resume();
                if (res && typeof res.catch === 'function') {
                    res.catch(() => {});
                }
            } catch {
                /* ignore context resume errors */
            }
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

    function playChime() {
        ensureContext();
        if (!audioCtx || !gainNode) return;

        try {
            const now = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const chimeGain = audioCtx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(587.33, now); // D5 chime tone

            chimeGain.gain.setValueAtTime(0.001, now);
            if (typeof chimeGain.gain.exponentialRampToValueAtTime === 'function') {
                chimeGain.gain.exponentialRampToValueAtTime(1.0, now + 0.02);
                chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
            } else {
                chimeGain.gain.value = 1.0;
            }

            osc.connect(chimeGain);
            chimeGain.connect(gainNode);

            osc.onended = () => {
                try {
                    osc.disconnect();
                    chimeGain.disconnect();
                } catch {
                    /* ignore cleanup errors */
                }
            };

            osc.start(now);
            osc.stop(now + 0.6);
        } catch {
            /* ignore playback errors under restricted browser conditions */
        }
    }

    function getState() {
        return { currentSound, volume, playing };
    }

    return { play, stop, setVolume, getState, playChime, chime: playChime };
}
