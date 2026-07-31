import { describe, it, expect, beforeAll, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('UI Integration Tests - Task Details Modal', () => {
    beforeAll(async () => {
        // Load the HTML into JSDOM before importing app.js
        const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
        document.documentElement.innerHTML = html;

        // Mock global alert
        globalThis.alert = vi.fn();

        // Dynamically import src/app.js so it executes against the loaded DOM
        await import('../src/app.js');
    });

    it('renders the task list and handles task details modal operations', () => {
        const taskInput = document.getElementById('task-input');
        const taskForm = document.getElementById('task-form');
        const taskList = document.getElementById('task-list');
        const modal = document.getElementById('task-details-modal');
        const nameInput = document.getElementById('edit-task-name');
        const estimatedInput = document.getElementById('edit-task-estimated');
        const saveButton = document.getElementById('btn-save-task-details');
        const cancelButton = document.getElementById('btn-cancel-task-details');
        const closeButton = document.getElementById('btn-close-task-details');

        // 1. Add a new task
        taskInput.value = 'Finish task modal';
        taskForm.dispatchEvent(new Event('submit'));

        // Verify task appears in list
        expect(taskList.children.length).toBe(1);
        let taskItem = taskList.children[0];
        expect(taskItem.querySelector('.task-item__name').textContent).toBe('Finish task modal');
        expect(taskItem.querySelector('.task-item__count').textContent).toBe('🍅 0/1');

        // Verify edit button exists
        let editButton = taskItem.querySelector('[data-action="edit"]');
        expect(editButton).not.toBeNull();

        // 2. Open edit modal
        expect(modal.hidden).toBe(true);
        editButton.click();
        expect(modal.hidden).toBe(false);

        // Verify pre-populated values
        expect(nameInput.value).toBe('Finish task modal');
        expect(estimatedInput.value).toBe('1');

        // 3. Validation - Empty name should fail
        nameInput.value = '   ';
        saveButton.click();
        expect(modal.hidden).toBe(false);
        expect(globalThis.alert).toHaveBeenCalledWith('Task name cannot be empty');

        // Restore name and test pomodoro validation
        nameInput.value = 'Finish task modal';
        estimatedInput.value = '0';
        saveButton.click();
        expect(modal.hidden).toBe(false);
        expect(globalThis.alert).toHaveBeenCalledWith('Estimated pomodoros must be a positive integer');

        estimatedInput.value = '-2';
        saveButton.click();
        expect(modal.hidden).toBe(false);

        // 4. Save valid changes
        nameInput.value = 'Finishing modal features';
        estimatedInput.value = '4';
        saveButton.click();

        // Modal should close
        expect(modal.hidden).toBe(true);

        // Task list should re-render immediately (query new list item since innerHTML was cleared/recreated)
        taskItem = taskList.children[0];
        expect(taskItem.querySelector('.task-item__name').textContent).toBe('Finishing modal features');
        expect(taskItem.querySelector('.task-item__count').textContent).toBe('🍅 0/4');

        // 5. Test close cross button closes modal (Get fresh edit button reference from current DOM)
        editButton = taskItem.querySelector('[data-action="edit"]');
        editButton.click();
        expect(modal.hidden).toBe(false);
        closeButton.click();
        expect(modal.hidden).toBe(true);

        // 6. Test cancel button closes modal (Get fresh edit button reference from current DOM)
        taskItem = taskList.children[0];
        editButton = taskItem.querySelector('[data-action="edit"]');
        editButton.click();
        expect(modal.hidden).toBe(false);
        cancelButton.click();
        expect(modal.hidden).toBe(true);

        // 7. Test clicking outside closes modal (Get fresh edit button reference from current DOM)
        taskItem = taskList.children[0];
        editButton = taskItem.querySelector('[data-action="edit"]');
        editButton.click();
        expect(modal.hidden).toBe(false);
        modal.click(); // clicks on the overlay wrapper itself
        expect(modal.hidden).toBe(true);
    });
});
