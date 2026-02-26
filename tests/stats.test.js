import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createStatsManager, STORAGE_KEY, toDateKey, dayDiff } from '../src/stats.js';

describe('StatsManager', () => {
    let sm;

    beforeEach(() => {
        sm = createStatsManager();
    });

    describe('record', () => {
        it('records a session', () => {
            sm.record(1500);
            expect(sm.totalPomodoros()).toBe(1);
            expect(sm.getSessions()).toHaveLength(1);
        });

        it('records session with task id', () => {
            sm.record(1500, 'task-123');
            expect(sm.getSessions()[0].taskId).toBe('task-123');
        });
    });

    describe('totalFocusMinutes', () => {
        it('computes total focus minutes', () => {
            sm.record(1500); // 25 min
            sm.record(1500); // 25 min
            expect(sm.totalFocusMinutes()).toBe(50);
        });

        it('returns 0 with no sessions', () => {
            expect(sm.totalFocusMinutes()).toBe(0);
        });
    });

    describe('dailyBreakdown', () => {
        it('groups sessions by day', () => {
            const today = Date.now();
            const yesterday = today - 86400000;
            sm.record(1500, null, today);
            sm.record(1500, null, today);
            sm.record(1500, null, yesterday);
            const breakdown = sm.dailyBreakdown();
            expect(breakdown).toHaveLength(2);
            expect(breakdown[1].count).toBe(2); // today
            expect(breakdown[0].count).toBe(1); // yesterday
        });
    });

    describe('streaks', () => {
        it('returns 0 for no sessions', () => {
            expect(sm.currentStreak()).toBe(0);
            expect(sm.bestStreak()).toBe(0);
        });

        it('computes current streak for today', () => {
            const now = Date.now();
            sm.record(1500, null, now);
            expect(sm.currentStreak()).toBe(1);
        });

        it('computes current streak across consecutive days', () => {
            const now = Date.now();
            sm.record(1500, null, now);
            sm.record(1500, null, now - 86400000); // yesterday
            sm.record(1500, null, now - 86400000 * 2); // 2 days ago
            expect(sm.currentStreak()).toBe(3);
        });

        it('breaks streak when a day is missed', () => {
            const now = Date.now();
            sm.record(1500, null, now);
            sm.record(1500, null, now - 86400000 * 3); // 3 days ago (gap)
            expect(sm.currentStreak()).toBe(1);
        });

        it('computes best streak', () => {
            const now = Date.now();
            // Day 1-3 streak
            sm.record(1500, null, now - 86400000 * 10);
            sm.record(1500, null, now - 86400000 * 9);
            sm.record(1500, null, now - 86400000 * 8);
            // Gap, then day 5 only
            sm.record(1500, null, now - 86400000 * 5);
            expect(sm.bestStreak()).toBe(3);
        });
    });

    describe('clear', () => {
        it('clears all sessions', () => {
            sm.record(1500);
            sm.record(1500);
            sm.clear();
            expect(sm.totalPomodoros()).toBe(0);
            expect(sm.getSessions()).toHaveLength(0);
        });
    });

    describe('localStorage persistence', () => {
        it('persists sessions', () => {
            sm.record(1500);
            const raw = localStorage.getItem(STORAGE_KEY);
            expect(JSON.parse(raw)).toHaveLength(1);
        });

        it('loads sessions from localStorage', () => {
            sm.record(1500);
            const sm2 = createStatsManager();
            expect(sm2.totalPomodoros()).toBe(1);
        });
    });

    describe('helper functions', () => {
        it('toDateKey formats correctly', () => {
            // Use a specific timestamp
            const ts = new Date(2025, 0, 15, 12, 0, 0).getTime(); // Jan 15, 2025
            expect(toDateKey(ts)).toBe('2025-01-15');
        });

        it('dayDiff computes difference', () => {
            expect(dayDiff('2025-01-10', '2025-01-12')).toBe(2);
            expect(dayDiff('2025-01-12', '2025-01-10')).toBe(2);
            expect(dayDiff('2025-01-10', '2025-01-10')).toBe(0);
        });
    });
});
