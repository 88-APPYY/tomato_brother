/**
 * RHYTHMIC 8-BIT AUDIO ENGINE - 赛博数码增强版
 */
export class DigitalAudioManager {
    constructor() {
        this.ctx = null;
        this.isMuted = false;
        this.bgmPlaying = false;
        this.currentWave = 1;
        this.step = 0;
        this.masterGain = null;
    }

    init() {
        if (this.ctx) {
            if (this.ctx.state === 'suspended') this.ctx.resume();
            return;
        }
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0.3;
            this.masterGain.connect(this.ctx.destination);
            this.startBGM();
        } catch(e) {
            console.error('音频初始化失败:', e);
        }
    }

    createDigitalOsc(freq, type, duration, volume = 0.1, endFreq = 0) {
        if (this.isMuted || !this.ctx || this.ctx.state === 'suspended') return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
            if (endFreq > 0) osc.frequency.exponentialRampToValueAtTime(endFreq, this.ctx.currentTime + duration);
            filter.type = 'lowpass';
            filter.frequency.value = freq * 2;
            filter.Q.value = 1;
            gain.gain.setValueAtTime(volume, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
            osc.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
            osc.start(); osc.stop(this.ctx.currentTime + duration);
        } catch(e) {}
    }

    hit() {
        if (this.isMuted || !this.ctx) return;
        const now = this.ctx.currentTime;
        this.createDigitalOsc(80, 'sine', 0.15, 0.3, 40);
        this.createDigitalOsc(200, 'triangle', 0.1, 0.15, 50);
        setTimeout(() => this.createDigitalOsc(800, 'square', 0.05, 0.08, 400), 20);
        try {
            const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.05, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.3));
            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;
            const noiseGain = this.ctx.createGain();
            noiseGain.gain.setValueAtTime(0.1, now);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
            noise.connect(noiseGain); noiseGain.connect(this.masterGain); noise.start();
        } catch(e) {}
    }

    collect() {
        if (this.isMuted || !this.ctx) return;
        this.createDigitalOsc(800, 'sine', 0.05, 0.08);
        setTimeout(() => this.createDigitalOsc(1200, 'sine', 0.05, 0.08), 30);
        setTimeout(() => this.createDigitalOsc(1600, 'sine', 0.06, 0.06), 60);
    }

    levelUp() {
        if (this.isMuted || !this.ctx) return;
        [523, 659, 784, 1047].forEach((freq, i) => {
            setTimeout(() => {
                this.createDigitalOsc(freq, 'square', 0.15, 0.1);
                this.createDigitalOsc(freq * 1.5, 'sine', 0.15, 0.05);
            }, i * 80);
        });
    }

    shoot() {
        if (this.isMuted || !this.ctx) return;
        const baseFreq = 600 + Math.random() * 200;
        this.createDigitalOsc(baseFreq, 'sawtooth', 0.08, 0.06, baseFreq * 0.3);
        setTimeout(() => this.createDigitalOsc(baseFreq * 0.5, 'square', 0.03, 0.04), 10);
    }

    merge() {
        if (this.isMuted || !this.ctx) return;
        this.createDigitalOsc(200, 'sawtooth', 0.4, 0.12, 1200);
        setTimeout(() => this.createDigitalOsc(400, 'square', 0.3, 0.08, 1000), 100);
        setTimeout(() => {
            this.createDigitalOsc(1200, 'sine', 0.2, 0.1);
            this.createDigitalOsc(1600, 'sine', 0.2, 0.08);
        }, 300);
    }

    startBGM() {
        if (this.bgmPlaying) return;
        this.bgmPlaying = true;
        const melodies = {
            lab:  { bass: [130.81,146.83,164.81,146.83,130.81,164.81,185.00,164.81], lead: [523.25,587.33,659.25,587.33,523.25,659.25,739.99,659.25], arp: [1046.50,1174.66,1318.51,1174.66,1046.50,1318.51,1479.98,1318.51] },
            city: { bass: [146.83,164.81,185.00,164.81,146.83,185.00,207.65,185.00], lead: [587.33,659.25,739.99,659.25,587.33,739.99,830.61,739.99], arp: [1174.66,1318.51,1479.98,1318.51,1174.66,1479.98,1661.22,1479.98] },
            core: { bass: [110.00,123.47,146.83,123.47,110.00,146.83,164.81,146.83], lead: [440.00,493.88,587.33,493.88,440.00,587.33,659.25,587.33], arp: [880.00,987.77,1174.66,987.77,880.00,1174.66,1318.51,1174.66] },
            void: { bass: [98.00,110.00,123.47,130.81,146.83,164.81,185.00,207.65], lead: [392.00,440.00,493.88,523.25,587.33,659.25,739.99,830.61], arp: [784.00,880.00,987.77,1046.50,1174.66,1318.51,1479.98,1661.22] }
        };
        const loop = () => {
            if (this.isMuted || !this.ctx || this.ctx.state === 'suspended') { setTimeout(loop, 1000); return; }
            let theme = 'lab', tempo = 140;
            if (this.currentWave > 5)  { theme = 'city'; tempo = 155; }
            if (this.currentWave > 10) { theme = 'core'; tempo = 170; }
            if (this.currentWave > 15) { theme = 'void'; tempo = 190; }
            const melody = melodies[theme];
            const duration = (60 / tempo) / 2;
            if (this.step % 4 === 0) this.createDigitalOsc(melody.bass[this.step % 8], 'sawtooth', duration * 1.5, 0.15);
            if (this.step % 4 === 0) this.createDigitalOsc(60, 'sine', 0.15, 0.2, 30);
            if (this.step % 4 === 2) {
                try {
                    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.1, this.ctx.sampleRate);
                    const d = buf.getChannelData(0);
                    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.2));
                    const snare = this.ctx.createBufferSource(); snare.buffer = buf;
                    const sf = this.ctx.createBiquadFilter(); sf.type = 'highpass'; sf.frequency.value = 1500;
                    const sg = this.ctx.createGain(); sg.gain.value = 0.08;
                    snare.connect(sf); sf.connect(sg); sg.connect(this.masterGain); snare.start();
                } catch(e) {}
            }
            if (this.step % 2 === 0) this.createDigitalOsc(8000, 'square', 0.03, 0.02);
            if (this.step % 2 === 0) {
                const lf = melody.lead[(this.step * 2) % 8];
                this.createDigitalOsc(lf, 'square', duration * 0.8, 0.04);
                this.createDigitalOsc(lf * 1.5, 'sine', duration * 0.8, 0.02);
            }
            if (this.step % 8 >= 4 && this.step % 2 === 1) this.createDigitalOsc(melody.arp[(this.step * 5) % 8], 'triangle', duration * 0.3, 0.015);
            if (this.step % 16 === 0) this.createDigitalOsc(melody.lead[0] * 4, 'sine', duration * 8, 0.01);
            this.step++;
            setTimeout(loop, duration * 1000);
        };
        loop();
    }
}
