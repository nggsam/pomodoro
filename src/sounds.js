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
    let gestureListenerAttached = false;

    function ensureContext() {
        if (!audioCtx) {
            const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtxClass) return null;
            audioCtx = new AudioCtxClass();
            gainNode = audioCtx.createGain();
            gainNode.gain.value = volume;
            gainNode.connect(audioCtx.destination);

            audioCtx.onstatechange = () => {
                if (audioCtx.state === 'running') {
                    detachGestureListener();
                    if (currentSound !== 'none') {
                        playing = true;
                    }
                } else if (audioCtx.state === 'suspended') {
                    playing = false;
                }
            };
        }
        return audioCtx;
    }

    function attachGestureListener() {
        if (gestureListenerAttached) return;
        if (typeof window !== 'undefined' && window.addEventListener) {
            window.addEventListener('pointerdown', handlePointerDown);
            gestureListenerAttached = true;
        }
    }

    function detachGestureListener() {
        if (!gestureListenerAttached) return;
        if (typeof window !== 'undefined' && window.removeEventListener) {
            window.removeEventListener('pointerdown', handlePointerDown);
            gestureListenerAttached = false;
        }
    }

    function handlePointerDown() {
        attemptResume();
    }

    function attemptResume() {
        if (!audioCtx) return;

        if (audioCtx.state === 'running') {
            detachGestureListener();
            if (currentSound !== 'none') {
                playing = true;
            }
            return;
        }

        try {
            const promise = audioCtx.resume();
            if (promise && typeof promise.then === 'function') {
                promise
                    .then(() => {
                        if (audioCtx.state === 'running') {
                            detachGestureListener();
                            if (currentSound !== 'none') {
                                playing = true;
                            }
                        } else {
                            playing = false;
                            attachGestureListener();
                        }
                    })
                    .catch(() => {
                        playing = false;
                        attachGestureListener();
                    });
            } else {
                if (audioCtx.state === 'running') {
                    detachGestureListener();
                    if (currentSound !== 'none') {
                        playing = true;
                    }
                } else {
                    playing = false;
                    attachGestureListener();
                }
            }
        } catch {
            playing = false;
            attachGestureListener();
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
                detachGestureListener();
                playing = false;
                return;
        }
        if (sourceNode) {
            sourceNode.start();
        }

        if (audioCtx) {
            if (audioCtx.state === 'running') {
                playing = true;
                detachGestureListener();
            } else {
                playing = false;
                attemptResume();
            }
        } else {
            playing = false;
        }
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
        detachGestureListener();
    }

    function setVolume(v) {
        volume = Math.max(0, Math.min(1, v));
        if (gainNode) gainNode.gain.value = volume;
    }

    function getState() {
        return { currentSound, volume, playing };
    }

    return { play, stop, setVolume, getState };
}
