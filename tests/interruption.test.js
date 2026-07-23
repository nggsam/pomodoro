import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createTimer, STATES } from '../src/timer.js';
import { createTaskManager } from '../src/tasks.js';
import { createStatsManager } from '../src/stats.js';

describe('Interruption Recording', () => {
    let stats;
    let tasks;

    beforeEach(() => {
        stats = createStatsManager();
        tasks = createTaskManager();
    });

    it('Starting a 25-minute timer and pausing/stopping at 10 minutes remaining creates a history entry for 15 minutes', () => {
        const activeTask = tasks.add('Interruption Task');
        tasks.setActive(activeTask.id);

        const onInterrupted = vi.fn(({ elapsed }) => {
            stats.record(elapsed, tasks.getActive()?.id);
            tasks.incrementActivePomodoro(elapsed / (25 * 60));
        });

        const timer = createTimer({
            workDuration: 25 * 60,
            onInterrupted,
        });

        timer.start();
        timer._simulateTicks(900); // 15 minutes elapsed
        timer.pause(); // triggers manual stop/pause

        expect(onInterrupted).toHaveBeenCalledTimes(1);
        expect(onInterrupted).toHaveBeenCalledWith(expect.objectContaining({ elapsed: 900 }));

        // Daily total update immediately
        expect(stats.getSessions()).toHaveLength(1);
        expect(stats.getSessions()[0].duration).toBe(900);
        expect(stats.totalFocusMinutes()).toBe(15);

        // Association with correct task ID
        expect(stats.getSessions()[0].taskId).toBe(activeTask.id);

        // Active task progress updated fractionally
        const updatedTask = tasks.getAll().find((t) => t.id === activeTask.id);
        expect(updatedTask.pomodoros).toBe(0.6); // 15 / 25
    });

    it('Resetting the timer after only 10 seconds of activity does not create a new history entry', () => {
        const onInterrupted = vi.fn();
        const timer = createTimer({
            workDuration: 25 * 60,
            onInterrupted,
        });

        timer.start();
        timer._simulateTicks(10); // 10 seconds elapsed
        timer.reset(); // triggers reset

        expect(onInterrupted).not.toHaveBeenCalled();
        expect(stats.getSessions()).toHaveLength(0);
    });

    it('Completing the remaining session after a pause correctly splits the durations and pomodoro counts without double counting', () => {
        const activeTask = tasks.add('Split Session Task');
        tasks.setActive(activeTask.id);

        const onInterrupted = vi.fn(({ elapsed }) => {
            stats.record(elapsed, tasks.getActive()?.id);
            tasks.incrementActivePomodoro(elapsed / (25 * 60));
        });

        const onComplete = vi.fn(({ state, elapsed }) => {
            if (state === STATES.WORK) {
                const duration = elapsed !== undefined ? elapsed : (25 * 60);
                stats.record(duration, tasks.getActive()?.id);
                tasks.incrementActivePomodoro(duration / (25 * 60));
            }
        });

        const timer = createTimer({
            workDuration: 25 * 60,
            onInterrupted,
            onComplete,
        });

        // 1. Work 15 minutes and pause
        timer.start();
        timer._simulateTicks(900);
        timer.pause();

        expect(stats.totalFocusMinutes()).toBe(15);
        expect(tasks.getActive().pomodoros).toBe(0.6);

        // 2. Resume and complete the remaining 10 minutes
        timer.start();
        timer._simulateTicks(600); // 10 minutes to reach 25 minutes total

        expect(onComplete).toHaveBeenCalledTimes(1);
        expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ state: STATES.WORK, elapsed: 600 }));

        // Check total recorded focus minutes
        expect(stats.totalFocusMinutes()).toBe(25); // 15 + 10 = 25

        // Check total task pomodoros
        const finalTask = tasks.getAll().find((t) => t.id === activeTask.id);
        expect(finalTask.pomodoros).toBe(1.0); // 0.6 + 0.4 = 1.0
    });
});
