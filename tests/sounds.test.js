import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createSoundManager } from '../src/sounds.js';

class MockGainNode {
    constructor() {
        this.gain = {
            value: 1,
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
        };
        this.connect = vi.fn();
        this.disconnect = vi.fn();
    }
}

class MockOscillatorNode {
    constructor() {
        this.type = 'sine';
        this.frequency = {
            value: 440,
            setValueAtTime: vi.fn((val) => { this.frequency.value = val; }),
        };
        this.connect = vi.fn();
        this.disconnect = vi.fn();
        this.start = vi.fn();
        this.stop = vi.fn();
        this.onended = null;
    }
}

class MockAudioContext {
    constructor() {
        this.state = 'suspended';
        this.currentTime = 10;
        this.sampleRate = 44100;
        this.destination = { id: 'destination' };
    }
    createGain() { return new MockGainNode(); }
    createOscillator() { return new MockOscillatorNode(); }
    createBuffer(channels, length, sampleRate) {
        return { getChannelData: () => new Float32Array(length) };
    }
    createBufferSource() {
        return { buffer: null, loop: false, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
    }
    createBiquadFilter() {
        return { type: '', frequency: { value: 0 }, Q: { value: 0 }, connect: vi.fn() };
    }
    resume() {
        this.state = 'running';
        return Promise.resolve();
    }
}

describe('Sound Manager & Procedural Chime Tests', () => {
    let originalAudioContext;

    beforeEach(() => {
        originalAudioContext = window.AudioContext;
        window.AudioContext = MockAudioContext;
    });

    afterEach(() => {
        window.AudioContext = originalAudioContext;
    });

    it('exposes playChime and chime methods', () => {
        const soundManager = createSoundManager();
        expect(typeof soundManager.playChime).toBe('function');
        expect(typeof soundManager.chime).toBe('function');
    });

    it('synthesizes a single procedural audio chime tone using Web Audio API', () => {
        const soundManager = createSoundManager();
        
        let createdOscillator = null;
        let createdGains = [];

        const mockAudioCtxInstance = new MockAudioContext();
        vi.spyOn(mockAudioCtxInstance, 'createOscillator').mockImplementation(() => {
            createdOscillator = new MockOscillatorNode();
            return createdOscillator;
        });
        vi.spyOn(mockAudioCtxInstance, 'createGain').mockImplementation(() => {
            const g = new MockGainNode();
            createdGains.push(g);
            return g;
        });

        window.AudioContext = vi.fn(() => mockAudioCtxInstance);

        soundManager.playChime();

        expect(createdOscillator).not.toBeNull();
        expect(createdOscillator.type).toBe('sine');
        expect(createdOscillator.frequency.setValueAtTime).toHaveBeenCalledWith(587.33, 10);
        expect(createdOscillator.start).toHaveBeenCalledWith(10);
        expect(createdOscillator.stop).toHaveBeenCalledWith(10.6);

        // Disconnect upon ended
        expect(typeof createdOscillator.onended).toBe('function');
        createdOscillator.onended();
        expect(createdOscillator.disconnect).toHaveBeenCalled();
    });

    it('routes procedural audio chime through central master volume control', () => {
        const soundManager = createSoundManager();
        
        // Set central volume to 0.75 (75%)
        soundManager.setVolume(0.75);

        let masterGainNode = null;
        const mockAudioCtxInstance = new MockAudioContext();
        vi.spyOn(mockAudioCtxInstance, 'createGain').mockImplementation(() => {
            const g = new MockGainNode();
            if (!masterGainNode) masterGainNode = g;
            return g;
        });

        window.AudioContext = vi.fn(() => mockAudioCtxInstance);

        soundManager.playChime();

        // Master gain node reflects volume setting 0.75
        expect(masterGainNode.gain.value).toBe(0.75);
    });

    it('does not throw errors when browser AudioContext is unavailable or restricted', () => {
        delete window.AudioContext;
        delete window.webkitAudioContext;

        const soundManager = createSoundManager();
        expect(() => soundManager.playChime()).not.toThrow();
    });

    it('handles audio context resume rejection under strict autoplay policies gracefully', () => {
        class AutoplayRestrictedAudioContext extends MockAudioContext {
            resume() {
                return Promise.reject(new Error('Autoplay prevented'));
            }
        }
        window.AudioContext = AutoplayRestrictedAudioContext;

        const soundManager = createSoundManager();
        expect(() => soundManager.playChime()).not.toThrow();
    });
});
