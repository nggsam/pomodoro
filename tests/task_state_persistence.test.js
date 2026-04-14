import { describe, it, expect, beforeEach } from 'vitest';
import { createTaskManager } from '../src/tasks.js';

describe('Task State Persistence', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('creates a task with correct properties', () => {
        const tm = createTaskManager();
        const task = tm.add('Persistence task');
        expect(task.name).toBe('Persistence task');
        expect(task.pomodoros).toBe(0);
        expect(task.completed).toBe(false);
        expect(task.id).toBeDefined();
        expect(task.createdAt).toBeDefined();
    });

    it('persists active task state across manager instances', () => {
        const tm1 = createTaskManager();
        const task = tm1.add('Active task');
        tm1.setActive(task.id);
        expect(tm1.getActive().id).toBe(task.id);

        const tm2 = createTaskManager();
        expect(tm2.getActive()).not.toBeNull();
        expect(tm2.getActive().id).toBe(task.id);
    });

    it('persists completion state across manager instances', () => {
        const tm1 = createTaskManager();
        const task = tm1.add('Complete task');
        tm1.complete(task.id);
        expect(tm1.getAll()[0].completed).toBe(true);

        const tm2 = createTaskManager();
        expect(tm2.getAll()[0].completed).toBe(true);
    });

    it('persists pomodoro count across manager instances', () => {
        const tm1 = createTaskManager();
        const task = tm1.add('Pomodoro count task');
        tm1.incrementPomodoro(task.id);
        tm1.incrementPomodoro(task.id);
        expect(tm1.getAll()[0].pomodoros).toBe(2);

        const tm2 = createTaskManager();
        expect(tm2.getAll()[0].pomodoros).toBe(2);
    });

    it('persists task removal', () => {
        const tm1 = createTaskManager();
        const task = tm1.add('Task to remove');
        tm1.remove(task.id);
        expect(tm1.getAll()).toHaveLength(0);

        const tm2 = createTaskManager();
        expect(tm2.getAll()).toHaveLength(0);
    });

    it('toggles completion state', () => {
        const tm = createTaskManager();
        const task = tm.add('Toggle task');

        // Initial state
        expect(tm.getAll()[0].completed).toBe(false);

        // Toggle once
        tm.complete(task.id);
        expect(tm.getAll()[0].completed).toBe(true);

        // Toggle twice
        tm.complete(task.id);
        expect(tm.getAll()[0].completed).toBe(false);
    });
});
