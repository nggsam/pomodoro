import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

// Read index.html content
const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');

describe('DOM Tasks Inline Rename', () => {
    let appModule;

    beforeEach(async () => {
        // Clear localStorage
        localStorage.clear();

        // Parse HTML body into jsdom document
        const bodyContent = html.match(/<body>([\s\S]*)<\/body>/)[1];
        document.body.innerHTML = bodyContent;

        // Reset modules to allow fresh imports and clean state
        vi.resetModules();

        // Dynamic import of app.js to run the initialization on our simulated DOM
        appModule = await import('../src/app.js');
    });

    it('allows entering edit mode and renaming a task', async () => {
        // Get elements
        const taskForm = document.getElementById('task-form');
        const taskInput = document.getElementById('task-input');
        const taskList = document.getElementById('task-list');

        // Add a task
        taskInput.value = 'Task to Rename';
        taskForm.dispatchEvent(new window.Event('submit', { bubbles: true }));

        // Verify task is added and has an edit button
        const taskItems = taskList.querySelectorAll('.task-item');
        expect(taskItems).toHaveLength(1);

        const editBtn = taskItems[0].querySelector('.task-item__edit');
        expect(editBtn).not.toBeNull();

        // Click edit button to enter edit mode
        editBtn.click();

        // Check that name span is replaced by input
        const editInput = taskList.querySelector('.task-item__edit-input');
        expect(editInput).not.toBeNull();
        expect(editInput.value).toBe('Task to Rename');

        // Change the input value
        editInput.value = 'Renamed Task';

        // Press Enter to save
        editInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

        // Wait for potential re-render/setTimeout
        await new Promise((resolve) => setTimeout(resolve, 150));

        // Verify that input is gone and the name is updated in the list
        expect(taskList.querySelector('.task-item__edit-input')).toBeNull();
        expect(taskList.querySelector('.task-item__name').textContent).toBe('Renamed Task');

        // Verify it was saved to localStorage
        const tasksInStorage = JSON.parse(localStorage.getItem('pomodoro_tasks'));
        expect(tasksInStorage[0].name).toBe('Renamed Task');
    });

    it('discards renaming when Escape is pressed', async () => {
        const taskForm = document.getElementById('task-form');
        const taskInput = document.getElementById('task-input');
        const taskList = document.getElementById('task-list');

        taskInput.value = 'Original Task';
        taskForm.dispatchEvent(new window.Event('submit', { bubbles: true }));

        const editBtn = taskList.querySelector('.task-item__edit');
        editBtn.click();

        const editInput = taskList.querySelector('.task-item__edit-input');
        editInput.value = 'Aborted Rename';

        // Press Escape
        editInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

        await new Promise((resolve) => setTimeout(resolve, 150));

        expect(taskList.querySelector('.task-item__edit-input')).toBeNull();
        expect(taskList.querySelector('.task-item__name').textContent).toBe('Original Task');
    });

    it('saves renaming on blur', async () => {
        const taskForm = document.getElementById('task-form');
        const taskInput = document.getElementById('task-input');
        const taskList = document.getElementById('task-list');

        taskInput.value = 'Blur Task';
        taskForm.dispatchEvent(new window.Event('submit', { bubbles: true }));

        const editBtn = taskList.querySelector('.task-item__edit');
        editBtn.click();

        const editInput = taskList.querySelector('.task-item__edit-input');
        editInput.value = 'Blurred Rename';

        // Trigger blur
        editInput.dispatchEvent(new window.FocusEvent('blur'));

        await new Promise((resolve) => setTimeout(resolve, 150));

        expect(taskList.querySelector('.task-item__edit-input')).toBeNull();
        expect(taskList.querySelector('.task-item__name').textContent).toBe('Blurred Rename');
    });

    it('prevents saving empty task names', async () => {
        const taskForm = document.getElementById('task-form');
        const taskInput = document.getElementById('task-input');
        const taskList = document.getElementById('task-list');

        taskInput.value = 'Non-Empty';
        taskForm.dispatchEvent(new window.Event('submit', { bubbles: true }));

        const editBtn = taskList.querySelector('.task-item__edit');
        editBtn.click();

        const editInput = taskList.querySelector('.task-item__edit-input');
        editInput.value = '   '; // spaces only

        // Trigger save
        editInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

        await new Promise((resolve) => setTimeout(resolve, 150));

        // Should revert to Non-Empty
        expect(taskList.querySelector('.task-item__edit-input')).toBeNull();
        expect(taskList.querySelector('.task-item__name').textContent).toBe('Non-Empty');
    });
});
