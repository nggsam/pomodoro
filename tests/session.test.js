import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createSessionManager } from '../src/session.js';
import { createTimer, STATES } from '../src/timer.js';
import { createTaskManager } from '../src/tasks.js';

describe('Session Manager', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('saves and retrieves session state correctly within 30 minutes', () => {
        const sessionManager = createSessionManager();
        const testState = {
            timer: {
                state: STATES.WORK,
                remaining: 1200,
                total: 1500,
                running: true,
                completedPomodoros: 2
            },
            activeTaskId: 'task-123'
        };

        sessionManager.save(testState);

        // Advance 29 minutes
        vi.advanceTimersByTime(29 * 60 * 1000);

        const restored = sessionManager.get();
        expect(restored).toEqual(testState);
    });

    it('gracefully clears and returns null for stale sessions older than 30 minutes', () => {
        const sessionManager = createSessionManager();
        const testState = {
            timer: {
                state: STATES.WORK,
                remaining: 1200,
                total: 1500,
                running: true,
                completedPomodoros: 2
            },
            activeTaskId: 'task-123'
        };

        sessionManager.save(testState);

        // Advance 31 minutes
        vi.advanceTimersByTime(31 * 60 * 1000);

        const restored = sessionManager.get();
        expect(restored).toBeNull();
        expect(localStorage.getItem('pomodoro_session')).toBeNull();
    });

    it('returns null and clears localStorage if session data is corrupt or lacks timestamp', () => {
        const sessionManager = createSessionManager();
        localStorage.setItem('pomodoro_session', JSON.stringify({ state: { activeTaskId: '1' } })); // no timestamp

        const restored = sessionManager.get();
        expect(restored).toBeNull();
        expect(localStorage.getItem('pomodoro_session')).toBeNull();
    });

    it('integrates with Timer restoreState method', () => {
        const timer = createTimer({ workDuration: 1500 });
        const savedTimerState = {
            state: STATES.SHORT_BREAK,
            remaining: 200,
            total: 300,
            running: false,
            completedPomodoros: 3
        };

        timer.restoreState(savedTimerState);

        const current = timer.getState();
        expect(current.state).toBe(STATES.SHORT_BREAK);
        expect(current.remaining).toBe(200);
        expect(current.total).toBe(300);
        expect(current.running).toBe(false);
        expect(current.completedPomodoros).toBe(3);
    });

    it('starts the timer automatically if the restored session state has running: true', () => {
        const timer = createTimer({ workDuration: 1500 });
        const savedTimerState = {
            state: STATES.WORK,
            remaining: 1000,
            total: 1500,
            running: true,
            completedPomodoros: 1
        };

        timer.restoreState(savedTimerState);

        const current = timer.getState();
        expect(current.running).toBe(true);
        
        timer.stop(); // Clean up
    });
});
