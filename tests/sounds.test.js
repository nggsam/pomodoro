import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createSoundManager } from '../src/sounds.js';

describe('Sound Manager & Chime', () => {
    let mockGainNode;
    let mockOscillator;
    let mockAudioCtx;

    beforeEach(() => {
        mockGainNode = {
            gain: { value: 0.3, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
            connect: vi.fn(),
        };

        mockOscillator = {
            type: 'sine',
            frequency: { value: 440, setValueAtTime: vi.fn() },
            connect: vi.fn(),
            start: vi.fn(),
            stop: vi.fn(),
        };

        mockAudioCtx = {
            state: 'running',
            currentTime: 0,
            destination: {},
            createGain: vi.fn(() => ({
                gain: { value: 1, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
                connect: vi.fn(),
            })),
            createOscillator: vi.fn(() => ({ ...mockOscillator })),
            resume: vi.fn(),
        };

        vi.stubGlobal('AudioContext', vi.fn(() => mockAudioCtx));
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('creates sound manager with playChime method', () => {
        const soundManager = createSoundManager();
        expect(typeof soundManager.playChime).toBe('function');
    });

    it('plays chime by initializing AudioContext and creating oscillators', () => {
        const soundManager = createSoundManager();
        soundManager.playChime();

        expect(mockAudioCtx.createOscillator).toHaveBeenCalledTimes(3);
        expect(mockAudioCtx.createGain).toHaveBeenCalled();
    });

    it('handles missing AudioContext gracefully without throwing', () => {
        vi.stubGlobal('AudioContext', undefined);
        vi.stubGlobal('webkitAudioContext', undefined);

        const soundManager = createSoundManager();
        expect(() => soundManager.playChime()).not.toThrow();
    });

    it('resumes suspended AudioContext when playing chime', () => {
        mockAudioCtx.state = 'suspended';
        const soundManager = createSoundManager();
        soundManager.playChime();

        expect(mockAudioCtx.resume).toHaveBeenCalled();
    });
});
