import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createTimer, STATES, DEFAULTS } from '../src/timer.js';

describe('Timer', () => {
    describe('initial state', () => {
        it('starts in IDLE state', () => {
            const timer = createTimer();
            const state = timer.getState();
            expect(state.state).toBe(STATES.IDLE);
            expect(state.running).toBe(false);
            expect(state.completedPomodoros).toBe(0);
        });

        it('uses default work duration', () => {
            const timer = createTimer();
            expect(timer.getState().remaining).toBe(DEFAULTS.workDuration);
        });

        it('accepts custom durations', () => {
            const timer = createTimer({ workDuration: 10 * 60 });
            expect(timer.getState().remaining).toBe(600);
        });
    });

    describe('start/pause', () => {
        it('transitions to WORK when started from IDLE', () => {
            const onStateChange = vi.fn();
            const timer = createTimer({ onStateChange });
            timer.start();
            expect(timer.getState().state).toBe(STATES.WORK);
            expect(timer.getState().running).toBe(true);
            expect(onStateChange).toHaveBeenCalledWith({
                from: STATES.IDLE,
                to: STATES.WORK,
            });
            timer.stop();
        });

        it('pauses correctly', () => {
            const timer = createTimer();
            timer.start();
            timer.pause();
            expect(timer.getState().running).toBe(false);
        });

        it('does not double-start', () => {
            const timer = createTimer();
            timer.start();
            timer.start(); // should be no-op
            expect(timer.getState().running).toBe(true);
            timer.stop();
        });
    });

    describe('tick countdown', () => {
        it('decrements remaining on tick', () => {
            const onTick = vi.fn();
            const timer = createTimer({ workDuration: 60, onTick });
            timer.start();
            timer._simulateTicks(5);
            expect(timer.getState().remaining).toBe(55);
            expect(onTick).toHaveBeenCalledTimes(5);
            timer.stop();
        });

        it('calls onTick with correct payload', () => {
            const onTick = vi.fn();
            const timer = createTimer({ workDuration: 10, onTick });
            timer.start();
            timer._simulateTicks(1);
            expect(onTick).toHaveBeenCalledWith({
                remaining: 9,
                total: 10,
                state: STATES.WORK,
            });
            timer.stop();
        });
    });

    describe('work → break transitions', () => {
        it('transitions to SHORT_BREAK after work completes', () => {
            const onComplete = vi.fn();
            const onStateChange = vi.fn();
            const timer = createTimer({
                workDuration: 3,
                shortBreakDuration: 2,
                onComplete,
                onStateChange,
            });
            timer.start();
            timer._simulateTicks(3); // 3→2→1→0, on reaching 0 it completes
            expect(onComplete).toHaveBeenCalledWith({
                state: STATES.WORK,
                completedPomodoros: 1,
            });
            expect(timer.getState().state).toBe(STATES.SHORT_BREAK);
            expect(timer.getState().remaining).toBe(2);
            timer.stop();
        });

        it('transitions back to WORK after short break', () => {
            const timer = createTimer({
                workDuration: 2,
                shortBreakDuration: 2,
                autoStart: true,
            });
            timer.start();
            timer._simulateTicks(2); // complete work
            timer._simulateTicks(2); // complete short break
            expect(timer.getState().state).toBe(STATES.WORK);
            timer.stop();
        });
    });

    describe('long break after 4 pomodoros', () => {
        it('gives long break after longBreakInterval work sessions', () => {
            const timer = createTimer({
                workDuration: 1,
                shortBreakDuration: 1,
                longBreakDuration: 5,
                longBreakInterval: 4,
                autoStart: true,
            });
            timer.start();
            // 4 work + 3 short breaks = 4*1 + 3*1 = 7 ticks
            timer._simulateTicks(7);
            expect(timer.getState().state).toBe(STATES.LONG_BREAK);
            expect(timer.getState().remaining).toBe(5);
            timer.stop();
        });
    });

    describe('reset', () => {
        it('resets to idle state', () => {
            const timer = createTimer({ workDuration: 60 });
            timer.start();
            timer._simulateTicks(10);
            timer.reset();
            const state = timer.getState();
            expect(state.state).toBe(STATES.IDLE);
            expect(state.remaining).toBe(60);
            expect(state.running).toBe(false);
            expect(state.completedPomodoros).toBe(0);
        });
    });

    describe('skip', () => {
        it('skips from IDLE to WORK', () => {
            const timer = createTimer();
            timer.skip();
            expect(timer.getState().state).toBe(STATES.WORK);
        });

        it('skips from WORK to SHORT_BREAK', () => {
            const timer = createTimer({ workDuration: 60 });
            timer.start();
            timer.skip();
            expect(timer.getState().state).toBe(STATES.SHORT_BREAK);
            expect(timer.getState().completedPomodoros).toBe(1);
        });

        it('skips from SHORT_BREAK to WORK', () => {
            const timer = createTimer({ workDuration: 60, shortBreakDuration: 30 });
            timer.start();
            timer.skip(); // skip work → short break
            timer.skip(); // skip short break → work
            expect(timer.getState().state).toBe(STATES.WORK);
        });
    });

    describe('updateConfig', () => {
        it('updates durations', () => {
            const timer = createTimer({ workDuration: 60 });
            timer.updateConfig({ workDuration: 120 });
            // In idle, should reflect new duration
            expect(timer.getState().remaining).toBe(120);
        });
    });

    describe('autoStart', () => {
        it('auto-starts next session when enabled', () => {
            const timer = createTimer({
                workDuration: 2,
                shortBreakDuration: 2,
                autoStart: true,
            });
            timer.start();
            timer._simulateTicks(2); // complete work → auto-start break
            expect(timer.getState().running).toBe(true);
            expect(timer.getState().state).toBe(STATES.SHORT_BREAK);
            timer.stop();
        });

        it('does not auto-start when disabled', () => {
            const timer = createTimer({
                workDuration: 2,
                shortBreakDuration: 2,
                autoStart: false,
            });
            timer.start();
            timer._simulateTicks(2); // complete work
            expect(timer.getState().running).toBe(false);
            expect(timer.getState().state).toBe(STATES.SHORT_BREAK);
        });
    });
});
