import { MonsterType } from '../types';

/**
 * HorrorAudioEngine
 * Pure Web Audio API synthesizer for unsettling ambient soundscapes,
 * dynamic footsteps, heartbeats, radio static, whispers, and first-person jumpscares.
 */

class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private masterGain: GainNode | null = null;

  // Sound nodes
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;

  private staticBuffer: AudioBuffer | null = null;
  private staticSource: AudioBufferSourceNode | null = null;
  private staticGain: GainNode | null = null;

  // Spatial Audio Nodes for Shadow Monster Proximity (< 5m)
  private spatialBreathSource: AudioBufferSourceNode | null = null;
  private spatialBreathFilter: BiquadFilterNode | null = null;
  private spatialBreathGain: GainNode | null = null;
  private spatialBreathPanner: StereoPannerNode | PannerNode | null = null;
  private spatialBreathLfo: OscillatorNode | null = null;
  private lastSpatialWhisperTime: number = 0;
  private lastPantTime: number = 0;

  // Speedrun Beatbox & Drum System
  private speedrunBeatAccumulator: number = 0;
  private speedrunStepCount: number = 0;
  private isSpeedrunActive: boolean = false;

  private heartbeatTimer: number | null = null;
  private isHeartbeatRunning: boolean = false;
  private isInitialized: boolean = false;

  // Audio toggles configuration
  private config = {
    drone: true,
    footsteps: true,
    heartbeat: true,
    jumpscares: true,
    entityVoices: true,
    glassCracks: true,
    radioStatic: true,
  };

  public getAudioConfig() {
    return { ...this.config };
  }

  public setAudioConfig(newConfig: Partial<typeof this.config>) {
    this.config = { ...this.config, ...newConfig };
    if (!this.config.drone && this.droneGain) {
      this.droneGain.gain.setValueAtTime(0, this.ctx?.currentTime || 0);
    }
    if (!this.config.radioStatic && this.staticGain) {
      this.staticGain.gain.setValueAtTime(0, this.ctx?.currentTime || 0);
    }
    if (!this.config.entityVoices && this.spatialBreathGain) {
      this.spatialBreathGain.gain.setValueAtTime(0, this.ctx?.currentTime || 0);
    }
  }

  public musicAnalyser: AnalyserNode | null = null;
  public getMusicIntensity(): number {
    if (!this.musicAnalyser || !this.ctx) return 0;
    const data = new Uint8Array(this.musicAnalyser.frequencyBinCount);
    this.musicAnalyser.getByteFrequencyData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i];
    return sum / data.length / 255.0; // 0.0 to 1.0
  }

  public init() {
    if (this.isInitialized && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.8;
      
      this.musicAnalyser = this.ctx.createAnalyser();
      this.musicAnalyser.fftSize = 64;
      this.musicAnalyser.smoothingTimeConstant = 0.8;
      
      this.masterGain.connect(this.musicAnalyser);
      this.musicAnalyser.connect(this.ctx.destination);

      this.createStaticBuffer();
      this.startAmbientDrone();
      this.startRadioStatic();
      this.startSpatialMonsterAudio();
      this.isInitialized = true;
    } catch (e) {
      console.warn('Web Audio API not supported or blocked:', e);
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.8, this.ctx.currentTime);
    }
  }

  // --- AMBIENT DRONE ---
  private startAmbientDrone() {
    if (!this.ctx || !this.masterGain) return;

    try {
      this.droneOsc1 = this.ctx.createOscillator();
      this.droneOsc2 = this.ctx.createOscillator();
      this.droneFilter = this.ctx.createBiquadFilter();
      this.droneGain = this.ctx.createGain();

      this.droneOsc1.type = 'sawtooth';
      this.droneOsc1.frequency.value = 45; // Sub bass

      this.droneOsc2.type = 'sine';
      this.droneOsc2.frequency.value = 47.5; // Slight detune for eerie binaural beat

      this.droneFilter.type = 'lowpass';
      this.droneFilter.frequency.value = 180; // Dark muffled tone

      this.droneGain.gain.value = 0.25;

      this.droneOsc1.connect(this.droneFilter);
      this.droneOsc2.connect(this.droneFilter);
      this.droneFilter.connect(this.droneGain);
      this.droneGain.connect(this.masterGain);

      this.droneOsc1.start();
      this.droneOsc2.start();
    } catch (e) {
      console.warn('Error starting drone:', e);
    }
  }

  // --- RADIO STATIC (MONSTER PROXIMITY) ---
  private createStaticBuffer() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.staticBuffer = buffer;
  }

  private startRadioStatic() {
    if (!this.ctx || !this.staticBuffer || !this.masterGain) return;

    try {
      this.staticSource = this.ctx.createBufferSource();
      this.staticSource.buffer = this.staticBuffer;
      this.staticSource.loop = true;

      const staticFilter = this.ctx.createBiquadFilter();
      staticFilter.type = 'bandpass';
      staticFilter.frequency.value = 1200;
      staticFilter.Q.value = 3.0;

      this.staticGain = this.ctx.createGain();
      this.staticGain.gain.value = 0.0; // Starts silent

      this.staticSource.connect(staticFilter);
      staticFilter.connect(this.staticGain);
      this.staticGain.connect(this.masterGain);

      this.staticSource.start();
    } catch (e) {
      console.warn('Error starting static:', e);
    }
  }

  /**
   * Update radio static noise volume based on proximity to nearest silent shadow
   * @param distance Distance in meters (0 = right on top, 15+ = far)
   */
  public updateMonsterProximity(distance: number) {
    if (!this.ctx || !this.staticGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    if (distance >= 15) {
      this.staticGain.gain.setTargetAtTime(0.001, now, 0.2);
    } else {
      const proximityFactor = Math.pow(1 - distance / 15, 2);
      const targetVol = Math.min(0.5, proximityFactor * 0.5);
      this.staticGain.gain.setTargetAtTime(targetVol, now, 0.1);
    }
  }

  // --- SPATIAL MONSTER BREATHING & WHISPERS (< 5m PROXIMITY) ---
  private startSpatialMonsterAudio() {
    if (!this.ctx || !this.staticBuffer || !this.masterGain) return;

    try {
      this.spatialBreathSource = this.ctx.createBufferSource();
      this.spatialBreathSource.buffer = this.staticBuffer;
      this.spatialBreathSource.loop = true;

      this.spatialBreathFilter = this.ctx.createBiquadFilter();
      this.spatialBreathFilter.type = 'bandpass';
      this.spatialBreathFilter.frequency.value = 450;
      this.spatialBreathFilter.Q.value = 4.0;

      // LFO for rhythmic raspy breathing cycle (0.35 Hz)
      this.spatialBreathLfo = this.ctx.createOscillator();
      this.spatialBreathLfo.type = 'sine';
      this.spatialBreathLfo.frequency.value = 0.35;

      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 250;
      this.spatialBreathLfo.connect(lfoGain);
      lfoGain.connect(this.spatialBreathFilter.frequency);

      this.spatialBreathGain = this.ctx.createGain();
      this.spatialBreathGain.gain.value = 0.0; // Starts silent

      const ctxAny = this.ctx as any;
      if (typeof ctxAny?.createStereoPanner === 'function') {
        this.spatialBreathPanner = ctxAny.createStereoPanner();
      } else if (typeof ctxAny?.createPanner === 'function') {
        this.spatialBreathPanner = ctxAny.createPanner();
      }

      this.spatialBreathSource.connect(this.spatialBreathFilter);
      this.spatialBreathFilter.connect(this.spatialBreathGain);

      if (this.spatialBreathPanner) {
        this.spatialBreathGain.connect(this.spatialBreathPanner as any);
        (this.spatialBreathPanner as any).connect(this.masterGain);
      } else {
        this.spatialBreathGain.connect(this.masterGain);
      }

      this.spatialBreathSource.start();
      this.spatialBreathLfo.start();
    } catch (e) {
      console.warn('Error starting spatial monster audio:', e);
    }
  }

  /**
   * Update spatial whispers and localized breathing based on nearest shadow monster within 5m
   * @param distance Distance in meters (0 = right on top, 5 = threshold)
   * @param pan Stereo panning from -1.0 (full left) to +1.0 (full right)
   /**
   * Update spatial whispers and localized breathing based on nearest shadow monster within 5m
   * @param distance Distance in meters (0 = right on top, 5 = threshold)
   * @param pan Stereo panning from -1.0 (full left) to +1.0 (full right)
   * @param isOccluded Whether the monster is behind walls (muffles high frequencies)
   */
  public updateSpatialMonsterAudio(distance: number, pan: number, isOccluded: boolean = false) {
    if (!this.ctx || !this.spatialBreathGain || this.isMuted || !this.config.entityVoices) return;
    const now = this.ctx.currentTime;

    if (distance > 5.0) {
      // Fade out when beyond 5 meters
      this.spatialBreathGain.gain.setTargetAtTime(0.0001, now, 0.2);
    } else {
      // Within 5 meters: volume increases as distance decreases
      const distFactor = Math.max(0, 1 - distance / 5.0);
      let targetVol = Math.min(0.7, Math.pow(distFactor, 1.1) * 0.65);

      if (isOccluded) {
        targetVol *= 0.35; // Muffled volume reduction
        if (this.spatialBreathFilter) {
          this.spatialBreathFilter.type = 'lowpass';
          this.spatialBreathFilter.frequency.setTargetAtTime(140, now, 0.1); // Muffled heavy low bass
        }
      } else {
        if (this.spatialBreathFilter) {
          this.spatialBreathFilter.type = 'bandpass';
        }
      }

      this.spatialBreathGain.gain.setTargetAtTime(targetVol, now, 0.08);

      // Apply stereo panning based on relative position
      const clampedPan = Math.max(-1.0, Math.min(1.0, pan));
      if (this.spatialBreathPanner) {
        if ('pan' in this.spatialBreathPanner) {
          (this.spatialBreathPanner as StereoPannerNode).pan.setTargetAtTime(clampedPan, now, 0.05);
        } else if ('setPosition' in this.spatialBreathPanner) {
          (this.spatialBreathPanner as PannerNode).setPosition(clampedPan, 0, 1 - Math.abs(clampedPan));
        }
      }
    }
  }

  /**
   * Plays a distinct creature taunt or whispered vocalization based on monster type and aggression level
   * Includes spatial occlusion that muffles sounds from monsters behind walls
   */
  public playCreatureTaunt(
    pan: number,
    baseVol: number,
    monsterType: string,
    aggression: 'low' | 'medium' | 'high',
    isOccluded: boolean = false
  ) {
    if (!this.ctx || !this.masterGain || this.isMuted || !this.config.entityVoices) return;
    const now = this.ctx.currentTime;

    // Define length and rate based on aggression
    let duration = 1.4;
    let volumeMult = 1.0;
    if (aggression === 'low') {
      duration = 2.2;
      volumeMult = 0.65;
    } else if (aggression === 'medium') {
      duration = 1.6;
      volumeMult = 1.1;
    } else {
      duration = 0.95;
      volumeMult = 1.9;
    }

    const overallGain = this.ctx.createGain();
    let finalVol = Math.min(0.85, Math.max(0.12, baseVol * volumeMult));
    if (isOccluded) {
      finalVol *= 0.32; // significantly reduce volume of occluded voices
    }
    overallGain.gain.setValueAtTime(0.001, now);
    overallGain.gain.linearRampToValueAtTime(finalVol, now + 0.15);
    overallGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    // Muffle lowpass occlusion filter
    let finalSourceNode: AudioNode = overallGain;
    if (isOccluded) {
      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(160, now); // extreme muffle filter
      overallGain.connect(lowpass);
      finalSourceNode = lowpass;
    }

    // Setup Panner
    let panner: any;
    const ctxAny = this.ctx as any;
    if (typeof ctxAny?.createStereoPanner === 'function') {
      panner = ctxAny.createStereoPanner();
      panner.pan.setValueAtTime(pan, now);
      finalSourceNode.connect(panner);
      panner.connect(this.masterGain);
    } else {
      finalSourceNode.connect(this.masterGain);
    }

    // 1. Synthesize voice based on aggression
    if (aggression === 'low') {
      // Slow, chilling ghost-wind whisper using static noise + low formant filters
      if (this.staticBuffer) {
        const noiseSrc = this.ctx.createBufferSource();
        noiseSrc.buffer = this.staticBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(320, now);
        filter.frequency.linearRampToValueAtTime(110, now + duration);
        filter.Q.value = 16.0;

        noiseSrc.connect(filter);
        filter.connect(overallGain);
        noiseSrc.start(now);
        noiseSrc.stop(now + duration);
      }

      // Add low breathing hum
      const humOsc = this.ctx.createOscillator();
      humOsc.type = 'sawtooth';
      humOsc.frequency.setValueAtTime(95, now);
      humOsc.frequency.exponentialRampToValueAtTime(55, now + duration);

      const humFilter = this.ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.value = 85;

      humOsc.connect(humFilter);
      humFilter.connect(overallGain);
      humOsc.start(now);
      humOsc.stop(now + duration);

    } else if (aggression === 'medium') {
      // Clicking shadow whispers & sweeping vowel phonemes
      const clickCount = 4 + Math.floor(Math.random() * 3);
      for (let i = 0; i < clickCount; i++) {
        const tStart = now + (i * duration) / clickCount;
        const tLen = 0.09 + Math.random() * 0.11;

        if (this.staticBuffer) {
          const clickSrc = this.ctx.createBufferSource();
          clickSrc.buffer = this.staticBuffer;

          const filter = this.ctx.createBiquadFilter();
          filter.type = 'bandpass';
          const baseFreq = i % 2 === 0 ? 2900 : 1600;
          filter.frequency.setValueAtTime(baseFreq, tStart);
          filter.frequency.exponentialRampToValueAtTime(baseFreq * 0.35, tStart + tLen);
          filter.Q.value = 16.0;

          const clickGain = this.ctx.createGain();
          clickGain.gain.setValueAtTime(0.001, tStart);
          clickGain.gain.linearRampToValueAtTime(0.65, tStart + 0.02);
          clickGain.gain.exponentialRampToValueAtTime(0.001, tStart + tLen);

          clickSrc.connect(filter);
          filter.connect(clickGain);
          clickGain.connect(overallGain);

          clickSrc.start(tStart);
          clickSrc.stop(tStart + tLen);
        }
      }

      // Voice harmonic carrier sweeping
      const carrier = this.ctx.createOscillator();
      carrier.type = 'triangle';
      carrier.frequency.setValueAtTime(240, now);
      carrier.frequency.linearRampToValueAtTime(120, now + duration);

      const voiceFilter = this.ctx.createBiquadFilter();
      voiceFilter.type = 'bandpass';
      voiceFilter.frequency.setValueAtTime(1050, now);
      voiceFilter.frequency.exponentialRampToValueAtTime(600, now + duration);
      voiceFilter.Q.value = 9.0;

      carrier.connect(voiceFilter);
      voiceFilter.connect(overallGain);

      carrier.start(now);
      carrier.stop(now + duration);

    } else {
      // High aggression: Distorted, shivering, high-frequency demon ring-mod/screech
      const carrier = this.ctx.createOscillator();
      const modulator = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();

      carrier.type = 'sawtooth';
      modulator.type = 'sine';

      const baseFreq = 190 + Math.random() * 110;
      carrier.frequency.setValueAtTime(baseFreq, now);
      carrier.frequency.linearRampToValueAtTime(baseFreq * 1.6, now + duration);

      modulator.frequency.setValueAtTime(75, now);
      modulator.frequency.linearRampToValueAtTime(135, now + duration);

      modGain.gain.setValueAtTime(420, now);
      modGain.gain.linearRampToValueAtTime(920, now + duration);

      modulator.connect(modGain);
      modGain.connect(carrier.frequency);

      const highPass = this.ctx.createBiquadFilter();
      highPass.type = 'highpass';
      highPass.frequency.value = 170;

      const voiceFilter = this.ctx.createBiquadFilter();
      voiceFilter.type = 'bandpass';
      voiceFilter.frequency.setValueAtTime(1550, now);
      voiceFilter.frequency.exponentialRampToValueAtTime(2550, now + duration);
      voiceFilter.Q.value = 11.0;

      // Noise rasp overlay
      if (this.staticBuffer) {
        const noiseSrc = this.ctx.createBufferSource();
        noiseSrc.buffer = this.staticBuffer;

        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.value = 3900;
        noiseFilter.Q.value = 1.4;

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.25, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noiseSrc.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(overallGain);

        noiseSrc.start(now);
        noiseSrc.stop(now + duration);
      }

      carrier.connect(highPass);
      highPass.connect(voiceFilter);
      voiceFilter.connect(overallGain);

      carrier.start(now);
      modulator.start(now);

      carrier.stop(now + duration);
      modulator.stop(now + duration);
    }
  }

  /**
   * Plays a single localized eerie whisper burst panned to the monster position
   */
  public playSpatialWhisper(pan: number, baseVol: number) {
    if (!this.ctx || !this.masterGain || this.isMuted || !this.config.entityVoices || !this.staticBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    src.buffer = this.staticBuffer;
    filter.type = 'bandpass';

    const formantFreqs = [420, 780, 1150, 1550, 2100];
    const startFreq = formantFreqs[Math.floor(Math.random() * formantFreqs.length)];
    const endFreq = startFreq * (0.45 + Math.random() * 0.4);

    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.linearRampToValueAtTime(endFreq, now + 0.85);
    filter.Q.value = 6.0 + Math.random() * 4.0;

    const whisperVol = Math.min(0.65, Math.max(0.12, baseVol * 1.25));
    gain.gain.setValueAtTime(whisperVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    src.connect(filter);
    filter.connect(gain);

    const ctxAny = this.ctx as any;
    if (typeof ctxAny?.createStereoPanner === 'function') {
      const panner = ctxAny.createStereoPanner();
      panner.pan.setValueAtTime(pan, now);
      gain.connect(panner);
      panner.connect(this.masterGain);
    } else {
      gain.connect(this.masterGain);
    }

    src.start(now);
    src.stop(now + 0.85);
  }

  /**
   * Modulates ambient drone filter and pitch based on sanity and floor darkness
   */
  public updateSanityAmbience(sanity: number, darkness: number) {
    if (!this.ctx || !this.droneFilter || !this.droneGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const filterFreq = 120 + (100 - sanity) * 3 + darkness * 100;
    this.droneFilter.frequency.setTargetAtTime(filterFreq, now, 0.5);

    const gainVal = 0.15 + (100 - sanity) * 0.002;
    this.droneGain.gain.setTargetAtTime(gainVal, now, 0.5);
  }

  // --- HEARTBEAT SYNTHESIZER ---
  public startHeartbeat(bpmGetter: () => number) {
    if (this.isHeartbeatRunning) return;
    this.isHeartbeatRunning = true;

    const playBeat = () => {
      if (!this.isHeartbeatRunning) return;
      const bpm = bpmGetter();
      if (bpm > 50) {
        this.playHeartThump();
      }
      const interval = (60 / Math.max(50, bpm)) * 1000;
      this.heartbeatTimer = window.setTimeout(playBeat, interval);
    };

    playBeat();
  }

  public stopHeartbeat() {
    this.isHeartbeatRunning = false;
    if (this.heartbeatTimer) {
      clearTimeout(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private playHeartThump() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const playSubThump = (timeOffset: number, freq: number, duration: number, vol: number) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + timeOffset);
      osc.frequency.exponentialRampToValueAtTime(15, now + timeOffset + duration);

      gain.gain.setValueAtTime(vol, now + timeOffset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + timeOffset + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now + timeOffset);
      osc.stop(now + timeOffset + duration);
    };

    playSubThump(0, 70, 0.12, 0.5);
    playSubThump(0.12, 60, 0.1, 0.35);
  }

  // --- DYNAMIC FOOTSTEP SOUND SYSTEM (Material-Specific) ---
  public playFootstep(
    surface: 'concrete' | 'metal' | 'wood' | 'dirt' | 'tile' | 'carpet' = 'concrete',
    isSprinting: boolean = false,
    isCrouching: boolean = false
  ) {
    if (!this.ctx || !this.masterGain || this.isMuted || !this.config.footsteps || !this.staticBuffer) return;
    const now = this.ctx.currentTime;

    const stepSource = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    stepSource.buffer = this.staticBuffer;

    let baseFreq = 220;
    let baseVol = 0.15;
    let filterType: BiquadFilterType = 'lowpass';
    let duration = 0.08;

    if (surface === 'carpet') {
      // Soft Plush Carpet Muffled Step
      filterType = 'lowpass';
      baseFreq = 120 + (Math.random() - 0.5) * 35;
      filter.Q.value = 0.8;
      baseVol = 0.12;
      duration = 0.13;
    } else if (surface === 'metal') {
      // Metallic Clank & Spring Ringing
      filterType = 'bandpass';
      baseFreq = 950 + (Math.random() - 0.5) * 300;
      filter.Q.value = 6.0;
      baseVol = 0.22;
      duration = 0.11;

      // Secondary metal resonance oscillation
      const ringOsc = this.ctx.createOscillator();
      const ringGain = this.ctx.createGain();
      ringOsc.type = 'sine';
      ringOsc.frequency.setValueAtTime(1400 + Math.random() * 400, now);
      ringGain.gain.setValueAtTime(0.08, now);
      ringGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      ringOsc.connect(ringGain);
      ringGain.connect(this.masterGain);
      ringOsc.start(now);
      ringOsc.stop(now + 0.15);
    } else if (surface === 'wood') {
      // Hollow Creaking Wood Thud
      filterType = 'bandpass';
      baseFreq = 320 + (Math.random() - 0.5) * 100;
      filter.Q.value = 2.5;
      baseVol = 0.20;
      duration = 0.12;

      // Wood creak pitch drop
      const creakOsc = this.ctx.createOscillator();
      const creakGain = this.ctx.createGain();
      creakOsc.type = 'triangle';
      creakOsc.frequency.setValueAtTime(220 + Math.random() * 80, now);
      creakOsc.frequency.linearRampToValueAtTime(140, now + 0.1);
      creakGain.gain.setValueAtTime(0.09, now);
      creakGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      creakOsc.connect(creakGain);
      creakGain.connect(this.masterGain);
      creakOsc.start(now);
      creakOsc.stop(now + 0.12);
    } else if (surface === 'tile') {
      // High-frequency Eco Echo Tile Click
      filterType = 'highpass';
      baseFreq = 1400 + (Math.random() - 0.5) * 400;
      baseVol = 0.16;
      duration = 0.06;
    } else if (surface === 'dirt') {
      // Soft Gravel Crunch
      filterType = 'lowpass';
      baseFreq = 180 + (Math.random() - 0.5) * 90;
      baseVol = 0.19;
      duration = 0.13;
    } else {
      // Solid Concrete Thud
      filterType = 'lowpass';
      baseFreq = 230 + (Math.random() - 0.5) * 70;
      baseVol = 0.17;
      duration = 0.09;
    }

    if (isSprinting) {
      baseVol *= 1.6;
      baseFreq *= 1.25;
      duration *= 0.8;
    } else if (isCrouching) {
      baseVol *= 0.35;
      baseFreq *= 0.75;
      duration *= 1.4;
    }

    filter.type = filterType;
    filter.frequency.setValueAtTime(baseFreq, now);

    gain.gain.setValueAtTime(baseVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    stepSource.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    stepSource.start(now);
    stepSource.stop(now + duration);
  }

  public playExhaustedGasp(stamina: number) {
    if (!this.ctx || !this.masterGain || this.isMuted || !this.staticBuffer) return;
    const now = this.ctx.currentTime;
    if (now - this.lastPantTime < 1.3) return;
    this.lastPantTime = now;

    const duration = 0.45;
    
    // Inhale
    const inhale = this.ctx.createBufferSource();
    const inhaleFilter = this.ctx.createBiquadFilter();
    const inhaleGain = this.ctx.createGain();
    
    inhale.buffer = this.staticBuffer;
    inhaleFilter.type = 'bandpass';
    inhaleFilter.frequency.setValueAtTime(550, now);
    inhaleFilter.frequency.exponentialRampToValueAtTime(950, now + duration);
    inhaleFilter.Q.value = 2.2;
    
    const vol = 0.28 * (1 - stamina / 100);
    inhaleGain.gain.setValueAtTime(vol, now);
    inhaleGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    
    inhale.connect(inhaleFilter);
    inhaleFilter.connect(inhaleGain);
    inhaleGain.connect(this.masterGain);
    
    inhale.start(now);
    inhale.stop(now + duration);

    // Exhale after inhale
    setTimeout(() => {
      if (!this.ctx || !this.masterGain || this.isMuted || !this.staticBuffer) return;
      const exnow = this.ctx.currentTime;
      const exhale = this.ctx.createBufferSource();
      const exhaleFilter = this.ctx.createBiquadFilter();
      const exhaleGain = this.ctx.createGain();
      
      exhale.buffer = this.staticBuffer;
      exhaleFilter.type = 'bandpass';
      exhaleFilter.frequency.setValueAtTime(950, exnow);
      exhaleFilter.frequency.exponentialRampToValueAtTime(380, exnow + duration);
      exhaleFilter.Q.value = 1.6;
      
      exhaleGain.gain.setValueAtTime(vol * 1.3, exnow);
      exhaleGain.gain.exponentialRampToValueAtTime(0.001, exnow + duration);
      
      exhale.connect(exhaleFilter);
      exhaleFilter.connect(exhaleGain);
      exhaleGain.connect(this.masterGain);
      
      exhale.start(exnow);
      exhale.stop(exnow + duration);
    }, duration * 1000);
  }

  // --- FLASHLIGHT FLICKER BUZZ ---
  public playFlashlightFlicker() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120 + Math.random() * 80, now);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.04);
  }

  // --- MONSTER WARNING GROWL & ROAR (FM Synthesized Guttural Roars) ---
  public playMonsterWarningGrowl() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Carrier Oscillator (Sub-Guttural growl)
    const carrier = this.ctx.createOscillator();
    const modulator = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const growlFilter = this.ctx.createBiquadFilter();
    const growlGain = this.ctx.createGain();

    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(65, now);
    carrier.frequency.linearRampToValueAtTime(28, now + 1.2);

    // FM Frequency Modulator for harsh throat texture
    modulator.type = 'square';
    modulator.frequency.setValueAtTime(38, now);
    modGain.gain.setValueAtTime(160, now);

    modulator.connect(carrier.frequency);

    growlFilter.type = 'lowpass';
    growlFilter.frequency.setValueAtTime(280, now);
    growlFilter.frequency.linearRampToValueAtTime(90, now + 1.2);

    growlGain.gain.setValueAtTime(0.65, now);
    growlGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    carrier.connect(growlFilter);
    growlFilter.connect(growlGain);
    growlGain.connect(this.masterGain);

    carrier.start(now);
    modulator.start(now);
    carrier.stop(now + 1.2);
    modulator.stop(now + 1.2);

    // Artistic Rework: Creepy insectoid twitch clicks / bone clicks layered on top!
    const clickCount = 4 + Math.floor(Math.random() * 5);
    for (let i = 0; i < clickCount; i++) {
      const clickTime = now + (i * 0.15) + (Math.random() * 0.08);
      const clickOsc = this.ctx.createOscillator();
      const clickGain = this.ctx.createGain();
      const clickFilter = this.ctx.createBiquadFilter();

      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(1800 - (i * 150), clickTime);
      clickOsc.frequency.exponentialRampToValueAtTime(100, clickTime + 0.04);

      clickFilter.type = 'bandpass';
      clickFilter.frequency.setValueAtTime(1200, clickTime);
      clickFilter.Q.value = 5.0;

      clickGain.gain.setValueAtTime(0.24, clickTime);
      clickGain.gain.exponentialRampToValueAtTime(0.001, clickTime + 0.04);

      clickOsc.connect(clickFilter);
      clickFilter.connect(clickGain);
      clickGain.connect(this.masterGain);

      clickOsc.start(clickTime);
      clickOsc.stop(clickTime + 0.04);
    }
  }

  public playMonsterRoar() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Multi-layered Demonic Roar (Visceral FM + Noise Rasps)
    const carrier = this.ctx.createOscillator();
    const modulator = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const mainGain = this.ctx.createGain();

    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(180, now);
    carrier.frequency.exponentialRampToValueAtTime(45, now + 1.4);

    modulator.type = 'sawtooth';
    modulator.frequency.setValueAtTime(85, now);
    modGain.gain.setValueAtTime(250, now);
    modulator.connect(carrier.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 1.4);

    mainGain.gain.setValueAtTime(0.85, now);
    mainGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    carrier.connect(filter);
    filter.connect(mainGain);
    mainGain.connect(this.masterGain);

    carrier.start(now);
    modulator.start(now);
    carrier.stop(now + 1.4);
    modulator.stop(now + 1.4);

    // Artistic Rework: A secondary piercing banshee screech layer
    const screech = this.ctx.createOscillator();
    const screechFilter = this.ctx.createBiquadFilter();
    const screechGain = this.ctx.createGain();

    screech.type = 'sawtooth';
    screech.frequency.setValueAtTime(1200, now);
    screech.frequency.exponentialRampToValueAtTime(350, now + 0.8);

    screechFilter.type = 'bandpass';
    screechFilter.frequency.setValueAtTime(1600, now);
    screechFilter.Q.value = 3.0;

    screechGain.gain.setValueAtTime(0.3, now);
    screechGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

    screech.connect(screechFilter);
    screechFilter.connect(screechGain);
    screechGain.connect(this.masterGain);

    screech.start(now);
    screech.stop(now + 0.8);

    // Visceral Noise Gasp
    if (this.staticBuffer) {
      const gasp = this.ctx.createBufferSource();
      const gaspFilter = this.ctx.createBiquadFilter();
      const gaspGain = this.ctx.createGain();

      gasp.buffer = this.staticBuffer;
      gaspFilter.type = 'bandpass';
      gaspFilter.frequency.setValueAtTime(1400, now);
      gaspFilter.frequency.exponentialRampToValueAtTime(280, now + 1.0);
      gaspFilter.Q.value = 2.5;

      gaspGain.gain.setValueAtTime(0.7, now);
      gaspGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

      gasp.connect(gaspFilter);
      gaspFilter.connect(gaspGain);
      gaspGain.connect(this.masterGain);

      gasp.start(now);
      gasp.stop(now + 1.0);
    }
  }

  // --- MONSTER SPOTTED SNARL & STRIKE ATTACK AUDIO ---
  public playSpottedSnarl() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Sudden screeching snarl with pitch vibrato
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(950, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.45);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(40, now); // 40Hz violent throat tremolo
    lfoGain.gain.setValueAtTime(120, now);
    lfo.connect(osc.frequency);

    filter.type = 'highpass';
    filter.frequency.setValueAtTime(500, now);

    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.45);
    lfo.stop(now + 0.45);
  }

  public playMonsterStrike() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // 1. Heavy Flesh Impact Thud Sub-Bass
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(180, now);
    subOsc.frequency.exponentialRampToValueAtTime(22, now + 0.35);
    subGain.gain.setValueAtTime(0.9, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(now);
    subOsc.stop(now + 0.35);

    // 2. Bone Crunch Snap & Claw Slash Noise
    if (this.staticBuffer) {
      const slash = this.ctx.createBufferSource();
      const slashFilter = this.ctx.createBiquadFilter();
      const slashGain = this.ctx.createGain();

      slash.buffer = this.staticBuffer;
      slashFilter.type = 'bandpass';
      slashFilter.frequency.setValueAtTime(2800, now);
      slashFilter.Q.value = 3.0;

      slashGain.gain.setValueAtTime(0.95, now);
      slashGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      slash.connect(slashFilter);
      slashFilter.connect(slashGain);
      slashGain.connect(this.masterGain);

      slash.start(now);
      slash.stop(now + 0.25);
    }
  }

  public playGlassShatter() {
    if (!this.ctx || !this.masterGain || this.isMuted || !this.config.glassCracks) return;
    const now = this.ctx.currentTime;

    // 1. Initial High-Frequency Metallic Glass Crack Transient Snap
    if (this.staticBuffer) {
      const snapSource = this.ctx.createBufferSource();
      const snapFilter = this.ctx.createBiquadFilter();
      const snapGain = this.ctx.createGain();

      snapSource.buffer = this.staticBuffer;
      snapFilter.type = 'highpass';
      snapFilter.frequency.setValueAtTime(3500, now);

      snapGain.gain.setValueAtTime(0.9, now);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      snapSource.connect(snapFilter);
      snapFilter.connect(snapGain);
      snapGain.connect(this.masterGain);

      snapSource.start(now);
      snapSource.stop(now + 0.15);
    }

    // 2. Multi-pitch High Glass Tinkle Chords
    [4800, 3900, 3100, 2600, 1900, 1400].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const delay = now + idx * 0.025;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.4, delay + 0.35);

      gain.gain.setValueAtTime(0.7, delay);
      gain.gain.exponentialRampToValueAtTime(0.001, delay + 0.35);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(delay);
      osc.stop(delay + 0.35);
    });
  }

  public playEvilLaugh() {
    if (!this.ctx || !this.masterGain || this.isMuted || !this.config.entityVoices) return;
    const now = this.ctx.currentTime;

    // Echoing sinister laugh cadence
    const notes = [160, 140, 120, 100, 80];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const startTime = now + i * 0.15;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.frequency.linearRampToValueAtTime(freq * 0.8, startTime + 0.12);

      gain.gain.setValueAtTime(0.6, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.14);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(startTime);
      osc.stop(startTime + 0.15);
    });
  }

  public playGiggle() {
    if (!this.ctx || !this.masterGain || this.isMuted || !this.config.entityVoices) return;
    const now = this.ctx.currentTime;

    // High pitched creepy distorted giggle
    const pitches = [700, 850, 650, 900, 750, 950];
    pitches.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const startTime = now + i * 0.08;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.2, startTime + 0.06);

      gain.gain.setValueAtTime(0.4, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.07);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(startTime);
      osc.stop(startTime + 0.08);
    });
  }

  public playSlimeSquelch() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Wet low frequency squelch sound
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(60, now + 0.25);

    gain.gain.setValueAtTime(0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playMonsterScreech() {
    this.playJumpscareStinger();
  }

  public playItemPickup() {
    this.playItemInteract();
  }

  public playGlassCrack() {
    this.playGlassShatter();
  }

  public playJumpscareStinger() {
    if (!this.ctx || !this.masterGain || this.isMuted || !this.config.jumpscares) return;
    const now = this.ctx.currentTime;

    // 1. High Screech Tritone Dissonance (E5 + F5 + Bb5)
    const freqs = [659.25, 698.46, 932.33];
    freqs.forEach((f) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 2.8, now + 0.15);
      osc.frequency.exponentialRampToValueAtTime(110, now + 1.2);

      gain.gain.setValueAtTime(0.6, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 1.2);
    });

    // 2. Heavy Distorted Metal Impact / Crash Burst
    if (this.staticBuffer) {
      const crashSource = this.ctx.createBufferSource();
      const crashGain = this.ctx.createGain();
      const crashFilter = this.ctx.createBiquadFilter();

      crashSource.buffer = this.staticBuffer;
      crashFilter.type = 'bandpass';
      crashFilter.frequency.setValueAtTime(2200, now);
      crashFilter.Q.value = 1.5;

      crashGain.gain.setValueAtTime(0.9, now);
      crashGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

      crashSource.connect(crashFilter);
      crashFilter.connect(crashGain);
      crashGain.connect(this.masterGain);

      crashSource.start(now);
      crashSource.stop(now + 1.0);
    }

    // 3. Deep Sub-Bass Rumble Drop
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();

    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(180, now);
    subOsc.frequency.exponentialRampToValueAtTime(22, now + 1.4);

    subGain.gain.setValueAtTime(1.0, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    subOsc.connect(subGain);
    subGain.connect(this.masterGain);

    subOsc.start(now);
    subOsc.stop(now + 1.4);
  }

  // --- ITEM INTERACTIONS ---
  public playFlashlightClick() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.03);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.03);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.03);
  }

  public playAuraWard() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.4);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.5);
  }

  public playNoteOpen() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    if (this.staticBuffer) {
      const src = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      src.buffer = this.staticBuffer;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(600, now);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      src.start(now);
      src.stop(now + 0.12);
    }
  }

  // --- NEW HORROR AUDIO SYNTHESIZERS & PUZZLE AUDIO ---
  public playDistortedScream() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Dual Frequency Modulated Screech
    const carrier = this.ctx.createOscillator();
    const modulator = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(880, now);
    carrier.frequency.exponentialRampToValueAtTime(2200, now + 0.2);
    carrier.frequency.exponentialRampToValueAtTime(140, now + 0.8);

    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(45, now);
    modGain.gain.setValueAtTime(300, now);

    modulator.connect(carrier.frequency);

    gain.gain.setValueAtTime(0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    carrier.connect(gain);
    gain.connect(this.masterGain);

    modulator.start(now);
    carrier.start(now);
    modulator.stop(now + 0.85);
    carrier.stop(now + 0.85);
  }

  public playDoorLocked() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Heavy Metal Rattle & Locked Handle Clack
    [0, 0.08, 0.16].forEach((delay) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + delay;

      osc.type = 'square';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.05);

      gain.gain.setValueAtTime(0.6, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.05);
    });
  }

  public playCreakyDoor() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Friction FM grinding sound for stone or heavy metal door unsealing
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.linearRampToValueAtTime(180, now + 0.6);

    lfo.type = 'square';
    lfo.frequency.setValueAtTime(18, now);
    lfoGain.gain.setValueAtTime(35, now);

    lfo.connect(osc.frequency);

    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.7);

    osc.connect(gain);
    gain.connect(this.masterGain);

    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.7);
    osc.stop(now + 0.7);
  }

  public playBinaryGlitchHorror() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Rapid 8-bit digital corruption bursts
    for (let i = 0; i < 8; i++) {
      if (!this.ctx) return;
      const t = now + i * 0.04;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      const freq = 150 + Math.random() * 2400;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.035);
    }
  }

  public playEerieWhisper() {
    if (!this.ctx || !this.masterGain || this.isMuted || !this.config.entityVoices) return;
    const now = this.ctx.currentTime;

    if (this.staticBuffer) {
      const src = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      src.buffer = this.staticBuffer;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.linearRampToValueAtTime(300, now + 0.9);
      filter.Q.value = 8.0;

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      src.start(now);
      src.stop(now + 0.9);
    }
  }

  public playPuzzleSolvedChime() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Harmonious ancient temple chord (E4, G#4, B4, E5)
    [329.63, 415.30, 493.88, 659.25].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const delay = now + idx * 0.08;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, delay);

      gain.gain.setValueAtTime(0.4, delay);
      gain.gain.exponentialRampToValueAtTime(0.001, delay + 0.9);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(delay);
      osc.stop(delay + 0.9);
    });
  }

  public playPuzzleFailedBuzz() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Dissonant dual saw buzz
    [110, 116.54].forEach((freq) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.4);
    });
  }

  public playItemInteract() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playQuestComplete() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);

      gain.gain.setValueAtTime(0.2, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.1 + 0.3);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.3);
    });
  }

  public playElevatorArrive() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.setValueAtTime(400, now + 0.3);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.6);
  }

  public playShotgunBlast() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // 1. Heavy Explosive Noise Burst
    if (this.staticBuffer) {
      const src = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      src.buffer = this.staticBuffer;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2500, now);
      filter.frequency.exponentialRampToValueAtTime(120, now + 0.4);

      gain.gain.setValueAtTime(1.0, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      src.start(now);
      src.stop(now + 0.45);
    }

    // 2. Sub-Bass Thud Impact
    const osc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.35);

    subGain.gain.setValueAtTime(0.9, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(subGain);
    subGain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.35);

    // 3. Metallic Shell Rack / Eject Click
    setTimeout(() => {
      if (!this.ctx || !this.masterGain) return;
      const t = this.ctx.currentTime;
      const clickOsc = this.ctx.createOscillator();
      const clickGain = this.ctx.createGain();
      clickOsc.type = 'square';
      clickOsc.frequency.setValueAtTime(1200, t);
      clickOsc.frequency.exponentialRampToValueAtTime(300, t + 0.08);

      clickGain.gain.setValueAtTime(0.3, t);
      clickGain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);

      clickOsc.connect(clickGain);
      clickGain.connect(this.masterGain);

      clickOsc.start(t);
      clickOsc.stop(t + 0.08);
    }, 400);
  }

  public playButtonClick() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.05);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  private danceMusicInterval: number | null = null;
  private danceMusicStep: number = 0;

  private identityCrisisInterval: number | null = null;
  private identityCrisisStep: number = 0;

  public playIdentityCrisisSong() {
    this.init();
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    this.stopIdentityCrisisSong();
    
    this.identityCrisisStep = 0;
    const bpm = 160;
    const stepDurationMs = (60 / bpm / 4) * 1000;
    
    this.identityCrisisInterval = window.setInterval(() => {
       if (!this.ctx || this.isMuted) return;
       const now = this.ctx.currentTime;
       const step = this.identityCrisisStep % 32;

       if (step % 4 === 0) {
          const kick = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          kick.frequency.setValueAtTime(150, now);
          kick.frequency.exponentialRampToValueAtTime(30, now + 0.1);
          gain.gain.setValueAtTime(0.7, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
          kick.connect(gain);
          gain.connect(this.masterGain!);
          kick.start(now);
          kick.stop(now + 0.1);
       }
       
       const notes = [45, 45, 48, 55, 45, 45, 48, 41];
       const note = notes[Math.floor(step / 4) % notes.length];
       const bass = this.ctx.createOscillator();
       const bassGain = this.ctx.createGain();
       bass.type = 'sawtooth';
       bass.frequency.setValueAtTime(note, now);
       bassGain.gain.setValueAtTime(0.3, now);
       bassGain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
       bass.connect(bassGain);
       bassGain.connect(this.masterGain!);
       bass.start(now);
       bass.stop(now + 0.15);
       
       this.identityCrisisStep++;
    }, stepDurationMs);
  }

  public stopIdentityCrisisSong() {
    if (this.identityCrisisInterval) {
      clearInterval(this.identityCrisisInterval);
      this.identityCrisisInterval = null;
    }
  }

  // --- ENTITY-SPECIFIC DANCE & CHASE AUDIO ENGINE ---
  private chaseBeatAccumulator: number = 0;
  private chaseStepCount: number = 0;
  private currentChaseMonsterType: MonsterType | null = null;

  public playDanceTrack(track: 'DISCO' | 'SYNTHWAVE' | 'TRAP', leadEntity?: MonsterType) {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.stopFunkyDiscoMusic();

    this.danceMusicStep = 0;
    const activeEntity = leadEntity || 'SILENT_LURKER';

    if (track === 'DISCO') {
      const bpm = 124;
      const stepDuration = 60 / bpm / 4;
      const bassNotes = [36, 36, 48, 36, 41, 43, 36, 46, 36, 36, 48, 36, 43, 41, 38, 41];

      this.danceMusicInterval = window.setInterval(() => {
        if (!this.ctx || this.isMuted) return;
        const now = this.ctx.currentTime;
        const step = this.danceMusicStep % 16;

        // Base Four-on-the-Floor Kick
        if (step % 4 === 0) {
          const kickOsc = this.ctx.createOscillator();
          const kickGain = this.ctx.createGain();
          kickOsc.frequency.setValueAtTime(150, now);
          kickOsc.frequency.exponentialRampToValueAtTime(30, now + 0.12);
          kickGain.gain.setValueAtTime(0.85, now);
          kickGain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
          kickOsc.connect(kickGain);
          kickGain.connect(this.masterGain);
          kickOsc.start(now);
          kickOsc.stop(now + 0.14);
        }

        // Snare / Rimshot
        if (step === 4 || step === 12) {
          const snareNoise = this.ctx.createBufferSource();
          const bufferSize = Math.floor(this.ctx.sampleRate * 0.1);
          const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
          snareNoise.buffer = buffer;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.value = activeEntity === 'VOID_CRAWLER' ? 2400 : 900;
          const snareGain = this.ctx.createGain();
          snareGain.gain.setValueAtTime(0.55, now);
          snareGain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
          snareNoise.connect(filter);
          filter.connect(snareGain);
          snareGain.connect(this.masterGain);
          snareNoise.start(now);
        }

        // Hi-Hat
        if (step % 2 === 1) {
          const hatOsc = this.ctx.createOscillator();
          const hatGain = this.ctx.createGain();
          hatOsc.type = activeEntity === 'VOID_CRAWLER' ? 'sawtooth' : 'square';
          hatOsc.frequency.setValueAtTime(8500, now);
          hatGain.gain.setValueAtTime(step % 4 === 2 ? 0.25 : 0.12, now);
          hatGain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);
          hatOsc.connect(hatGain);
          hatGain.connect(this.masterGain);
          hatOsc.start(now);
          hatOsc.stop(now + 0.04);
        }

        // ENTITY-SPECIFIC DANCE INSTRUMENT SOUND ENGINE
        const note = bassNotes[step];
        const freq = 440 * Math.pow(2, (note - 69) / 12);

        if (activeEntity === 'BLIND_STALKER') {
          // 1. ACOUSTIC WOODBLOCKS & ACOUSTIC GUITAR STRING PLUCKS
          const woodOsc = this.ctx.createOscillator();
          const woodGain = this.ctx.createGain();
          woodOsc.type = 'sine';
          woodOsc.frequency.setValueAtTime(freq * 3.0, now);
          woodGain.gain.setValueAtTime(0.5, now);
          woodGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
          woodOsc.connect(woodGain);
          woodGain.connect(this.masterGain);
          woodOsc.start(now);
          woodOsc.stop(now + 0.05);

          if (step % 4 === 2) {
            [60, 64, 67].forEach((pNote) => {
              const pFreq = 440 * Math.pow(2, (pNote - 69) / 12);
              const pOsc = this.ctx!.createOscillator();
              const pGain = this.ctx!.createGain();
              pOsc.type = 'triangle';
              pOsc.frequency.setValueAtTime(pFreq, now);
              pGain.gain.setValueAtTime(0.2, now);
              pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
              pOsc.connect(pGain);
              pGain.connect(this.masterGain!);
              pOsc.start(now);
              pOsc.stop(now + 0.2);
            });
          }
        } else if (activeEntity === 'DREAD_LURKER' || activeEntity === 'APEX_NIGHTMARE') {
          // 2. GOTHIC PIPE ORGAN & SUB-BASS PIPES
          [freq, freq * 2, freq * 3].forEach((oFreq, idx) => {
            if (!this.ctx || !this.masterGain) return;
            const organOsc = this.ctx.createOscillator();
            const organGain = this.ctx.createGain();
            organOsc.type = idx === 0 ? 'sine' : 'sawtooth';
            organOsc.frequency.setValueAtTime(oFreq, now);
            organGain.gain.setValueAtTime(0.3 / (idx + 1), now);
            organGain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
            organOsc.connect(organGain);
            organGain.connect(this.masterGain);
            organOsc.start(now);
            organOsc.stop(now + 0.22);
          });
        } else if (activeEntity === 'SIGHTLESS_SCREAMER' || activeEntity === 'BLOOD_SIREN' || activeEntity === 'NIGHTMARE_BANSHEE' || activeEntity === 'PULSE_BANSHEE') {
          // 3. SCREAMING HIGH-PITCH SAW SYNTH & BRASS STABS
          const brassOsc = this.ctx.createOscillator();
          const brassFilter = this.ctx.createBiquadFilter();
          const brassGain = this.ctx.createGain();
          brassOsc.type = 'sawtooth';
          brassOsc.frequency.setValueAtTime(freq * 2.0, now);
          brassFilter.type = 'lowpass';
          brassFilter.frequency.setValueAtTime(3200, now);
          brassFilter.frequency.exponentialRampToValueAtTime(400, now + 0.18);
          brassGain.gain.setValueAtTime(0.4, now);
          brassGain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
          brassOsc.connect(brassFilter);
          brassFilter.connect(brassGain);
          brassGain.connect(this.masterGain);
          brassOsc.start(now);
          brassOsc.stop(now + 0.18);
        } else if (activeEntity === 'VOID_CRAWLER' || activeEntity === 'CRAWLING_WRAITH') {
          // 4. GLITCHED 8-BIT CHIP SYNTH ARPEGGIATOR & DIGITAL BIT-CRUSH
          const chipOsc = this.ctx.createOscillator();
          const chipGain = this.ctx.createGain();
          chipOsc.type = 'square';
          chipOsc.frequency.setValueAtTime(freq * 2.5, now);
          chipGain.gain.setValueAtTime(0.25, now);
          chipGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
          chipOsc.connect(chipGain);
          chipGain.connect(this.masterGain);
          chipOsc.start(now);
          chipOsc.stop(now + 0.07);
        } else if (activeEntity === 'PHANTOM_COLLECTOR' || activeEntity === 'SOUL_REAPER') {
          // 5. FUNK ELECTRIC RHODES PIANO & WAH STABS
          const rhodesOsc = this.ctx.createOscillator();
          const rhodesFilter = this.ctx.createBiquadFilter();
          const rhodesGain = this.ctx.createGain();
          rhodesOsc.type = 'sine';
          rhodesOsc.frequency.setValueAtTime(freq * 1.5, now);
          rhodesFilter.type = 'bandpass';
          rhodesFilter.frequency.setValueAtTime(1400 + Math.sin(this.danceMusicStep * 0.5) * 600, now);
          rhodesGain.gain.setValueAtTime(0.45, now);
          rhodesGain.gain.exponentialRampToValueAtTime(0.01, now + 0.16);
          rhodesOsc.connect(rhodesFilter);
          rhodesFilter.connect(rhodesGain);
          rhodesGain.connect(this.masterGain);
          rhodesOsc.start(now);
          rhodesOsc.stop(now + 0.16);
        } else {
          // 6. SLAP BASS & FUNK DISCO SYNTH (SILENT LURKER / HOLLOW WARDEN / DEFAULT)
          const bassOsc = this.ctx.createOscillator();
          const bassFilter = this.ctx.createBiquadFilter();
          const bassGain = this.ctx.createGain();
          bassOsc.type = 'sawtooth';
          bassOsc.frequency.setValueAtTime(freq, now);
          bassFilter.type = 'lowpass';
          bassFilter.Q.value = 5;
          bassFilter.frequency.setValueAtTime(1600, now);
          bassFilter.frequency.exponentialRampToValueAtTime(180, now + 0.1);
          bassGain.gain.setValueAtTime(0.45, now);
          bassGain.gain.exponentialRampToValueAtTime(0.01, now + 0.11);
          bassOsc.connect(bassFilter);
          bassFilter.connect(bassGain);
          bassGain.connect(this.masterGain);
          bassOsc.start(now);
          bassOsc.stop(now + 0.11);
        }

        this.danceMusicStep++;
      }, stepDuration * 1000);
    } else if (track === 'SYNTHWAVE' || track === 'TRAP') {
      this.playDanceTrack('DISCO', activeEntity);
    }
  }

  // --- UNIQUE ENTITY-SPECIFIC CHASE THEME AUDIO ENGINE ---
  public updateEntityChaseAudio(
    chasingMonster: { type: MonsterType; dist: number; state: string } | null,
    delta: number
  ) {
    if (!this.ctx || !this.masterGain || this.isMuted) return;

    if (!chasingMonster || (chasingMonster.state !== 'frenzy' && chasingMonster.state !== 'stalking') || chasingMonster.dist > 22.0) {
      this.currentChaseMonsterType = null;
      return;
    }

    this.currentChaseMonsterType = chasingMonster.type;
    const now = this.ctx.currentTime;
    // Proximity volume scales smoothly: gets louder the closer you get (dist from 26m down to 1m)
    const proximityVol = Math.min(1.0, Math.max(0.08, (26.0 - chasingMonster.dist) / 24.0));
    const isFrenzy = chasingMonster.state === 'frenzy';

    // Entity-Specific Chase BPM & Rhythm Timing
    let bpm = isFrenzy ? 165 : 135;
    if (chasingMonster.type === 'BLIND_STALKER') bpm = isFrenzy ? 180 : 150;
    if (chasingMonster.type === 'DREAD_LURKER' || chasingMonster.type === 'APEX_NIGHTMARE') bpm = isFrenzy ? 130 : 105;
    if (chasingMonster.type === 'SIGHTLESS_SCREAMER' || chasingMonster.type === 'BLOOD_SIREN') bpm = isFrenzy ? 190 : 155;

    const beatInterval = 60 / bpm / 2; // Eighth note beats
    this.chaseBeatAccumulator += delta;

    if (this.chaseBeatAccumulator >= beatInterval) {
      this.chaseBeatAccumulator = 0;
      this.chaseStepCount++;
      const step = this.chaseStepCount % 16;
      const mType = chasingMonster.type;

      // 1. SILENT_LURKER: Pale Masked Stalker - Low heavy metallic clockwork & hollow iron bell
      if (mType === 'SILENT_LURKER') {
        if (step % 4 === 0) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(110, now);
          gain.gain.setValueAtTime(0.45 * proximityVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.3);
        }
      }
      // 2. OCULUS_CHASER: Swirling Eyeball - Pulsing synth laser blips & swirling optic pulse
      else if (mType === 'OCULUS_CHASER') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const freqs = [330, 440, 550, 660];
        osc.frequency.setValueAtTime(freqs[step % 4], now);
        gain.gain.setValueAtTime(0.35 * proximityVol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.08);
      }
      // 3. INK_SLUDGE: Inky Floor Sludge - Low subterranean squelch & resonant fluid sub bass
      else if (mType === 'INK_SLUDGE') {
        if (step % 2 === 0) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(55 + (step % 4) * 15, now);
          gain.gain.setValueAtTime(0.5 * proximityVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.25);
        }
      }
      // 4. BLIND_STALKER: Sonar Gargoyle - Rapid sonar woodblock clicks & acoustic string plucks
      else if (mType === 'BLIND_STALKER') {
        const woodClick = this.ctx.createOscillator();
        const woodGain = this.ctx.createGain();
        woodClick.type = 'sine';
        woodClick.frequency.setValueAtTime(1100 + (step % 4) * 250, now);
        woodGain.gain.setValueAtTime(0.4 * proximityVol, now);
        woodGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        woodClick.connect(woodGain);
        woodGain.connect(this.masterGain);
        woodClick.start(now);
        woodClick.stop(now + 0.03);
      }
      // 5. SIGHTLESS_SCREAMER: Screaming Banshee - High screaming saw glissando siren
      else if (mType === 'SIGHTLESS_SCREAMER') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1400 + Math.sin(step) * 400, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.1);
        gain.gain.setValueAtTime(0.4 * proximityVol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.1);
      }
      // 6. SHADE_OF_DARKNESS: Spinning Void Sphere - Spinning pitch sweep & deep void hum
      else if (mType === 'SHADE_OF_DARKNESS') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(180 + Math.sin(step * 0.5) * 120, now);
        gain.gain.setValueAtTime(0.45 * proximityVol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.15);
      }
      // 7. PULSE_BANSHEE: Luminous Spirit - Ethereal glass chime pad chords
      else if (mType === 'PULSE_BANSHEE') {
        if (step % 2 === 0) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          const chimeFreqs = [523.25, 659.25, 783.99, 1046.5];
          osc.frequency.setValueAtTime(chimeFreqs[step % 4], now);
          gain.gain.setValueAtTime(0.35 * proximityVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.3);
        }
      }
      // 8. CRAWLING_WRAITH: 6-Legged Arachnid - Rapid 6-leg percussion clicks & skittering noise
      else if (mType === 'CRAWLING_WRAITH') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(1800 + Math.random() * 800, now);
        gain.gain.setValueAtTime(0.3 * proximityVol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.02);
      }
      // 9. MIRAGE_DOPPELGANGER: Crystalline Glass - Crystalline glass arpeggio scale
      else if (mType === 'MIRAGE_DOPPELGANGER') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const glassScale = [880, 987.77, 1046.5, 1174.66, 1318.51];
        osc.frequency.setValueAtTime(glassScale[step % glassScale.length], now);
        gain.gain.setValueAtTime(0.35 * proximityVol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.12);
      }
      // 10. PHANTOM_COLLECTOR: Reaper with Lantern - Dark synthwave bass pulse & lantern chime
      else if (mType === 'PHANTOM_COLLECTOR') {
        if (step % 2 === 0) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(110 + (step % 4) * 27.5, now);
          gain.gain.setValueAtTime(0.4 * proximityVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.18);
        }
      }
      // 11. HOLLOW_WARDEN: Furnace Suit - Heavy anvil strikes & furnace steam bursts
      else if (mType === 'HOLLOW_WARDEN') {
        if (step % 4 === 0) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(75, now);
          gain.gain.setValueAtTime(0.55 * proximityVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.22);
        }
      }
      // 12. WEEPING_EXECUTIONER: Porcelain Mannequin - Eerie minor music box melody
      else if (mType === 'WEEPING_EXECUTIONER') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const boxMelody = [659.25, 622.25, 659.25, 493.88, 587.33, 523.25, 440.0];
        osc.frequency.setValueAtTime(boxMelody[step % boxMelody.length], now);
        gain.gain.setValueAtTime(0.4 * proximityVol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.25);
      }
      // 13. BLOOD_SIREN: Crimson Razor Horn Demon - Driving dark synth bassline
      else if (mType === 'BLOOD_SIREN') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const sirenBass = [130.81, 146.83, 155.56, 174.61];
        osc.frequency.setValueAtTime(sirenBass[step % 4], now);
        gain.gain.setValueAtTime(0.45 * proximityVol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.1);
      }
      // 14. VOID_CRAWLER: Obsidian Centipede - Glitchy 8-bit digital corruption noise
      else if (mType === 'VOID_CRAWLER') {
        if (this.staticBuffer) {
          const noiseSource = this.ctx.createBufferSource();
          noiseSource.buffer = this.staticBuffer;
          const noiseFilter = this.ctx.createBiquadFilter();
          const noiseGain = this.ctx.createGain();
          noiseFilter.type = 'bandpass';
          noiseFilter.frequency.setValueAtTime(2500 + Math.random() * 2000, now);
          noiseGain.gain.setValueAtTime(0.35 * proximityVol, now);
          noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
          noiseSource.connect(noiseFilter);
          noiseFilter.connect(noiseGain);
          noiseGain.connect(this.masterGain);
          noiseSource.start(now);
          noiseSource.stop(now + 0.05);
        }
      }
      // 15. OBSCURED_PHANTOM: Shadow Halo - Hollow halo choir hums & dark ambient pad
      else if (mType === 'OBSCURED_PHANTOM') {
        if (step % 4 === 0) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(220, now);
          gain.gain.setValueAtTime(0.4 * proximityVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.4);
        }
      }
      // 16. TORMENTED_MAIDEN: Veiled Maiden - Melancholic minor piano stabs & spectral chain clinks
      else if (mType === 'TORMENTED_MAIDEN') {
        if (step % 2 === 0) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          const maidenNotes = [293.66, 349.23, 440.0, 523.25];
          osc.frequency.setValueAtTime(maidenNotes[step % 4], now);
          gain.gain.setValueAtTime(0.4 * proximityVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.28);
        }
      }
      // 17. SOUL_REAPER: Skeletal Lich - Dark orchestral brass chords & glowing scythe hums
      else if (mType === 'SOUL_REAPER') {
        if (step % 4 === 0) {
          [87.31, 130.81, 174.61].forEach((f) => {
            if (!this.ctx || !this.masterGain) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(f, now);
            gain.gain.setValueAtTime(0.3 * proximityVol, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(now);
            osc.stop(now + 0.35);
          });
        }
      }
      // 18. SHADOW_MIRROR: Pitch Black Clone - Reversed pitch-shifted sub bass pulses
      else if (mType === 'SHADOW_MIRROR') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(80, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.12);
        gain.gain.setValueAtTime(0.45 * proximityVol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.12);
      }
      // 19. ABYSSAL_STALKER: Deep Sea Beast - Deep ocean sonar pings & abyssal bass
      else if (mType === 'ABYSSAL_STALKER') {
        if (step % 4 === 0) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1500, now);
          gain.gain.setValueAtTime(0.35 * proximityVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.22);
        }
      }
      else if (mType === 'THROWN_INTO_VOID' || mType === 'FLICKER_PURSUER' || mType === 'WEEPING_ANGEL_LIGHTS') {
        if (step % 2 === 0) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(45 + Math.random() * 20, now);
          gain.gain.setValueAtTime(0.5 * proximityVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.15);
        }
      }
      // 20. DREAD_LURKER / NIGHTMARE_BANSHEE / APEX_NIGHTMARE: Gothic organ & apocalyptic bass
      else {
        if (step % 4 === 0) {
          [55, 110, 165].forEach((f) => {
            if (!this.ctx || !this.masterGain) return;
            const organOsc = this.ctx.createOscillator();
            const organGain = this.ctx.createGain();
            organOsc.type = 'sawtooth';
            organOsc.frequency.setValueAtTime(f, now);
            organGain.gain.setValueAtTime((0.45 * proximityVol) / (f / 55), now);
            organGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
            organOsc.connect(organGain);
            organGain.connect(this.masterGain);
            organOsc.start(now);
            organOsc.stop(now + 0.38);
          });
        }
      }
    }
  }

  private stingTimer: number = 0;
  private stingInterval: number = 8.0;

  /**
   * Procedural Ambient Music System
   * Dynamically blends unsettling sub-bass drones, filter sweeps, and sudden sharp stings
   * based on current floor threat level and player's distance to stalkers.
   */
  public updateProceduralAmbientMusic(floorNum: number, nearestMonsterDist: number, delta: number) {
    if (!this.ctx || !this.masterGain || this.isMuted || !this.config.drone) return;
    const now = this.ctx.currentTime;

    // Threat Factor (0.0 to 1.0)
    const proximityFactor = Math.max(0, Math.min(1, (22 - nearestMonsterDist) / 20));
    const floorFactor = Math.min(1.0, floorNum * 0.08);
    const totalThreat = Math.min(1.0, proximityFactor * 0.75 + floorFactor * 0.25);

    // Dynamic Drone modulation
    if (this.droneOsc1 && this.droneOsc2 && this.droneFilter && this.droneGain) {
      // Base frequency shifts higher and more dissonant as threat increases
      const baseFreq = 42 + totalThreat * 24;
      this.droneOsc1.frequency.setTargetAtTime(baseFreq, now, 0.4);
      this.droneOsc2.frequency.setTargetAtTime(baseFreq * 1.05 + Math.sin(now * 0.9) * 2.0, now, 0.4);

      // Filter opens up for harsher, rawer texture on high threat
      const targetCutoff = 150 + totalThreat * 420;
      this.droneFilter.frequency.setTargetAtTime(targetCutoff, now, 0.3);

      // Drone volume scales smoothly
      const targetVol = 0.2 + totalThreat * 0.35;
      this.droneGain.gain.setTargetAtTime(targetVol, now, 0.3);
    }

    // Trigger sudden sharp horror stings when near monsters (< 14m)
    if (nearestMonsterDist < 14.0) {
      this.stingTimer += delta;
      if (this.stingTimer >= this.stingInterval) {
        this.stingTimer = 0;
        this.stingInterval = 5.0 + Math.random() * 7.0 - totalThreat * 3.0;
        this.playProceduralHorrorSting(totalThreat);
      }
    } else {
      this.stingTimer = 0;
    }
  }

  public playProceduralHorrorSting(threatLevel: number) {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    const stingType = Math.floor(Math.random() * 4);
    if (stingType === 0) {
      // 1. Dissonant Metal Screech Sting
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(880, now);
      osc2.frequency.setValueAtTime(932, now); // Dissonant minor second
      osc1.frequency.exponentialRampToValueAtTime(180, now + 0.4);
      osc2.frequency.exponentialRampToValueAtTime(190, now + 0.4);

      filter.type = 'highpass';
      filter.frequency.setValueAtTime(400, now);

      gain.gain.setValueAtTime(0.35 * Math.max(0.5, threatLevel), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.45);
      osc2.stop(now + 0.45);
    } else if (stingType === 1) {
      // 2. Low Sub Brass Cluster Impact
      [58.27, 61.74, 82.41].forEach((f) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.4 * Math.max(0.5, threatLevel), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.6);
      });
    } else if (stingType === 2) {
      // 3. Eerie Glitch Swell Sting
      if (this.staticBuffer) {
        const source = this.ctx.createBufferSource();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        source.buffer = this.staticBuffer;
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(200, now);
        filter.frequency.exponentialRampToValueAtTime(3500, now + 0.3);
        filter.Q.value = 8.0;
        gain.gain.setValueAtTime(0.5 * Math.max(0.5, threatLevel), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        source.start(now);
        source.stop(now + 0.35);
      }
    } else {
      // 4. Ethereal Glass Tremolo Riser
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.linearRampToValueAtTime(2400, now + 0.3);
      gain.gain.setValueAtTime(0.3 * Math.max(0.5, threatLevel), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.32);
    }
  }

  public updateSpeedrunProceduralMusic(
    status: 'saferoom_start' | 'venturing' | 'pursuit' | 'caught' | 'won',
    playerZ: number,
    monsterDist: number,
    delta: number
  ) {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    this.init();

    // If game ended, stop
    if (status === 'caught' || status === 'won' || status === 'saferoom_start') {
      this.isSpeedrunActive = false;
      return;
    }

    this.isSpeedrunActive = true;
    const now = this.ctx.currentTime;

    // Progression: deeper into tunnels = faster, more eerie beats
    // Speedrun tunnel length is around 380m max
    const progressFactor = Math.min(1.0, Math.abs(playerZ) / 380.0);

    // Speedrun pursuit matches actual progression:
    // Base tempo is 145 BPM, ramps up to 195 BPM as player goes deeper!
    const baseBpm = 145;
    const bpm = baseBpm + (progressFactor * 42) + (status === 'pursuit' ? 12 : 0);
    const beatInterval = 60 / bpm / 2; // Eighth notes

    this.speedrunBeatAccumulator += delta;
    if (this.speedrunBeatAccumulator >= beatInterval) {
      this.speedrunBeatAccumulator = 0;
      this.speedrunStepCount++;
      const step = this.speedrunStepCount % 16;

      // Volume depends on stalker proximity and progression
      const proximityFactor = status === 'pursuit' ? Math.min(1.2, Math.max(0.3, (32.0 - monsterDist) / 20.0)) : 0.55;
      const baseVol = 0.32 + (progressFactor * 0.18);
      const drumVolume = baseVol * proximityFactor;

      // PROCEDURAL BEATBOX AND EERIE DRUMS SEQUENCER:
      // Steps 0-15
      // 1. Heavy Kick ("Boots") on steps: 0, 4, 8, 12. Occasionally double kicks on 10, 14
      const playKick = (step === 0 || step === 8 || step === 12 || (step === 4 && Math.random() < 0.9) || (step === 10 && progressFactor > 0.4 && Math.random() < 0.5));
      if (playKick) {
        const kickOsc = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        const lipPop = this.ctx.createOscillator(); // Add extra vocal spit to the kick for organic beatbox!
        
        kickOsc.frequency.setValueAtTime(140, now);
        kickOsc.frequency.exponentialRampToValueAtTime(32, now + 0.08);

        lipPop.type = 'triangle';
        lipPop.frequency.setValueAtTime(260, now);
        lipPop.frequency.exponentialRampToValueAtTime(70, now + 0.04);

        kickGain.gain.setValueAtTime(0.7 * drumVolume, now);
        kickGain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

        kickOsc.connect(kickGain);
        lipPop.connect(kickGain);
        kickGain.connect(this.masterGain);

        kickOsc.start(now);
        lipPop.start(now);
        kickOsc.stop(now + 0.1);
        lipPop.stop(now + 0.1);
      }

      // 2. Vocal Spit Snare ("Cats" tongue click and puff) on steps: 4, 12, and optionally 14/15
      const playSnare = (step === 4 || step === 12 || (step === 14 && progressFactor > 0.4 && Math.random() < 0.5) || (step === 15 && progressFactor > 0.6 && Math.random() < 0.6));
      if (playSnare) {
        const snareNoise = this.ctx.createBufferSource();
        const bufferSize = Math.floor(this.ctx.sampleRate * 0.08);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        snareNoise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1800 + (progressFactor * 800);
        filter.Q.value = 3.5;

        // Add sharp sine click for tongue transit
        const clickOsc = this.ctx.createOscillator();
        clickOsc.type = 'sine';
        clickOsc.frequency.setValueAtTime(3200, now);
        clickOsc.frequency.exponentialRampToValueAtTime(800, now + 0.02);

        const snareGain = this.ctx.createGain();
        snareGain.gain.setValueAtTime(0.55 * drumVolume, now);
        snareGain.gain.exponentialRampToValueAtTime(0.01, now + 0.09);

        snareNoise.connect(filter);
        clickOsc.connect(filter);
        filter.connect(snareGain);
        snareGain.connect(this.masterGain);

        snareNoise.start(now);
        clickOsc.start(now);
        clickOsc.stop(now + 0.02);
      }

      // 3. Fast "Tss" and "Pff" Hi-hat Breath rolls (eerie rapid beatbox breathing):
      const playHat = (step % 2 === 1 || (progressFactor > 0.3 && step % 4 === 2));
      if (playHat) {
        const hatOsc = this.ctx.createOscillator();
        const hatGain = this.ctx.createGain();
        const bandpass = this.ctx.createBiquadFilter();

        hatOsc.type = 'triangle';
        hatOsc.frequency.setValueAtTime(9500 + Math.sin(now * 15) * 1500, now);

        bandpass.type = 'highpass';
        bandpass.frequency.value = 7500;

        hatGain.gain.setValueAtTime((step % 4 === 2 ? 0.2 : 0.12) * drumVolume, now);
        hatGain.gain.exponentialRampToValueAtTime(0.01, now + 0.035);

        hatOsc.connect(bandpass);
        bandpass.connect(hatGain);
        hatGain.connect(this.masterGain);

        hatOsc.start(now);
        hatOsc.stop(now + 0.035);
      }

      // 4. Eerie Throat Drone / Vocal Resonance (Unsettling minor throat chanting)
      if (step % 4 === 0) {
        const scale = [38, 39, 41, 44, 45, 38, 39, 41];
        const noteIndex = Math.floor((step / 4) + (progressFactor * 8)) % scale.length;
        const note = scale[noteIndex];
        const throatFreq = 440 * Math.pow(2, (note - 69) / 12);

        const throatOsc = this.ctx.createOscillator();
        const throatGain = this.ctx.createGain();
        const formantFilter1 = this.ctx.createBiquadFilter();

        throatOsc.type = 'sawtooth';
        throatOsc.frequency.setValueAtTime(throatFreq + Math.sin(now * 25) * 1.5, now);

        formantFilter1.type = 'bandpass';
        formantFilter1.frequency.value = 450 + (progressFactor * 200);
        formantFilter1.Q.value = 4.0;

        throatGain.gain.setValueAtTime(0.24 * drumVolume, now);
        throatGain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);

        throatOsc.connect(formantFilter1);
        formantFilter1.connect(throatGain);
        throatGain.connect(this.masterGain);

        throatOsc.start(now);
        throatOsc.stop(now + 0.28);
      }
    }
  }

  public startFunkyDiscoMusic() {
    this.playDanceTrack('DISCO');
  }

  public stopFunkyDiscoMusic() {
    if (this.danceMusicInterval !== null) {
      clearInterval(this.danceMusicInterval);
      this.danceMusicInterval = null;
    }
  }
}

export const horrorAudio = new HorrorAudioEngine();
