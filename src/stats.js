/**
 * Statistics Module
 * Track completed pomodoro sessions, compute streaks and daily totals.
 */

const STORAGE_KEY = 'pomodoro_stats';

function loadSessions() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveSessions(sessions) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

function toDateKey(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createStatsManager() {
    let sessions = loadSessions();

    function record(durationSeconds, taskId = null, timestamp = Date.now()) {
        sessions.push({ duration: durationSeconds, taskId, timestamp });
        saveSessions(sessions);
    }

    function totalPomodoros() {
        return sessions.length;
    }

    function totalFocusMinutes() {
        return Math.round(sessions.reduce((sum, s) => sum + s.duration, 0) / 60);
    }

    function dailyBreakdown() {
        const map = {};
        for (const s of sessions) {
            const key = toDateKey(s.timestamp);
            if (!map[key]) map[key] = { date: key, count: 0, minutes: 0 };
            map[key].count++;
            map[key].minutes += Math.round(s.duration / 60);
        }
        return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
    }

    function currentStreak() {
        const days = [...new Set(sessions.map((s) => toDateKey(s.timestamp)))].sort().reverse();
        if (days.length === 0) return 0;

        let streak = 1;
        const today = toDateKey(Date.now());
        // If most recent day isn't today or yesterday, streak is 0
        const mostRecent = days[0];
        const diffFromToday = dayDiff(mostRecent, today);
        if (diffFromToday > 1) return 0;

        for (let i = 0; i < days.length - 1; i++) {
            if (dayDiff(days[i + 1], days[i]) === 1) {
                streak++;
            } else {
                break;
            }
        }
        return streak;
    }

    function bestStreak() {
        const days = [...new Set(sessions.map((s) => toDateKey(s.timestamp)))].sort();
        if (days.length === 0) return 0;

        let best = 1;
        let current = 1;
        for (let i = 1; i < days.length; i++) {
            if (dayDiff(days[i - 1], days[i]) === 1) {
                current++;
                best = Math.max(best, current);
            } else {
                current = 1;
            }
        }
        return best;
    }

    function getSessions() {
        return [...sessions];
    }

    function clear() {
        sessions = [];
        saveSessions(sessions);
    }

    return {
        record,
        totalPomodoros,
        totalFocusMinutes,
        dailyBreakdown,
        currentStreak,
        bestStreak,
        getSessions,
        clear,
    };
}

function dayDiff(dateStr1, dateStr2) {
    const d1 = new Date(dateStr1 + 'T00:00:00');
    const d2 = new Date(dateStr2 + 'T00:00:00');
    return Math.round(Math.abs(d2 - d1) / (1000 * 60 * 60 * 24));
}

export { STORAGE_KEY, toDateKey, dayDiff };
