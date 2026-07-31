/**
 * Centralized Session Manager
 * Persists active countdown timer state, active phase, and currently selected task ID in real-time.
 */

const SESSION_KEY = 'pomodoro_session';
const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

export function createSessionManager() {
    function save(state) {
        const payload = {
            state,
            timestamp: Date.now(),
        };
        localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    }

    function get() {
        try {
            const raw = localStorage.getItem(SESSION_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed.timestamp !== 'number' || !parsed.state) {
                clear();
                return null;
            }
            if (Date.now() - parsed.timestamp > SESSION_TIMEOUT_MS) {
                clear();
                return null;
            }
            return parsed.state;
        } catch (e) {
            clear();
            return null;
        }
    }

    function clear() {
        localStorage.removeItem(SESSION_KEY);
    }

    return {
        save,
        get,
        clear,
    };
}
