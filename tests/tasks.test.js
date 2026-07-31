import { describe, it, expect, beforeEach } from 'vitest';
import { createTaskManager, STORAGE_KEY } from '../src/tasks.js';

describe('TaskManager', () => {
    let tm;

    beforeEach(() => {
        tm = createTaskManager();
    });

    describe('add', () => {
        it('adds a task with correct defaults', () => {
            const task = tm.add('Write tests');
            expect(task.name).toBe('Write tests');
            expect(task.pomodoros).toBe(0);
            expect(task.completed).toBe(false);
            expect(task.id).toBeTruthy();
        });

        it('appears in getAll', () => {
            tm.add('Task A');
            tm.add('Task B');
            expect(tm.getAll()).toHaveLength(2);
        });
    });

    describe('complete', () => {
        it('marks task as completed', () => {
            const task = tm.add('Test task');
            tm.complete(task.id);
            const updated = tm.getAll().find((t) => t.id === task.id);
            expect(updated.completed).toBe(true);
        });
    });

    describe('remove', () => {
        it('removes a task', () => {
            const task = tm.add('Remove me');
            tm.remove(task.id);
            expect(tm.getAll()).toHaveLength(0);
        });

        it('clears active if removed task was active', () => {
            const task = tm.add('Active task');
            tm.setActive(task.id);
            tm.remove(task.id);
            expect(tm.getActive()).toBeNull();
        });
    });

    describe('active task', () => {
        it('returns null when no active task', () => {
            expect(tm.getActive()).toBeNull();
        });

        it('sets and gets active task', () => {
            const task = tm.add('Active');
            tm.setActive(task.id);
            expect(tm.getActive().id).toBe(task.id);
        });
    });

    describe('incrementPomodoro', () => {
        it('increments pomodoro count', () => {
            const task = tm.add('Count me');
            tm.incrementPomodoro(task.id);
            tm.incrementPomodoro(task.id);
            expect(tm.getAll().find((t) => t.id === task.id).pomodoros).toBe(2);
        });

        it('incrementActivePomodoro increments the active task', () => {
            const task = tm.add('Active task');
            tm.setActive(task.id);
            tm.incrementActivePomodoro();
            expect(tm.getAll().find((t) => t.id === task.id).pomodoros).toBe(1);
        });

        it('incrementActivePomodoro returns null when no active task', () => {
            expect(tm.incrementActivePomodoro()).toBeNull();
        });
    });

    describe('localStorage persistence', () => {
        it('persists tasks to localStorage', () => {
            tm.add('Persist me');
            const raw = localStorage.getItem(STORAGE_KEY);
            const parsed = JSON.parse(raw);
            expect(parsed).toHaveLength(1);
            expect(parsed[0].name).toBe('Persist me');
        });

        it('loads tasks from localStorage', () => {
            tm.add('Saved task');
            const tm2 = createTaskManager();
            expect(tm2.getAll()).toHaveLength(1);
            expect(tm2.getAll()[0].name).toBe('Saved task');
        });
    });

    describe('rename', () => {
        it('renames a task and returns it', () => {
            const task = tm.add('Original Name');
            const updated = tm.rename(task.id, 'New Name');
            expect(updated.name).toBe('New Name');
            expect(tm.getAll().find((t) => t.id === task.id).name).toBe('New Name');
        });

        it('preserves other task details', () => {
            const task = tm.add('Original');
            tm.incrementPomodoro(task.id);
            tm.complete(task.id);
            const updated = tm.rename(task.id, 'New');
            expect(updated.pomodoros).toBe(1);
            expect(updated.completed).toBe(true);
            expect(updated.id).toBe(task.id);
        });

        it('validates and rejects empty or blank names', () => {
            const task = tm.add('Name');
            expect(() => tm.rename(task.id, '')).toThrow('Task name cannot be empty');
            expect(() => tm.rename(task.id, '   ')).toThrow('Task name cannot be empty');
            expect(tm.getAll().find((t) => t.id === task.id).name).toBe('Name');
        });

        it('trims task names on success', () => {
            const task = tm.add('Name');
            const updated = tm.rename(task.id, '  Trimmed Name  ');
            expect(updated.name).toBe('Trimmed Name');
        });
    });
});
