/**
 * Task Management Module
 * CRUD for tasks with pomodoro count tracking, persisted to localStorage.
 */

const STORAGE_KEY = 'pomodoro_tasks';

function loadTasks() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveTasks(tasks) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

export function createTaskManager() {
    let tasks = loadTasks();
    let activeTaskId = null;

    function getAll() {
        return [...tasks];
    }

    function getActive() {
        return tasks.find((t) => t.id === activeTaskId) || null;
    }

    function setActive(id) {
        activeTaskId = id;
    }

    function add(name) {
        const task = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            name,
            pomodoros: 0,
            completed: false,
            createdAt: Date.now(),
        };
        tasks.push(task);
        saveTasks(tasks);
        return task;
    }

    function complete(id) {
        const task = tasks.find((t) => t.id === id);
        if (task) {
            task.completed = true;
            saveTasks(tasks);
        }
        return task;
    }

    function remove(id) {
        tasks = tasks.filter((t) => t.id !== id);
        if (activeTaskId === id) activeTaskId = null;
        saveTasks(tasks);
    }

    function incrementPomodoro(id) {
        const task = tasks.find((t) => t.id === id);
        if (task) {
            task.pomodoros++;
            saveTasks(tasks);
        }
        return task;
    }

    function incrementActivePomodoro() {
        if (activeTaskId) {
            return incrementPomodoro(activeTaskId);
        }
        return null;
    }

    function rename(id, newName) {
        if (!newName || !newName.trim()) {
            throw new Error('Task name cannot be empty');
        }
        const task = tasks.find((t) => t.id === id);
        if (task) {
            task.name = newName.trim();
            saveTasks(tasks);
        }
        return task;
    }

    return {
        getAll,
        getActive,
        setActive,
        add,
        complete,
        remove,
        incrementPomodoro,
        incrementActivePomodoro,
        rename,
    };
}

export { STORAGE_KEY };
