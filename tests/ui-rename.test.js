import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('UI Inline Quick Rename Integration', () => {
    beforeEach(() => {
        // Load index.html into document
        const htmlPath = path.resolve(__dirname, '../index.html');
        const html = fs.readFileSync(htmlPath, 'utf8');
        // Extract the body content
        const bodyMatch = html.match(/<body>([\s\S]*)<\/body>/);
        document.body.innerHTML = bodyMatch ? bodyMatch[1] : html;
    });

    it('successfully boots app and performs inline edit workflow', async () => {
        // Import app.js dynamically to let it attach to the body HTML
        await import('../src/app.js');

        // Let's add a task
        const taskForm = document.querySelector('#task-form');
        const taskInput = document.querySelector('#task-input');
        const taskList = document.querySelector('#task-list');

        expect(taskForm).toBeTruthy();
        expect(taskInput).toBeTruthy();
        expect(taskList).toBeTruthy();

        // Submit new task
        taskInput.value = 'Learn Vitest';
        taskForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

        // Verify task is added
        let li = taskList.querySelector('li');
        expect(li).toBeTruthy();
        const nameSpan = li.querySelector('.task-item__name');
        expect(nameSpan.textContent).toBe('Learn Vitest');

        // Edit button should be present
        const editBtn = li.querySelector('.task-item__edit');
        expect(editBtn).toBeTruthy();

        // Trigger edit mode via edit button click
        editBtn.dispatchEvent(new Event('click', { bubbles: true }));

        // Now nameSpan should be replaced by input
        let input = li.querySelector('.task-item__edit-input');
        expect(input).toBeTruthy();
        expect(input.value).toBe('Learn Vitest');

        // Change the text and save via Enter key
        input.value = 'Master Vitest';
        const enterEvent = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
        input.dispatchEvent(enterEvent);

        // Verify the name is updated in DOM
        li = taskList.querySelector('li');
        const updatedSpan = li.querySelector('.task-item__name');
        expect(updatedSpan).toBeTruthy();
        expect(updatedSpan.textContent).toBe('Master Vitest');

        // Now test cancellation via Escape
        const editBtn2 = li.querySelector('.task-item__edit');
        editBtn2.dispatchEvent(new Event('click', { bubbles: true }));

        input = li.querySelector('.task-item__edit-input');
        input.value = 'Cancelled Edit';
        const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
        input.dispatchEvent(escEvent);

        // Verify name did not change
        li = taskList.querySelector('li');
        const finalSpan = li.querySelector('.task-item__name');
        expect(finalSpan.textContent).toBe('Master Vitest');

        // Now test blur behavior (saving on blur)
        const editBtn3 = li.querySelector('.task-item__edit');
        editBtn3.dispatchEvent(new Event('click', { bubbles: true }));

        input = li.querySelector('.task-item__edit-input');
        input.value = 'Saved via blur';
        input.dispatchEvent(new Event('blur'));

        // Verify name updated via blur
        li = taskList.querySelector('li');
        const finalSpanBlur = li.querySelector('.task-item__name');
        expect(finalSpanBlur.textContent).toBe('Saved via blur');

        // Now test empty validation (empty input should revert to previous name)
        const editBtn4 = li.querySelector('.task-item__edit');
        editBtn4.dispatchEvent(new Event('click', { bubbles: true }));

        input = li.querySelector('.task-item__edit-input');
        input.value = '   '; // Whitespace
        input.dispatchEvent(new Event('blur'));

        // Verify name did not change to empty/whitespace
        li = taskList.querySelector('li');
        const finalSpanEmpty = li.querySelector('.task-item__name');
        expect(finalSpanEmpty.textContent).toBe('Saved via blur');

        // Now test double-click behavior
        const currentSpan = li.querySelector('.task-item__name');
        currentSpan.dispatchEvent(new Event('dblclick', { bubbles: true }));

        input = li.querySelector('.task-item__edit-input');
        expect(input).toBeTruthy();
        input.value = 'Double Click Renamed';
        input.dispatchEvent(new Event('blur'));

        li = taskList.querySelector('li');
        const finalSpanDblClick = li.querySelector('.task-item__name');
        expect(finalSpanDblClick.textContent).toBe('Double Click Renamed');
    });
});
