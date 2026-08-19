import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const htmlContent = `
  <div id="app">
    <header class="topbar">
      <button id="btn-settings">⚙️</button>
      <button id="btn-theme">🌙</button>
    </header>
    <main class="main">
      <section id="timer-section">
        <div id="timer-state-label">Ready to focus</div>
        <svg class="timer-ring"><circle id="timer-ring-progress" /></svg>
        <div id="timer-display">25:00</div>
        <div id="pomodoro-dots"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>
        <button id="btn-reset">Reset</button>
        <button id="btn-start">
          <svg id="icon-play" style="display:block"></svg>
          <svg id="icon-pause" style="display:none"></svg>
        </button>
        <button id="btn-skip">Skip</button>
      </section>
      <section id="sound-section">
        <button class="sound-btn" data-sound="none">Off</button>
        <button class="sound-btn" data-sound="whitenoise">White Noise</button>
        <input type="range" id="volume-slider" min="0" max="100" value="30" />
      </section>
      <form id="task-form"><input type="text" id="task-input" /><button type="submit">+</button></form>
      <ul id="task-list"></ul>
      <div id="stat-total">0</div>
      <div id="stat-minutes">0</div>
      <div id="stat-streak">0</div>
      <div id="stat-best">0</div>
      <div id="stats-history"></div>
      <div id="settings-modal" hidden>
        <button id="btn-close-settings">✕</button>
        <input type="number" id="set-work" value="25" />
        <input type="number" id="set-short" value="5" />
        <input type="number" id="set-long" value="15" />
        <input type="number" id="set-interval" value="4" />
        <input type="checkbox" id="set-autostart" />
        <button id="btn-save-settings">Save</button>
      </div>
    </main>
  </div>
`;

class MockGainNode {
    constructor() {
        this.gain = { value: 1, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() };
        this.connect = vi.fn();
        this.disconnect = vi.fn();
    }
}

class MockOscillatorNode {
    constructor() {
        this.type = 'sine';
        this.frequency = { value: 440, setValueAtTime: vi.fn() };
        this.connect = vi.fn();
        this.disconnect = vi.fn();
        this.start = vi.fn();
        this.stop = vi.fn();
        this.onended = null;
    }
}

class MockAudioContext {
    constructor() {
        this.state = 'suspended';
        this.currentTime = 0;
        this.sampleRate = 44100;
        this.destination = {};
    }
    createGain() { return new MockGainNode(); }
    createOscillator() { return new MockOscillatorNode(); }
    resume() { this.state = 'running'; return Promise.resolve(); }
}

describe('Conditional Procedural Audio Chime Fallback Integration', () => {
    let mockNotification;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.resetModules();
        document.body.innerHTML = htmlContent;

        window.AudioContext = MockAudioContext;

        mockNotification = vi.fn();
        mockNotification.permission = 'default';
        mockNotification.requestPermission = vi.fn().mockResolvedValue('granted');
        window.Notification = mockNotification;
    });

    afterEach(() => {
        vi.useRealTimers();
        delete window.Notification;
        delete window.AudioContext;
    });

    it('plays procedural chime when notification permissions are set to denied', async () => {
        window.Notification.permission = 'denied';

        let chimePlayed = false;
        class CustomAudioContext extends MockAudioContext {
            createOscillator() {
                chimePlayed = true;
                return new MockOscillatorNode();
            }
        }
        window.AudioContext = CustomAudioContext;

        await import('../src/app.js');

        const btnStart = document.querySelector('#btn-start');
        btnStart.click();

        // Advance timer until completion (25 minutes = 1500 seconds)
        vi.advanceTimersByTime(1500 * 1000);

        expect(chimePlayed).toBe(true);
        expect(mockNotification).not.toHaveBeenCalled();
    });

    it('plays procedural chime when notification permissions are set to default', async () => {
        window.Notification.permission = 'default';

        let chimePlayed = false;
        class CustomAudioContext extends MockAudioContext {
            createOscillator() {
                chimePlayed = true;
                return new MockOscillatorNode();
            }
        }
        window.AudioContext = CustomAudioContext;

        await import('../src/app.js');

        const btnStart = document.querySelector('#btn-start');
        btnStart.click();

        vi.advanceTimersByTime(1500 * 1000);

        expect(chimePlayed).toBe(true);
        expect(mockNotification).not.toHaveBeenCalled();
    });

    it('bypasses procedural chime when notification permissions are set to granted', async () => {
        window.Notification.permission = 'granted';

        let chimePlayed = false;
        class CustomAudioContext extends MockAudioContext {
            createOscillator() {
                chimePlayed = true;
                return new MockOscillatorNode();
            }
        }
        window.AudioContext = CustomAudioContext;

        await import('../src/app.js');

        const btnStart = document.querySelector('#btn-start');
        btnStart.click();

        vi.advanceTimersByTime(1500 * 1000);

        expect(mockNotification).toHaveBeenCalledWith('Pomodoro Complete! 🍅', expect.any(Object));
        expect(chimePlayed).toBe(false);
    });

    it('plays procedural chime when Notification API is unsupported', async () => {
        delete window.Notification;

        let chimePlayed = false;
        class CustomAudioContext extends MockAudioContext {
            createOscillator() {
                chimePlayed = true;
                return new MockOscillatorNode();
            }
        }
        window.AudioContext = CustomAudioContext;

        await import('../src/app.js');

        const btnStart = document.querySelector('#btn-start');
        btnStart.click();

        vi.advanceTimersByTime(1500 * 1000);

        expect(chimePlayed).toBe(true);
    });
});
