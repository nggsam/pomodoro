import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('App Dom Restoration', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.resetModules();

        // Load index.html into jsdom document
        const htmlPath = path.resolve(__dirname, '../index.html');
        const html = fs.readFileSync(htmlPath, 'utf8');
        document.documentElement.innerHTML = html;

        // Mock window.AudioContext so creating sound manager doesn't crash if needed
        globalThis.window.AudioContext = vi.fn().mockImplementation(() => ({
            createGain: vi.fn().mockReturnValue({ gain: { value: 0 } }),
            createBuffer: vi.fn().mockReturnValue({ getChannelData: vi.fn().mockReturnValue([]) }),
            createBufferSource: vi.fn().mockReturnValue({ connect: vi.fn(), start: vi.fn() }),
            destination: {},
            state: 'suspended'
        }));
    });

    it('initializes default UI when no saved session exists', async () => {
        // Import app.js dynamically so it executes on clean DOM
        await import('../src/app.js');

        const display = document.getElementById('timer-display');
        const label = document.getElementById('timer-state-label');
        expect(display.textContent).toBe('25:00');
        expect(label.textContent).toBe('Ready to focus');
        expect(label.dataset.state).toBe('idle');
    });

    it('initializes UI correctly with a restored active work session', async () => {
        // Set up active work session in localStorage
        const testState = {
            timer: {
                state: 'work',
                remaining: 300, // 5 minutes left
                total: 1500,
                running: true,
                completedPomodoros: 1
            },
            activeTaskId: 'task-abc'
        };
        localStorage.setItem('pomodoro_session', JSON.stringify({
            state: testState,
            timestamp: Date.now()
        }));

        // Import app.js dynamically so it executes on populated DOM
        await import('../src/app.js');

        const display = document.getElementById('timer-display');
        const label = document.getElementById('timer-state-label');
        
        expect(display.textContent).toBe('05:00');
        expect(label.textContent).toBe('Focus time');
        expect(label.dataset.state).toBe('work');
    });
});
