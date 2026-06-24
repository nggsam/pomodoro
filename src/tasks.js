/**
 * Task Management Module
 * CRUD for tasks with pomodoro count tracking, persisted to localStorage.
 */

const STORAGE_KEY = 'pomodoro_tasks';
const ACTIVE_TASK_STORAGE_KEY = 'pomodoro_active_task';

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

function loadActiveTask(tasks) {
    try {
        const activeId = localStorage.getItem(ACTIVE_TASK_STORAGE_KEY);
        if (activeId && tasks.some((t) => t.id === activeId)) {
            return activeId;
        }
        return null;
    } catch {
        return null;
    }
}

function saveActiveTask(id) {
    if (id) {
        localStorage.setItem(ACTIVE_TASK_STORAGE_KEY, id);
    } else {
        localStorage.removeItem(ACTIVE_TASK_STORAGE_KEY);
    }
}

export function createTaskManager() {
    let tasks = loadTasks();
    let activeTaskId = loadActiveTask(tasks);

    // If an invalid task ID was stored, clear it to avoid stale IDs
    if (!activeTaskId && localStorage.getItem(ACTIVE_TASK_STORAGE_KEY)) {
        saveActiveTask(null);
    }

    function getAll() {
        return [...tasks];
    }

    function getActive() {
        return tasks.find((t) => t.id === activeTaskId) || null;
    }

    function setActive(id) {
        activeTaskId = id;
        saveActiveTask(id);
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
        if (activeTaskId === id) {
            activeTaskId = null;
            saveActiveTask(null);
        }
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

    return {
        getAll,
        getActive,
        setActive,
        add,
        complete,
        remove,
        incrementPomodoro,
        incrementActivePomodoro,
    };
}

export { STORAGE_KEY, ACTIVE_TASK_STORAGE_KEY };
