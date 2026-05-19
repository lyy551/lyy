/**
 * 心忆配对 - 音频管理器
 * 使用Web Audio API生成音效，无需外部音频文件
 */

class AudioManager {
  constructor() {
    this.audioContext = null;
    this.soundsEnabled = true;
    this.musicEnabled = true;
    this._initAudioContext();
    this._setupUserInteraction();
  }

  _initAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('Web Audio API 不支持', e);
    }
  }

  _setupUserInteraction() {
    // 现代浏览器要求用户交互后才能播放音频
    const resumeAudio = () => {
      if (this.audioContext && this.audioContext.state === 'suspended') {
        this.audioContext.resume().then(() => {
          console.log('Audio context resumed');
        });
      }
      // 只需要一次交互
      document.removeEventListener('click', resumeAudio);
      document.removeEventListener('touchstart', resumeAudio);
    };

    document.addEventListener('click', resumeAudio);
    document.addEventListener('touchstart', resumeAudio);
  }

  _resumeContext() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  _playTone(frequency, duration, type = 'sine', volume = 0.3) {
    if (!this.soundsEnabled || !this.audioContext) return;

    // 确保音频上下文已恢复
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume().then(() => {
        this._playToneInternal(frequency, duration, type, volume);
      });
      return;
    }

    this._playToneInternal(frequency, duration, type, volume);
  }

  _playToneInternal(frequency, duration, type = 'sine', volume = 0.3) {
    if (!this.soundsEnabled || !this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = type;

    gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + duration);
  }

  playFlip() {
    if (!this.soundsEnabled) return;
    this._playTone(800, 0.1, 'sine', 0.2);
    setTimeout(() => this._playTone(1000, 0.1, 'sine', 0.15), 50);
  }

  playMatchSuccess() {
    if (!this.soundsEnabled) return;
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => this._playTone(freq, 0.15, 'sine', 0.25), i * 80);
    });
  }

  playMatchFail() {
    if (!this.soundsEnabled) return;
    this._playTone(200, 0.3, 'triangle', 0.3);
    setTimeout(() => this._playTone(150, 0.3, 'triangle', 0.25), 150);
  }

  playWin() {
    if (!this.soundsEnabled) return;
    const melody = [
      { freq: 523, time: 0 },
      { freq: 659, time: 100 },
      { freq: 784, time: 200 },
      { freq: 1047, time: 300 },
      { freq: 784, time: 400 },
      { freq: 1047, time: 500 },
      { freq: 1319, time: 600 }
    ];
    melody.forEach(note => {
      setTimeout(() => this._playTone(note.freq, 0.2, 'sine', 0.3), note.time);
    });
  }

  playLose() {
    if (!this.soundsEnabled) return;
    const notes = [400, 350, 300, 250];
    notes.forEach((freq, i) => {
      setTimeout(() => this._playTone(freq, 0.25, 'sine', 0.2), i * 150);
    });
  }

  playClick() {
    if (!this.soundsEnabled) return;
    this._playTone(600, 0.05, 'sine', 0.15);
  }

  playHeartbeat() {
    if (!this.soundsEnabled || !this.audioContext) return;

    this._resumeContext();

    // 创建心跳声 - 使用低频脉冲
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.value = 80; // 低沉的心跳频率
    oscillator.type = 'sine';

    // 创建心跳脉冲效果
    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.15, this.audioContext.currentTime + 0.05);
    gainNode.gain.linearRampToValueAtTime(0.08, this.audioContext.currentTime + 0.1);
    gainNode.gain.linearRampToValueAtTime(0, this.audioContext.currentTime + 0.15);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.15);
  }

  // 播放掌声音效
  playApplause() {
    if (!this.soundsEnabled || !this.audioContext) return;

    // 确保音频上下文已恢复
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume().then(() => {
        this._playApplauseInternal();
      });
      return;
    }

    this._playApplauseInternal();
  }

  _playApplauseInternal() {
    if (!this.soundsEnabled || !this.audioContext) return;

    const duration = 4000; // 4秒掌声
    const startTime = this.audioContext.currentTime;
    const endTime = startTime + duration;

    // 创建多个随机脉冲来模拟掌声
    const createClap = () => {
      const now = this.audioContext.currentTime;
      if (now >= endTime) return;

      // 创建白噪音脉冲模拟单声掌声
      const bufferSize = this.audioContext.sampleRate * 0.05;
      const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
      const data = buffer.getChannelData(0);

      // 生成白噪音
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
      }

      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;

      const filter = this.audioContext.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 800 + Math.random() * 400;
      filter.Q.value = 1;

      const gainNode = this.audioContext.createGain();
      gainNode.gain.setValueAtTime(0.15 + Math.random() * 0.1, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

      source.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      source.start(now);

      // 随机间隔创建下一个掌声
      const nextDelay = 50 + Math.random() * 100;
      setTimeout(createClap, nextDelay);
    };

    createClap();
  }

  // 播放欢呼声
  playCheer() {
    if (!this.soundsEnabled || !this.audioContext) return;

    // 确保音频上下文已恢复
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume().then(() => {
        this._playCheerInternal();
      });
      return;
    }

    this._playCheerInternal();
  }

  _playCheerInternal() {
    if (!this.soundsEnabled || !this.audioContext) return;

    // 欢呼音调序列
    const cheers = [
      { freq: 523, delay: 0, duration: 0.3 },
      { freq: 659, delay: 100, duration: 0.3 },
      { freq: 784, delay: 200, duration: 0.4 },
      { freq: 1047, delay: 400, duration: 0.5 },
      { freq: 1175, delay: 600, duration: 0.4 },
      { freq: 1319, delay: 800, duration: 0.6 },
    ];

    cheers.forEach(cheer => {
      setTimeout(() => {
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();

        osc.type = 'sawtooth';
        osc.frequency.value = cheer.freq;

        gain.gain.setValueAtTime(0.2, this.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + cheer.duration);

        osc.connect(gain);
        gain.connect(this.audioContext.destination);

        osc.start(this.audioContext.currentTime);
        osc.stop(this.audioContext.currentTime + cheer.duration);
      }, cheer.delay);
    });
  }

  // 播放完整的通关庆祝音效（掌声 + 欢呼声）
  playCelebration() {
    // 先播放欢呼声
    this.playCheer();
    // 延迟一点后开始播放掌声
    setTimeout(() => {
      this.playApplause();
    }, 300);
  }

  toggleSounds() {
    this.soundsEnabled = !this.soundsEnabled;
    return this.soundsEnabled;
  }

  isSoundsEnabled() {
    return this.soundsEnabled;
  }
}

window.AudioManager = AudioManager;
