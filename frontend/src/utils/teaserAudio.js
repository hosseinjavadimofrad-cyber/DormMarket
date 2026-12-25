/**
 * موتور صوتی سبک Web Audio API برای تیزر خوابگاه برادران فرهیختگان دانشگاه سمنان:
 * - پخش ریتم الکترونیک-انگیزشی شاد، مدرن و گوش‌نواز (آکورد سینث گرم + بیس نرم + آرپژیو + بیت ملایم)
 * - افکت‌های صوتی کوتاه و تمیز: Whoosh بین سکانس‌ها، Pop/Chime برای صرفه‌جویی و تایید، و Fanfare پایانی
 * - پشتیبانی اختیاری از فایل صوتی واقعی /videos/farhikhtegan-bgm.mp3 در صورت وجود
 * - Fade-out نرم و پاکسازی کامل هنگام Pause، Mute یا بستن مودال
 */

const OPTIONAL_BGM_URL = '/videos/farhikhtegan-bgm.mp3';

// آکوردهای شاد و الهام‌بخش در گام دو ماژور (C - G - Am - F)
const CHORD_PROGRESSION = [
  { bass: 130.81, notes: [261.63, 329.63, 392.0, 493.88], arp: [523.25, 659.25, 783.99, 659.25] }, // Cmaj7
  { bass: 98.0, notes: [246.94, 293.66, 392.0, 493.88], arp: [587.33, 783.99, 987.77, 783.99] }, // G
  { bass: 110.0, notes: [220.0, 261.63, 329.63, 392.0], arp: [523.25, 659.25, 880.0, 659.25] }, // Am7
  { bass: 87.31, notes: [220.0, 261.63, 349.23, 440.0], arp: [523.25, 698.46, 880.0, 783.99] }, // Fmaj7
];

const MASTER_VOLUME = 0.34;
const STEP_MS = 125; // ۱۲۰ BPM (هر ۱۶ام = ۱۲۵ms)

