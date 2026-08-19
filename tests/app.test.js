import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('App Notification & Chime Fallback', () => {
    let mockOscillator;
    let mockAudioCtx;
    let createdNotifications = [];

    beforeEach(() => {
        vi.useFakeTimers();
        createdNotifications = [];

        // Load DOM from index.html
        const htmlPath = path.resolve(__dirname, '../index.html');
        const html = fs.readFileSync(htmlPath, 'utf8');
        const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
        if (bodyMatch) {
            document.body.innerHTML = bodyMatch[1];
        }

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
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        vi.useRealTimers();
        vi.resetModules();
    });

    it('displays Notification when permission is granted and notification succeeds', async () => {
        class MockNotification {
            static permission = 'granted';
            constructor(title, options) {
                createdNotifications.push({ title, options });
            }
        }
        vi.stubGlobal('Notification', MockNotification);

        await import('../src/app.js');

        const btnStart = document.querySelector('#btn-start');
        btnStart.click(); // Start timer (25 min work)

        // Advance 25 minutes
        vi.advanceTimersByTime(25 * 60 * 1000);

        expect(createdNotifications).toHaveLength(1);
        expect(createdNotifications[0].title).toBe('Pomodoro Complete! 🍅');
        // Oscillator should not be created for chime when notification succeeded
        expect(mockAudioCtx.createOscillator).not.toHaveBeenCalled();
    });

    it('plays chime fallback when Notification permission is denied', async () => {
        class MockNotification {
            static permission = 'denied';
            constructor(title, options) {
                createdNotifications.push({ title, options });
            }
        }
        vi.stubGlobal('Notification', MockNotification);

        await import('../src/app.js');

        const btnStart = document.querySelector('#btn-start');
        btnStart.click();

        vi.advanceTimersByTime(25 * 60 * 1000);

        expect(createdNotifications).toHaveLength(0);
        // Audio chime played (3 oscillators created for 3 notes)
        expect(mockAudioCtx.createOscillator).toHaveBeenCalledTimes(3);
    });

    it('plays chime fallback when Notification permission is default', async () => {
        class MockNotification {
            static permission = 'default';
            static requestPermission = vi.fn();
            constructor(title, options) {
                createdNotifications.push({ title, options });
            }
        }
        vi.stubGlobal('Notification', MockNotification);

        await import('../src/app.js');

        const btnStart = document.querySelector('#btn-start');
        btnStart.click();

        vi.advanceTimersByTime(25 * 60 * 1000);

        expect(createdNotifications).toHaveLength(0);
        expect(mockAudioCtx.createOscillator).toHaveBeenCalledTimes(3);
    });

    it('plays chime fallback when Notification is not supported', async () => {
        // Delete Notification from global scope
        delete globalThis.Notification;

        await import('../src/app.js');

        const btnStart = document.querySelector('#btn-start');
        btnStart.click();

        vi.advanceTimersByTime(25 * 60 * 1000);

        expect(mockAudioCtx.createOscillator).toHaveBeenCalledTimes(3);
    });

    it('plays chime fallback when Notification constructor throws an error', async () => {
        class MockNotification {
            static permission = 'granted';
            constructor() {
                throw new Error('Notification creation blocked by browser policy');
            }
        }
        vi.stubGlobal('Notification', MockNotification);

        await import('../src/app.js');

        const btnStart = document.querySelector('#btn-start');
        btnStart.click();

        vi.advanceTimersByTime(25 * 60 * 1000);

        expect(mockAudioCtx.createOscillator).toHaveBeenCalledTimes(3);
    });
});
