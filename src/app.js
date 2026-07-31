/**
 * Pomodoro App — Main Controller
 * Wires timer, tasks, stats, sounds, and settings together.
 */
import { createTimer, STATES } from './timer.js';
import { createTaskManager } from './tasks.js';
import { createStatsManager } from './stats.js';
import { createSoundManager } from './sounds.js';
import { createSettingsManager } from './settings.js';

// ---- Managers ----
const settings = createSettingsManager();
const tasks = createTaskManager();
const stats = createStatsManager();
const sounds = createSoundManager();

let editingTaskId = null;

// ---- DOM References ----
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const timerDisplay = $('#timer-display');
const timerStateLabel = $('#timer-state-label');
const timerRingProgress = $('#timer-ring-progress');
const timerSection = $('#timer-section');
const pomodoroDots = $('#pomodoro-dots');
const btnStart = $('#btn-start');
const btnReset = $('#btn-reset');
const btnSkip = $('#btn-skip');
const iconPlay = $('#icon-play');
const iconPause = $('#icon-pause');

const taskForm = $('#task-form');
const taskInput = $('#task-input');
const taskList = $('#task-list');

const statTotal = $('#stat-total');
const statMinutes = $('#stat-minutes');
const statStreak = $('#stat-streak');
const statBest = $('#stat-best');
const statsHistory = $('#stats-history');

const btnSettings = $('#btn-settings');
const settingsModal = $('#settings-modal');
const btnCloseSettings = $('#btn-close-settings');
const btnSaveSettings = $('#btn-save-settings');
const btnTheme = $('#btn-theme');
const volumeSlider = $('#volume-slider');

// ---- Constants ----
const RING_CIRCUMFERENCE = 2 * Math.PI * 90; // ~565.48

// ---- Timer Setup ----
const s = settings.getAll();

const timer = createTimer({
    workDuration: s.workDuration * 60,
    shortBreakDuration: s.shortBreakDuration * 60,
    longBreakDuration: s.longBreakDuration * 60,
    longBreakInterval: s.longBreakInterval,
    autoStart: s.autoStart,
    onTick: handleTick,
    onComplete: handleComplete,
    onStateChange: handleStateChange,
});

// ---- Helpers ----
function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function stateLabel(state) {
    switch (state) {
        case STATES.WORK: return 'Focus time';
        case STATES.SHORT_BREAK: return 'Short break';
        case STATES.LONG_BREAK: return 'Long break';
        default: return 'Ready to focus';
    }
}

function ringColor(state) {
    switch (state) {
        case STATES.SHORT_BREAK: return 'var(--ring-short)';
        case STATES.LONG_BREAK: return 'var(--ring-long)';
        default: return 'var(--ring-work)';
    }
}

// ---- Timer Callbacks ----
function handleTick({ remaining, total, state }) {
    timerDisplay.textContent = formatTime(remaining);
    const progress = 1 - remaining / total;
    timerRingProgress.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
    document.title = `${formatTime(remaining)} — Pomodoro`;
}

function handleComplete({ state, completedPomodoros }) {
    if (state === STATES.WORK) {
        const s = settings.getAll();
        stats.record(s.workDuration * 60, tasks.getActive()?.id);
        tasks.incrementActivePomodoro();
        renderStats();
        renderTasks();

        // Notification
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Pomodoro Complete! 🍅', { body: 'Time for a break.' });
        }
    } else {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Break Over! 💪', { body: 'Time to focus.' });
        }
    }
}

function handleStateChange({ from, to }) {
    timerStateLabel.textContent = stateLabel(to);
    timerStateLabel.dataset.state = to;
    timerRingProgress.style.stroke = ringColor(to);

    const { remaining, total } = timer.getState();
    timerDisplay.textContent = formatTime(remaining);
    timerRingProgress.style.strokeDashoffset = RING_CIRCUMFERENCE;

    updateDots();

    // Manage ambient sounds
    const currentSoundSetting = settings.get('sound');
    if (to === STATES.WORK && currentSoundSetting !== 'none') {
        sounds.play(currentSoundSetting);
    } else if (to !== STATES.WORK) {
        sounds.stop();
    }
}

function updateDots() {
    const { completedPomodoros } = timer.getState();
    const interval = settings.get('longBreakInterval') || 4;
    const inCycle = completedPomodoros % interval;
    const dots = pomodoroDots.querySelectorAll('.dot');
    dots.forEach((dot, i) => {
        dot.classList.toggle('filled', i < inCycle);
    });
}

