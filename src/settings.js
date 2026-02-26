/**
 * Settings Module
 * User preferences with localStorage persistence.
 */

const STORAGE_KEY = 'pomodoro_settings';

const DEFAULTS = {
    workDuration: 25,      // minutes
    shortBreakDuration: 5,
    longBreakDuration: 15,
    longBreakInterval: 4,
    autoStart: false,
    theme: 'dark',
    sound: 'none',
    volume: 30,            // 0-100
};

function loadSettings() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
    } catch {
        return { ...DEFAULTS };
    }
}

function saveSettings(settings) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function createSettingsManager() {
    let settings = loadSettings();

    function get(key) {
        return key ? settings[key] : { ...settings };
    }

    function set(key, value) {
        if (!(key in DEFAULTS)) return;
        settings[key] = value;
        saveSettings(settings);
    }

    function update(partial) {
        for (const key in partial) {
            if (key in DEFAULTS) {
                settings[key] = partial[key];
            }
        }
        saveSettings(settings);
    }

    function reset() {
        settings = { ...DEFAULTS };
        saveSettings(settings);
    }

    function getAll() {
        return { ...settings };
    }

    return { get, set, update, reset, getAll };
}

export { STORAGE_KEY, DEFAULTS };
