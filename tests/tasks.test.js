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

    describe('updateName', () => {
        it('updates task name and persists it', () => {
            const task = tm.add('Original Name');
            tm.updateName(task.id, 'Updated Name');
            const updated = tm.getAll().find((t) => t.id === task.id);
            expect(updated.name).toBe('Updated Name');
        });

        it('does not update task name if it is empty or whitespace', () => {
            const task = tm.add('Original Name');
            tm.updateName(task.id, '   ');
            const updated = tm.getAll().find((t) => t.id === task.id);
            expect(updated.name).toBe('Original Name');
        });

        it('does not modify other task properties', () => {
            const task = tm.add('Original Name');
            task.completed = true;
            task.pomodoros = 3;
            const originalCreatedAt = task.createdAt;

            tm.updateName(task.id, 'New Name');
            const updated = tm.getAll().find((t) => t.id === task.id);
            expect(updated.name).toBe('New Name');
            expect(updated.completed).toBe(true);
            expect(updated.pomodoros).toBe(3);
            expect(updated.createdAt).toBe(originalCreatedAt);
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
});
