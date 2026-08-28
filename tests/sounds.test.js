import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createSoundManager } from '../src/sounds.js';

class MockAudioContext {
    constructor() {
        this.state = 'suspended';
        this.sampleRate = 44100;
        this.destination = {};
        this.onstatechange = null;
        this.resumeShouldReject = false;
        this.resumeCallCount = 0;
    }

    createGain() {
        return {
            gain: { value: 0.3 },
            connect: vi.fn(),
        };
    }

    createBuffer(channels, length, sampleRate) {
        return {
            getChannelData: () => new Float32Array(length),
        };
    }

    createBufferSource() {
        return {
            buffer: null,
            loop: false,
            connect: vi.fn(),
            start: vi.fn(),
            stop: vi.fn(),
        };
    }

    createBiquadFilter() {
        return {
            type: 'lowpass',
            frequency: { value: 4000 },
            Q: { value: 1 },
            connect: vi.fn(),
        };
    }

    resume() {
        this.resumeCallCount++;
        if (this.resumeShouldReject) {
            return Promise.reject(new DOMException('The play() request was interrupted by autoplay policy', 'NotAllowedError'));
        }
        this.state = 'running';
        if (typeof this.onstatechange === 'function') {
            this.onstatechange();
        }
        return Promise.resolve();
    }
}

describe('Sound Manager — Async Context Resume & Gesture Fallback', () => {
    let mockCtx = null;

    beforeEach(() => {
        mockCtx = new MockAudioContext();
        window.AudioContext = vi.fn().mockImplementation(() => mockCtx);
        delete window.webkitAudioContext;
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should initialize with default idle state', () => {
        const manager = createSoundManager();
        expect(manager.getState()).toEqual({
            currentSound: 'none',
            volume: 0.3,
            playing: false,
        });
    });

    it('should start playing sound when AudioContext resumes successfully', async () => {
        const manager = createSoundManager();
        manager.play('whitenoise');

        await new Promise((r) => setTimeout(r, 0));

        expect(manager.getState()).toEqual({
            currentSound: 'whitenoise',
            volume: 0.3,
            playing: true,
        });
        expect(mockCtx.state).toBe('running');
    });

    it('should catch promise rejection when resume is blocked and set playing to false', async () => {
        mockCtx.resumeShouldReject = true;
        const manager = createSoundManager();

        expect(() => manager.play('rain')).not.toThrow();

        await new Promise((r) => setTimeout(r, 0));

        const state = manager.getState();
        expect(state.currentSound).toBe('rain');
        expect(state.playing).toBe(false);
    });

    it('should attach a single global pointerdown event listener when resume rejects', async () => {
        mockCtx.resumeShouldReject = true;
        const addSpy = vi.spyOn(window, 'addEventListener');
        const manager = createSoundManager();

        manager.play('rain');
        await new Promise((r) => setTimeout(r, 0));

        const pointerdownCalls = addSpy.mock.calls.filter((call) => call[0] === 'pointerdown');
        expect(pointerdownCalls.length).toBe(1);

        // Calling play again should not attach a duplicate listener
        manager.play('cafe');
        await new Promise((r) => setTimeout(r, 0));

        const pointerdownCallsAfter = addSpy.mock.calls.filter((call) => call[0] === 'pointerdown');
        expect(pointerdownCallsAfter.length).toBe(1);
    });

    it('should recover audio context and start sound on pointer interaction after autoplay block', async () => {
        mockCtx.resumeShouldReject = true;
        const removeSpy = vi.spyOn(window, 'removeEventListener');
        const manager = createSoundManager();

        manager.play('whitenoise');
        await new Promise((r) => setTimeout(r, 0));

        expect(manager.getState().playing).toBe(false);

        // User interacts with page, browser now allows resume
        mockCtx.resumeShouldReject = false;
        window.dispatchEvent(new Event('pointerdown'));
        await new Promise((r) => setTimeout(r, 0));

        expect(manager.getState().playing).toBe(true);
        expect(mockCtx.state).toBe('running');

        const pointerdownRemovals = removeSpy.mock.calls.filter((call) => call[0] === 'pointerdown');
        expect(pointerdownRemovals.length).toBe(1);
    });

    it('should detach gesture listener once AudioContext transitions to running', async () => {
        mockCtx.resumeShouldReject = true;
        const removeSpy = vi.spyOn(window, 'removeEventListener');
        const manager = createSoundManager();

        manager.play('cafe');
        await new Promise((r) => setTimeout(r, 0));

        mockCtx.resumeShouldReject = false;
        window.dispatchEvent(new Event('pointerdown'));
        await new Promise((r) => setTimeout(r, 0));

        const pointerdownRemovals = removeSpy.mock.calls.filter((call) => call[0] === 'pointerdown');
        expect(pointerdownRemovals.length).toBe(1);

        // Subsequent clicks should not trigger further resume calls
        const prevCallCount = mockCtx.resumeCallCount;
        window.dispatchEvent(new Event('pointerdown'));
        await new Promise((r) => setTimeout(r, 0));

        expect(mockCtx.resumeCallCount).toBe(prevCallCount);
    });

    it('should stop sound and detach listener when stop() is called', async () => {
        mockCtx.resumeShouldReject = true;
        const removeSpy = vi.spyOn(window, 'removeEventListener');
        const manager = createSoundManager();

        manager.play('rain');
        await new Promise((r) => setTimeout(r, 0));

        manager.stop();

        expect(manager.getState()).toEqual({
            currentSound: 'none',
            volume: 0.3,
            playing: false,
        });

        const pointerdownRemovals = removeSpy.mock.calls.filter((call) => call[0] === 'pointerdown');
        expect(pointerdownRemovals.length).toBe(1);
    });

    it('should update volume correctly', () => {
        const manager = createSoundManager();
        manager.play('whitenoise');
        manager.setVolume(0.75);

        expect(manager.getState().volume).toBe(0.75);
    });

    it('should support white noise, rain, cafe, and none sound types', async () => {
        const manager = createSoundManager();

        manager.play('whitenoise');
        expect(manager.getState().currentSound).toBe('whitenoise');

        manager.play('rain');
        expect(manager.getState().currentSound).toBe('rain');

        manager.play('cafe');
        expect(manager.getState().currentSound).toBe('cafe');

        manager.play('unknown');
        expect(manager.getState().currentSound).toBe('none');
    });
});
