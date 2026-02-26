import { describe, it, expect, beforeEach } from 'vitest';
import { createSettingsManager, STORAGE_KEY, DEFAULTS } from '../src/settings.js';

describe('SettingsManager', () => {
    let sm;

    beforeEach(() => {
        sm = createSettingsManager();
    });

    describe('defaults', () => {
        it('returns default values when no saved settings', () => {
            const all = sm.getAll();
            expect(all.workDuration).toBe(25);
            expect(all.shortBreakDuration).toBe(5);
            expect(all.longBreakDuration).toBe(15);
            expect(all.longBreakInterval).toBe(4);
            expect(all.autoStart).toBe(false);
            expect(all.theme).toBe('dark');
            expect(all.sound).toBe('none');
            expect(all.volume).toBe(30);
        });
    });

    describe('get', () => {
        it('gets a single key', () => {
            expect(sm.get('workDuration')).toBe(25);
        });

        it('returns all settings when no key', () => {
            const all = sm.get();
            expect(all).toEqual(expect.objectContaining(DEFAULTS));
        });
    });

    describe('set', () => {
        it('sets a single key', () => {
            sm.set('workDuration', 30);
            expect(sm.get('workDuration')).toBe(30);
        });

        it('ignores unknown keys', () => {
            sm.set('unknownKey', 'value');
            expect(sm.get('unknownKey')).toBeUndefined();
        });
    });

    describe('update', () => {
        it('updates multiple keys', () => {
            sm.update({ workDuration: 40, theme: 'light' });
            expect(sm.get('workDuration')).toBe(40);
            expect(sm.get('theme')).toBe('light');
        });

        it('ignores unknown keys in update', () => {
            sm.update({ workDuration: 40, bogus: true });
            expect(sm.get('workDuration')).toBe(40);
            const all = sm.getAll();
            expect('bogus' in all).toBe(false);
        });
    });

    describe('reset', () => {
        it('resets to defaults', () => {
            sm.set('workDuration', 99);
            sm.set('theme', 'light');
            sm.reset();
            expect(sm.get('workDuration')).toBe(25);
            expect(sm.get('theme')).toBe('dark');
        });
    });

    describe('localStorage persistence', () => {
        it('persists settings', () => {
            sm.set('workDuration', 50);
            const raw = localStorage.getItem(STORAGE_KEY);
            const parsed = JSON.parse(raw);
            expect(parsed.workDuration).toBe(50);
        });

        it('loads settings from localStorage', () => {
            sm.set('workDuration', 50);
            const sm2 = createSettingsManager();
            expect(sm2.get('workDuration')).toBe(50);
        });

        it('handles corrupted localStorage gracefully', () => {
            localStorage.setItem(STORAGE_KEY, '{invalid json');
            const sm2 = createSettingsManager();
            expect(sm2.get('workDuration')).toBe(25);
        });
    });
});
