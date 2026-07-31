import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createTimer, STATES } from '../src/timer.js';
import { createTaskManager } from '../src/tasks.js';
import { createStatsManager } from '../src/stats.js';
import { createSettingsManager } from '../src/settings.js';

describe('Integration Tests', () => {
    describe('Timer + Stats + Tasks: full pomodoro cycle', () => {
        it('completing a work session records stats and increments task pomodoro', () => {
            const statsManager = createStatsManager();
            const taskManager = createTaskManager();

            // Add a task and set it active
            const task = taskManager.add('Write documentation');
            taskManager.setActive(task.id);

            const onComplete = vi.fn(({ state }) => {
                if (state === STATES.WORK) {
                    statsManager.record(1500, taskManager.getActive()?.id);
                    taskManager.incrementActivePomodoro();
                }
            });

            const timer = createTimer({
                workDuration: 3,
                shortBreakDuration: 2,
                onComplete,
            });

            timer.start();
            timer._simulateTicks(3); // complete work

            // Stats were recorded
            expect(statsManager.totalPomodoros()).toBe(1);
            expect(statsManager.totalFocusMinutes()).toBe(25);

            // Task pomodoro count incremented
            const updatedTask = taskManager.getAll().find((t) => t.id === task.id);
            expect(updatedTask.pomodoros).toBe(1);

            // Timer moved to short break
            expect(timer.getState().state).toBe(STATES.SHORT_BREAK);
            timer.stop();
        });
    });

    describe('Settings → Timer config sync', () => {
        it('timer reflects updated settings durations', () => {
            const settingsManager = createSettingsManager();
            settingsManager.set('workDuration', 30);

            const s = settingsManager.getAll();
            const timer = createTimer({
                workDuration: s.workDuration * 60,
                shortBreakDuration: s.shortBreakDuration * 60,
                longBreakDuration: s.longBreakDuration * 60,
            });

            // Timer should use 30 min = 1800s
            expect(timer.getState().remaining).toBe(1800);
        });

        it('updateConfig changes take effect while idle', () => {
            const timer = createTimer({ workDuration: 25 * 60 });
            expect(timer.getState().remaining).toBe(1500);

            timer.updateConfig({ workDuration: 30 * 60 });
            expect(timer.getState().remaining).toBe(1800);
        });
    });

    describe('Multiple pomodoro cycles with stats accumulation', () => {
        it('accumulates stats across multiple work sessions', () => {
            const statsManager = createStatsManager();
            const onComplete = vi.fn(({ state }) => {
                if (state === STATES.WORK) {
                    statsManager.record(60); // 1 min sessions for testing
                }
            });

            const timer = createTimer({
                workDuration: 2,
                shortBreakDuration: 1,
                longBreakDuration: 3,
                longBreakInterval: 3,
                autoStart: true,
                onComplete,
            });

            timer.start();
            // 3 work sessions + 2 short breaks = 3*2 + 2*1 = 8 ticks to reach long break
            timer._simulateTicks(8);

            expect(statsManager.totalPomodoros()).toBe(3);
            expect(timer.getState().state).toBe(STATES.LONG_BREAK);
            timer.stop();
        });
    });

    describe('Theme toggle via settings', () => {
        it('persists theme change', () => {
            const settingsManager = createSettingsManager();
            expect(settingsManager.get('theme')).toBe('dark');

            settingsManager.set('theme', 'light');
            expect(settingsManager.get('theme')).toBe('light');

            // New manager loads the saved theme
            const sm2 = createSettingsManager();
            expect(sm2.get('theme')).toBe('light');
        });
    });

    describe('Task lifecycle with pomodoros', () => {
        it('full CRUD + pomodoro tracking lifecycle', () => {
            const tm = createTaskManager();

            // Add tasks
            const t1 = tm.add('Design UI');
            const t2 = tm.add('Write code');

            // Set active and track pomodoros
            tm.setActive(t1.id);
            tm.incrementActivePomodoro();
            tm.incrementActivePomodoro();

            tm.setActive(t2.id);
            tm.incrementActivePomodoro();

            // Check counts
            expect(tm.getAll().find((t) => t.id === t1.id).pomodoros).toBe(2);
            expect(tm.getAll().find((t) => t.id === t2.id).pomodoros).toBe(1);

            // Rename task
            const originalCreatedAt = t2.createdAt;
            tm.updateName(t2.id, 'Refined code');
            const renamedT2 = tm.getAll().find((t) => t.id === t2.id);
            expect(renamedT2.name).toBe('Refined code');
            expect(renamedT2.id).toBe(t2.id);
            expect(renamedT2.completed).toBe(false);
            expect(renamedT2.pomodoros).toBe(1);
            expect(renamedT2.createdAt).toBe(originalCreatedAt);

            // Complete a task
            tm.complete(t1.id);
            expect(tm.getAll().find((t) => t.id === t1.id).completed).toBe(true);

            // Delete a task
            tm.remove(t1.id);
            expect(tm.getAll()).toHaveLength(1);
            expect(tm.getAll()[0].id).toBe(t2.id);
            expect(tm.getAll()[0].name).toBe('Refined code');
        });
    });

    describe('Stats persistence across manager instances', () => {
        it('stats survive recreation of manager', () => {
            const sm1 = createStatsManager();
            sm1.record(1500);
            sm1.record(1500);

            const sm2 = createStatsManager();
            expect(sm2.totalPomodoros()).toBe(2);
            expect(sm2.totalFocusMinutes()).toBe(50);
        });
    });

    describe('Sound settings integration', () => {
        it('sound preference persists through settings', () => {
            const sm = createSettingsManager();
            sm.set('sound', 'rain');
            sm.set('volume', 60);

            const sm2 = createSettingsManager();
            expect(sm2.get('sound')).toBe('rain');
            expect(sm2.get('volume')).toBe(60);
        });
    });
});
