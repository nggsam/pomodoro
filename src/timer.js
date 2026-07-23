/**
 * Pomodoro Timer Engine
 * Pure logic module — no DOM dependencies.
 */

const STATES = {
    WORK: 'work',
    SHORT_BREAK: 'shortBreak',
    LONG_BREAK: 'longBreak',
    IDLE: 'idle',
};

const DEFAULTS = {
    workDuration: 25 * 60,
    shortBreakDuration: 5 * 60,
    longBreakDuration: 15 * 60,
    longBreakInterval: 4,
    autoStart: false,
};

/**
 * Create a new timer instance.
 * @param {object} options
 * @param {function} [options.onTick] — called every second with { remaining, total, state }
 * @param {function} [options.onComplete] — called when a phase ends with { state, completedPomodoros }
 * @param {function} [options.onStateChange] — called when state transitions with { from, to }
 * @returns timer instance
 */
export function createTimer(options = {}) {
    const config = { ...DEFAULTS, ...options };

    let state = STATES.IDLE;
    let remaining = config.workDuration;
    let total = config.workDuration;
    let completedPomodoros = 0;
    let intervalId = null;
    let running = false;
    let elapsedRecorded = 0;
    let isSkipping = false;

    const callbacks = {
        onTick: options.onTick || (() => { }),
        onComplete: options.onComplete || (() => { }),
        onStateChange: options.onStateChange || (() => { }),
        onInterrupted: options.onInterrupted || (() => { }),
    };

    function getDuration(s) {
        switch (s) {
            case STATES.WORK: return config.workDuration;
            case STATES.SHORT_BREAK: return config.shortBreakDuration;
            case STATES.LONG_BREAK: return config.longBreakDuration;
            default: return config.workDuration;
        }
    }

    function checkAndTriggerInterruption() {
        if (running && state === STATES.WORK && remaining > 0 && !isSkipping) {
            const currentElapsed = total - remaining;
            const unrecorded = currentElapsed - elapsedRecorded;
            if (unrecorded >= 60) {
                callbacks.onInterrupted({ elapsed: unrecorded, remaining, total });
                elapsedRecorded += unrecorded;
            }
        }
    }

    function transitionTo(newState) {
        const from = state;
        state = newState;
        total = getDuration(newState);
        remaining = total;
        elapsedRecorded = 0;
        callbacks.onStateChange({ from, to: newState });
    }

    function nextState() {
        if (state === STATES.WORK) {
            if (completedPomodoros % config.longBreakInterval === 0) {
                return STATES.LONG_BREAK;
            }
            return STATES.SHORT_BREAK;
        }
        return STATES.WORK;
    }

    function tick() {
        remaining--;
        if (remaining <= 0) {
            stop();
            const completedState = state;
            if (completedState === STATES.WORK) {
                completedPomodoros++;
            }
            const payload = { state: completedState, completedPomodoros };
            if (elapsedRecorded > 0) {
                payload.elapsed = total - elapsedRecorded;
            }
            callbacks.onComplete(payload);

            const next = nextState();
            transitionTo(next);

            if (config.autoStart) {
                start();
            }
            return;
        }
        callbacks.onTick({ remaining, total, state });
    }

    function start() {
        if (running) return;
        if (state === STATES.IDLE) {
            transitionTo(STATES.WORK);
        }
        running = true;
        intervalId = setInterval(tick, 1000);
    }

    function pause() {
        if (!running) return;
        checkAndTriggerInterruption();
        running = false;
        clearInterval(intervalId);
        intervalId = null;
    }

    function stop() {
        pause();
    }

    function reset() {
        stop();
        state = STATES.IDLE;
        remaining = config.workDuration;
        total = config.workDuration;
        completedPomodoros = 0;
        elapsedRecorded = 0;
    }

    function skip() {
        isSkipping = true;
        stop();
        isSkipping = false;
        if (state === STATES.IDLE) {
            transitionTo(STATES.WORK);
            return;
        }
        if (state === STATES.WORK) {
            completedPomodoros++;
        }
        const next = nextState();
        transitionTo(next);
    }

    function updateConfig(newConfig) {
        Object.assign(config, newConfig);
        // If idle, update display
        if (state === STATES.IDLE) {
            remaining = config.workDuration;
            total = config.workDuration;
        }
    }

    function getState() {
        return {
            state,
            remaining,
            total,
            running,
            completedPomodoros,
        };
    }

    // For testing: advance timer by n seconds without real-time delay
    function _simulateTicks(n) {
        for (let i = 0; i < n; i++) {
            tick();
        }
    }

    return {
        start,
        pause,
        reset,
        skip,
        stop,
        getState,
        updateConfig,
        _simulateTicks,
    };
}

export { STATES, DEFAULTS };
