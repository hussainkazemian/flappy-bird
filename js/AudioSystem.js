export class AudioSystem {
    constructor() {
        this.context = null;
        this.masterGain = null;
        this.isInitialized = false;
    }

    init() {
        if (this.isInitialized) return;

        try {
            this.context = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.context.createGain();
            this.masterGain.gain.value = 0.3; // Master volume
            this.masterGain.connect(this.context.destination);
            this.isInitialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported:', e);
        }
    }

    // Create a simple oscillator-based sound
    createOscillator(frequency, duration, type = 'sine', volume = 0.3) {
        if (!this.isInitialized) this.init();
        if (!this.context) return;

        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();

        oscillator.type = type;
        oscillator.frequency.value = frequency;

        gainNode.gain.value = volume;
        gainNode.gain.exponentialRampToValueAtTime(
            0.01,
            this.context.currentTime + duration
        );

        oscillator.connect(gainNode);
        gainNode.connect(this.masterGain);

        oscillator.start(this.context.currentTime);
        oscillator.stop(this.context.currentTime + duration);

        return oscillator;
    }

    // Jump/Flap sound
    playJumpSound() {
        if (!this.isInitialized) this.init();
        if (!this.context) return;

        // Create a chirping sound
        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(800, this.context.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1200, this.context.currentTime + 0.1);

        gainNode.gain.setValueAtTime(0.3, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.15);

        oscillator.connect(gainNode);
        gainNode.connect(this.masterGain);

        oscillator.start(this.context.currentTime);
        oscillator.stop(this.context.currentTime + 0.15);
    }

    // Score sound
    playScoreSound() {
        if (!this.isInitialized) this.init();
        if (!this.context) return;

        // Create a pleasant ding sound
        const frequencies = [523.25, 659.25, 783.99]; // C, E, G chord

        frequencies.forEach((freq, index) => {
            setTimeout(() => {
                const oscillator = this.context.createOscillator();
                const gainNode = this.context.createGain();

                oscillator.type = 'sine';
                oscillator.frequency.value = freq;

                gainNode.gain.setValueAtTime(0.2, this.context.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.3);

                oscillator.connect(gainNode);
                gainNode.connect(this.masterGain);

                oscillator.start(this.context.currentTime);
                oscillator.stop(this.context.currentTime + 0.3);
            }, index * 50);
        });
    }

    // Collision sound
    playCollisionSound() {
        if (!this.isInitialized) this.init();
        if (!this.context) return;

        // Create an explosion-like sound
        const noiseBuffer = this.createNoiseBuffer(0.3);
        const noise = this.context.createBufferSource();
        const filter = this.context.createBiquadFilter();
        const gainNode = this.context.createGain();

        noise.buffer = noiseBuffer;

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1000, this.context.currentTime);
        filter.frequency.exponentialRampToValueAtTime(100, this.context.currentTime + 0.3);

        gainNode.gain.setValueAtTime(0.5, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.3);

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.masterGain);

        noise.start(this.context.currentTime);
        noise.stop(this.context.currentTime + 0.3);
    }

    // Teleport sound
    playTeleportSound() {
        if (!this.isInitialized) this.init();
        if (!this.context) return;

        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(200, this.context.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(800, this.context.currentTime + 0.4);

        gainNode.gain.setValueAtTime(0.3, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.4);

        oscillator.connect(gainNode);
        gainNode.connect(this.masterGain);

        oscillator.start(this.context.currentTime);
        oscillator.stop(this.context.currentTime + 0.4);
    }

    // Whoosh sound for fast movement
    playWhooshSound() {
        if (!this.isInitialized) this.init();
        if (!this.context) return;

        const noiseBuffer = this.createNoiseBuffer(0.2);
        const noise = this.context.createBufferSource();
        const filter = this.context.createBiquadFilter();
        const gainNode = this.context.createGain();

        noise.buffer = noiseBuffer;

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2000, this.context.currentTime);
        filter.Q.value = 1;

        gainNode.gain.setValueAtTime(0.2, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.2);

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.masterGain);

        noise.start(this.context.currentTime);
        noise.stop(this.context.currentTime + 0.2);
    }

    // Helper to create noise buffer for sound effects
    createNoiseBuffer(duration) {
        if (!this.context) return null;

        const bufferSize = this.context.sampleRate * duration;
        const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
        const output = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        return buffer;
    }

    // Set master volume
    setVolume(volume) {
        if (this.masterGain) {
            this.masterGain.gain.value = Math.max(0, Math.min(1, volume));
        }
    }
}