export function createTeaserAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let synthBus = null;
  let noiseBuffer = null;
  let stepTimer = null;
  let stepIdx = 0;
  let isPlaying = false;
  let isMuted = false;
  let customAudioEl = null;
  let hasCustomBgm = false;
  let bgmChecked = false;
  let destroyed = false;

  const ensureContext = () => {
    if (destroyed || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctx) {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.connect(ctx.destination);

      // فیلتر پایین‌گذر گرم برای صدای نرم و مدرن بدون فرکانس‌های تیز
      synthBus = ctx.createBiquadFilter();
      synthBus.type = 'lowpass';
      synthBus.frequency.setValueAtTime(3400, ctx.currentTime);
      synthBus.Q.setValueAtTime(0.7, ctx.currentTime);
      synthBus.connect(masterGain);

      // بافر نویز سفید سبک برای hi-hat و افکت Whoosh
      const sampleRate = ctx.sampleRate;
      noiseBuffer = ctx.createBuffer(1, Math.floor(sampleRate * 0.5), sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const probeOptionalBgm = () => {
    if (bgmChecked || destroyed || typeof fetch === 'undefined') return;
    bgmChecked = true;
    fetch(OPTIONAL_BGM_URL, { method: 'HEAD' })
      .then((res) => {
        if (destroyed) return;
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (res.ok && ct.startsWith('audio/')) {
          hasCustomBgm = true;
          customAudioEl = new Audio(OPTIONAL_BGM_URL);
          customAudioEl.loop = true;
          customAudioEl.volume = isMuted ? 0 : 0.42;
          if (isPlaying) {
            stopSynthScheduler();
            customAudioEl.play().catch(() => {
              hasCustomBgm = false;
              startSynthScheduler();
            });
          }
        }
      })
      .catch(() => {});
  };

  const triggerKick = (time) => {
    if (!ctx || !masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.11);

    gain.gain.setValueAtTime(0.42, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(time);
    osc.stop(time + 0.15);
  };

  const triggerHat = (time, accent = false) => {
    if (!ctx || !noiseBuffer || !masterGain) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6800, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(accent ? 0.08 : 0.045, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + (accent ? 0.065 : 0.04));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(time);
    src.stop(time + 0.07);
  };

  const triggerSoftSnare = (time) => {
    if (!ctx || !noiseBuffer || !masterGain) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, time);
    filter.Q.setValueAtTime(1.1, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(time);
    src.stop(time + 0.12);
  };

  const triggerBass = (freq, time, dur = 0.22) => {
    if (!ctx || !synthBus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.26, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(synthBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  };

  const triggerChordPluck = (notes, time, dur = 0.36) => {
    if (!ctx || !synthBus) return;
    notes.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.062, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc.connect(gain);
      gain.connect(synthBus);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    });
  };

  const triggerArpBell = (freq, time) => {
    if (!ctx || !synthBus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.085, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(gain);
    gain.connect(synthBus);
    osc.start(time);
    osc.stop(time + 0.26);
  };

  const runBeatStep = () => {
    if (!isPlaying || !ctx || ctx.state !== 'running' || hasCustomBgm) return;
    const now = ctx.currentTime + 0.02;
    const barStep = stepIdx % 16; // ۱۶ گام در هر میزان
    const chord = CHORD_PROGRESSION[Math.floor(stepIdx / 16) % CHORD_PROGRESSION.length];

    // ضرب کیک پرانرژی روی ضرب ۱ و ۳ (و سینکوپ ملایم)
    if (barStep === 0 || barStep === 8 || barStep === 10) {
      triggerKick(now);
    }
    // اسنر نرم روی ضرب ۲ و ۴
    if (barStep === 4 || barStep === 12) {
      triggerSoftSnare(now);
    }
    // های‌هت منظم
    if (barStep % 2 === 0) {
      triggerHat(now, barStep % 4 === 2);
    }
    // بیس نرم ریتمیک
    if (barStep === 0 || barStep === 6 || barStep === 8 || barStep === 14) {
      triggerBass(chord.bass, now, barStep === 0 ? 0.32 : 0.2);
    }
    // آکورد سینث شاد با ریتم مدرن
    if (barStep === 0 || barStep === 6 || barStep === 12) {
      triggerChordPluck(chord.notes, now, barStep === 0 ? 0.45 : 0.28);
    }
    // ملودی آرپژیوی درخشان
    if (barStep % 4 === 0) {
      const arpNote = chord.arp[(barStep / 4) % chord.arp.length];
      triggerArpBell(arpNote, now);
    }

    stepIdx += 1;
  };

  const stopSynthScheduler = () => {
    if (stepTimer) {
      clearInterval(stepTimer);
      stepTimer = null;
    }
  };

  const startSynthScheduler = () => {
    stopSynthScheduler();
    if (!isPlaying || hasCustomBgm) return;
    runBeatStep();
    stepTimer = setInterval(runBeatStep, STEP_MS);
  };

  const setVolumeSmooth = (target, fadeSec = 0.16) => {
    if (ctx && masterGain) {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, target), now + fadeSec);
    }
    if (customAudioEl) {
      customAudioEl.volume = target > 0.001 ? 0.42 : 0;
    }
  };

  const start = () => {
    if (destroyed) return;
    try {
      ensureContext();
      probeOptionalBgm();
      isPlaying = true;
      setVolumeSmooth(isMuted ? 0.0001 : MASTER_VOLUME, 0.18);

      if (hasCustomBgm && customAudioEl) {
        customAudioEl.play().catch(() => {
          hasCustomBgm = false;
          startSynthScheduler();
        });
      } else {
        startSynthScheduler();
      }
    } catch {}
  };

  const pause = () => {
    isPlaying = false;
    stopSynthScheduler();
    try {
      setVolumeSmooth(0.0001, 0.15);
      if (customAudioEl) {
        customAudioEl.pause();
      }
    } catch {}
  };

  const restart = () => {
    stepIdx = 0;
    if (customAudioEl) {
      try {
        customAudioEl.currentTime = 0;
      } catch {}
    }
    start();
  };

  const setMuted = (muted) => {
    isMuted = Boolean(muted);
    try {
      if (isPlaying) {
        setVolumeSmooth(isMuted ? 0.0001 : MASTER_VOLUME, 0.12);
      } else if (customAudioEl) {
        customAudioEl.volume = isMuted ? 0 : 0.42;
      }
    } catch {}
  };

  // افکت Whoosh نرم هنگام تغییر سکانس
  const playWhoosh = () => {
    if (destroyed || isMuted) return;
    try {
      const audioCtx = ensureContext();
      if (!audioCtx || !noiseBuffer || !masterGain) return;
      const now = audioCtx.currentTime;
      const src = audioCtx.createBufferSource();
      src.buffer = noiseBuffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.8, now);
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(1900, now + 0.15);
      filter.frequency.exponentialRampToValueAtTime(480, now + 0.32);

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(now);
      src.stop(now + 0.35);
    } catch {}
  };

  // افکت Pop / Chime شاد برای بج صرفه‌جویی و تایید کد تحویل
  const playPopChime = () => {
    if (destroyed || isMuted) return;
    try {
      const audioCtx = ensureContext();
      if (!audioCtx || !masterGain) return;
      const now = audioCtx.currentTime;
      const notes = [659.25, 987.77]; // E5 -> B5
      notes.forEach((freq, idx) => {
        const startAt = now + idx * 0.075;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startAt);

        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.linearRampToValueAtTime(0.24, startAt + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.28);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(startAt);
        osc.stop(startAt + 0.3);
      });
    } catch {}
  };

  // افکت Fanfare پیروزی در سکانس پایانی برند
  const playFanfare = () => {
    if (destroyed || isMuted) return;
    try {
      const audioCtx = ensureContext();
      if (!audioCtx || !masterGain) return;
      const now = audioCtx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 -> E5 -> G5 -> C6
      notes.forEach((freq, idx) => {
        const startAt = now + idx * 0.095;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, startAt);

        const tail = idx === notes.length - 1 ? 0.65 : 0.32;
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.linearRampToValueAtTime(0.22, startAt + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + tail);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(startAt);
        osc.stop(startAt + tail + 0.03);
      });
    } catch {}
  };

  // توقف قطعی و پاکسازی منابع (با Fade-out کوتاه برای حذف تق‌تق صوتی)
  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    isPlaying = false;
    stopSynthScheduler();
    try {
      setVolumeSmooth(0.0001, 0.12);
      if (customAudioEl) {
        customAudioEl.pause();
        customAudioEl.src = '';
        customAudioEl = null;
      }
      const closingCtx = ctx;
      ctx = null;
      masterGain = null;
      synthBus = null;
      if (closingCtx && closingCtx.state !== 'closed') {
        setTimeout(() => {
          closingCtx.close().catch(() => {});
        }, 160);
      }
    } catch {}
  };

  return {
    start,
    pause,
    restart,
    setMuted,
    playWhoosh,
    playPopChime,
    playFanfare,
    destroy,
  };
}