function updatePlayPauseIcon(running) {
    iconPlay.style.display = running ? 'none' : 'block';
    iconPause.style.display = running ? 'block' : 'none';
    timerSection.classList.toggle('running', running);
}

// ---- Timer Controls ----
btnStart.addEventListener('click', () => {
    const { running } = timer.getState();
    if (running) {
        timer.pause();
        updatePlayPauseIcon(false);
        sounds.stop();
    } else {
        timer.start();
        updatePlayPauseIcon(true);
        // Start sound if in work and a sound is selected
        const { state } = timer.getState();
        const currentSound = settings.get('sound');
        if (state === STATES.WORK && currentSound !== 'none') {
            sounds.play(currentSound);
        }
    }

    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
});

btnReset.addEventListener('click', () => {
    timer.reset();
    updatePlayPauseIcon(false);
    sounds.stop();
    const s = settings.getAll();
    timerDisplay.textContent = formatTime(s.workDuration * 60);
    timerStateLabel.textContent = 'Ready to focus';
    timerStateLabel.dataset.state = 'idle';
    timerRingProgress.style.strokeDashoffset = 0;
    timerRingProgress.style.stroke = ringColor(STATES.WORK);
    updateDots();
    document.title = 'Pomodoro — Focus Timer';
});

btnSkip.addEventListener('click', () => {
    timer.skip();
    const { running } = timer.getState();
    updatePlayPauseIcon(running);
    if (!running) sounds.stop();
});

// ---- Tasks ----
function renderTasks() {
    const allTasks = tasks.getAll();
    const active = tasks.getActive();
    taskList.innerHTML = '';

    let inputToFocus = null;

    allTasks.forEach((t) => {
        const li = document.createElement('li');
        li.className = `task-item${t.completed ? ' completed' : ''}${active && active.id === t.id ? ' active' : ''}`;
        
        if (t.id === editingTaskId) {
            li.innerHTML = `
                <button class="task-item__check" data-action="complete" data-id="${t.id}" title="Complete">${t.completed ? '✓' : ''}</button>
                <input type="text" class="task-item__edit-input" />
                <span class="task-item__count">🍅 ${t.pomodoros}</span>
                <button class="task-item__delete" data-action="delete" data-id="${t.id}" title="Delete">✕</button>
            `;
            const input = li.querySelector('.task-item__edit-input');
            input.value = t.name;
            inputToFocus = input;

            let isFinished = false;
            const finishEdit = (save) => {
                if (isFinished) return;
                isFinished = true;
                if (save) {
                    const val = input.value.trim();
                    if (val) {
                        tasks.updateName(t.id, val);
                    }
                }
                editingTaskId = null;
                renderTasks();
            };

            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    finishEdit(true);
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    finishEdit(false);
                }
            });

            input.addEventListener('blur', () => {
                finishEdit(true);
            });
        } else {
            li.innerHTML = `
                <button class="task-item__check" data-action="complete" data-id="${t.id}" title="Complete">${t.completed ? '✓' : ''}</button>
                <span class="task-item__name">${escapeHtml(t.name)}</span>
                <button class="task-item__edit" data-action="edit" data-id="${t.id}" title="Edit Task">✏️</button>
                <span class="task-item__count">🍅 ${t.pomodoros}</span>
                <button class="task-item__delete" data-action="delete" data-id="${t.id}" title="Delete">✕</button>
            `;

            const nameSpan = li.querySelector('.task-item__name');
            if (nameSpan) {
                nameSpan.addEventListener('dblclick', (e) => {
                    e.stopPropagation();
                    editingTaskId = t.id;
                    renderTasks();
                });
            }
        }

        // Click to set active
        li.addEventListener('click', (e) => {
            if (e.target.dataset.action) return;
            if (e.target.classList.contains('task-item__edit-input')) return;
            tasks.setActive(t.id);
            renderTasks();
        });

        taskList.appendChild(li);
    });

    if (inputToFocus) {
        inputToFocus.focus();
        inputToFocus.select();
    }
}

taskList.addEventListener('click', (e) => {
    const action = e.target.dataset.action;
    const id = e.target.dataset.id;
    if (!action || !id) return;

    if (action === 'complete') {
        tasks.complete(id);
    } else if (action === 'delete') {
        tasks.remove(id);
    } else if (action === 'edit') {
        editingTaskId = id;
    }
    renderTasks();
});

taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = taskInput.value.trim();
    if (!name) return;
    const task = tasks.add(name);
    tasks.setActive(task.id);
    taskInput.value = '';
    renderTasks();
});

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ---- Stats ----
function renderStats() {
    statTotal.textContent = stats.totalPomodoros();
    statMinutes.textContent = stats.totalFocusMinutes();
    statStreak.textContent = stats.currentStreak();
    statBest.textContent = stats.bestStreak();

    // History bars (last 7 days)
    const breakdown = stats.dailyBreakdown();
    const last7 = breakdown.slice(-7);
    if (last7.length === 0) {
        statsHistory.innerHTML = '';
        return;
    }

    const maxCount = Math.max(...last7.map((d) => d.count), 1);
    statsHistory.innerHTML = `
    <div class="stats-history__title">Last 7 days</div>
    <div class="history-bar">
      ${last7.map((d) => `
        <div class="history-bar__col" title="${d.date}: ${d.count} pomodoros">
          <div class="history-bar__bar" style="height: ${(d.count / maxCount) * 48}px"></div>
          <span class="history-bar__label">${d.date.slice(8)}</span>
        </div>
      `).join('')}
    </div>
  `;
}

// ---- Sounds ----
$$('.sound-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        const sound = btn.dataset.sound;
        settings.set('sound', sound);
        $$('.sound-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        const { state, running } = timer.getState();
        if (sound === 'none') {
            sounds.stop();
        } else if (running && state === STATES.WORK) {
            sounds.play(sound);
        }
    });
});

volumeSlider.addEventListener('input', (e) => {
    const v = parseInt(e.target.value) / 100;
    sounds.setVolume(v);
    settings.set('volume', parseInt(e.target.value));
});

// ---- Settings Modal ----
btnSettings.addEventListener('click', () => {
    const s = settings.getAll();
    $('#set-work').value = s.workDuration;
    $('#set-short').value = s.shortBreakDuration;
    $('#set-long').value = s.longBreakDuration;
    $('#set-interval').value = s.longBreakInterval;
    $('#set-autostart').checked = s.autoStart;
    settingsModal.hidden = false;
});

btnCloseSettings.addEventListener('click', () => {
    settingsModal.hidden = true;
});

settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) settingsModal.hidden = true;
});

btnSaveSettings.addEventListener('click', () => {
    const updated = {
        workDuration: clamp(parseInt($('#set-work').value) || 25, 1, 120),
        shortBreakDuration: clamp(parseInt($('#set-short').value) || 5, 1, 30),
        longBreakDuration: clamp(parseInt($('#set-long').value) || 15, 1, 60),
        longBreakInterval: clamp(parseInt($('#set-interval').value) || 4, 2, 10),
        autoStart: $('#set-autostart').checked,
    };
    settings.update(updated);

    // Update timer config
    timer.updateConfig({
        workDuration: updated.workDuration * 60,
        shortBreakDuration: updated.shortBreakDuration * 60,
        longBreakDuration: updated.longBreakDuration * 60,
        longBreakInterval: updated.longBreakInterval,
        autoStart: updated.autoStart,
    });

    // If idle, reflect new work duration
    const { state } = timer.getState();
    if (state === STATES.IDLE) {
        timerDisplay.textContent = formatTime(updated.workDuration * 60);
    }

    // Update pomodoro dots count
    updateDots();

    settingsModal.hidden = true;
});

function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

// ---- Theme ----
function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    btnTheme.textContent = theme === 'dark' ? '🌙' : '☀️';
}

btnTheme.addEventListener('click', () => {
    const current = settings.get('theme');
    const next = current === 'dark' ? 'light' : 'dark';
    settings.set('theme', next);
    applyTheme(next);
});

// ---- Init ----
function init() {
    // Apply saved theme
    applyTheme(settings.get('theme'));

    // Apply saved volume
    const vol = settings.get('volume');
    volumeSlider.value = vol;
    sounds.setVolume(vol / 100);

    // Highlight saved sound
    const savedSound = settings.get('sound');
    $$('.sound-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.sound === savedSound);
    });

    // Set initial timer display
    timerDisplay.textContent = formatTime(settings.get('workDuration') * 60);
    timerRingProgress.style.strokeDasharray = RING_CIRCUMFERENCE;
    timerRingProgress.style.strokeDashoffset = 0;

    // Render
    renderTasks();
    renderStats();
}

init();
