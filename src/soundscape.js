/**
 * Aetheris Soundscape Engine
 * Procedural audio generation using the Web Audio API.
 * Provides deep ambient drones, resonance sweeps, and reactive chimes.
 */
export class SoundscapeEngine {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    
    // Nodes
    this.masterGain = null;
    this.droneOsc = null;
    this.droneOsc2 = null;
    this.droneFilter = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.analyser = null;
    this.lfo = null;
    this.lfoGain = null;
    
    // Configurations
    this.baseDroneFreq = 110; // Hz
    this.lfoRate = 1.5; // Hz
    this.maxGain = 0.6;
    this.delayTime = 0.4; // seconds
  }

  /**
   * Initializes the audio context and builds the synthesizer graph.
   * Must be called in response to a user gesture.
   */
  init() {
    if (this.initialized) return;

    // Create AudioContext
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // 1. Analyser Node (for live visual telemetry)
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.connect(this.ctx.destination);

    // 2. Master Gain Node
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
    this.masterGain.connect(this.analyser);

    // Fade in master volume slowly
    this.masterGain.gain.linearRampToValueAtTime(this.maxGain, this.ctx.currentTime + 2.0);

    // 3. Delay & Feedback Loop (Space Reflex)
    this.delayNode = this.ctx.createDelay(2.0);
    this.delayNode.delayTime.setValueAtTime(this.delayTime, this.ctx.currentTime);
    
    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.setValueAtTime(0.4, this.ctx.currentTime);
    
    // Wire up delay feedback loop
    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayNode.connect(this.masterGain);

    // 4. Drone Filter (Low Pass)
    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.setValueAtTime(220, this.ctx.currentTime);
    this.droneFilter.Q.setValueAtTime(8, this.ctx.currentTime);
    this.droneFilter.connect(this.masterGain);
    this.droneFilter.connect(this.delayNode); // Also echo the drone slightly

    // 5. Drone Oscillator 1 (Warm Sawtooth)
    this.droneOsc = this.ctx.createOscillator();
    this.droneOsc.type = 'sawtooth';
    this.droneOsc.frequency.setValueAtTime(this.baseDroneFreq, this.ctx.currentTime);
    
    const droneGain = this.ctx.createGain();
    droneGain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    this.droneOsc.connect(droneGain);
    droneGain.connect(this.droneFilter);

    // 6. Drone Oscillator 2 (Dissonant Triangle slightly detuned)
    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.setValueAtTime(this.baseDroneFreq * 1.5 + 1.2, this.ctx.currentTime); // Perfect fifth + detune
    
    const droneGain2 = this.ctx.createGain();
    droneGain2.gain.setValueAtTime(0.15, this.ctx.currentTime);
    this.droneOsc2.connect(droneGain2);
    droneGain2.connect(this.droneFilter);

    // 7. Pitch LFO (Modulator for drone frequency)
    this.lfo = this.ctx.createOscillator();
    this.lfo.type = 'sine';
    this.lfo.frequency.setValueAtTime(this.lfoRate, this.ctx.currentTime);
    
    this.lfoGain = this.ctx.createGain();
    this.lfoGain.gain.setValueAtTime(1.5, this.ctx.currentTime); // Pitch swing range
    
    this.lfo.connect(this.lfoGain);
    this.lfoGain.connect(this.droneOsc.frequency); // Modulate Osc 1 pitch
    this.lfoGain.connect(this.droneOsc2.frequency); // Modulate Osc 2 pitch

    // Start all oscillators
    this.droneOsc.start();
    this.droneOsc2.start();
    this.lfo.start();

    this.initialized = true;
    console.log('Soundscape Engine initialized successfully.');
  }

  /**
   * Triggers a reactive high-frequency chime / bell sound when interacting.
   * @param {number} pitchCoeff - Value between 0 and 1 representing normalized screen position or speed.
   */
  triggerChime(pitchCoeff = 0.5, volume = 0.3) {
    if (!this.initialized || this.ctx.state === 'suspended') return;

    // Map pitchCoeff (0 to 1) to musical frequencies (pentatonic scale of sorts)
    const baseFreqs = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00];
    const index = Math.floor(pitchCoeff * baseFreqs.length);
    const targetFreq = baseFreqs[Math.min(index, baseFreqs.length - 1)];

    // Create chime nodes
    const osc = this.ctx.createOscillator();
    const chimeGain = this.ctx.createGain();
    const bandpass = this.ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(targetFreq, this.ctx.currentTime);
    
    // Add frequency modulation for metallic chime quality
    const modulator = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(targetFreq * 2.33, this.ctx.currentTime);
    modGain.gain.setValueAtTime(targetFreq * 0.8, this.ctx.currentTime);
    
    modulator.connect(modGain);
    modGain.connect(osc.frequency);

    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(targetFreq, this.ctx.currentTime);
    bandpass.Q.setValueAtTime(4.0, this.ctx.currentTime);

    chimeGain.gain.setValueAtTime(0.0, this.ctx.currentTime);
    chimeGain.gain.linearRampToValueAtTime(volume, this.ctx.currentTime + 0.01);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 1.2); // decaying bell tail

    // Connections
    osc.connect(bandpass);
    bandpass.connect(chimeGain);
    chimeGain.connect(this.masterGain);
    chimeGain.connect(this.delayNode); // chime feeds delay for lush echoing

    // Start & Stop
    modulator.start();
    osc.start();
    
    modulator.stop(this.ctx.currentTime + 1.3);
    osc.stop(this.ctx.currentTime + 1.3);
  }

  /**
   * Sweeps the low-pass filter frequency, simulating a cosmic blast.
   */
  triggerCosmicBlast() {
    if (!this.initialized || this.ctx.state === 'suspended') return;

    const now = this.ctx.currentTime;
    
    // Sweep the main filter frequency way up and back down
    this.droneFilter.frequency.cancelScheduledValues(now);
    this.droneFilter.frequency.setValueAtTime(this.droneFilter.frequency.value, now);
    this.droneFilter.frequency.exponentialRampToValueAtTime(1600, now + 0.4);
    this.droneFilter.frequency.exponentialRampToValueAtTime(150, now + 3.0);

    // Trigger low rumble and high noise burst
    const noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 2.5, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseBuffer.length; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = noiseBuffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(400, now);
    noiseFilter.Q.setValueAtTime(2.0, now);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.12, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

    noiseNode.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noiseGain.connect(this.delayNode);

    noiseNode.start(now);
    noiseNode.stop(now + 2.6);
  }

  /**
   * Updates master gain level.
   * @param {number} value - Value between 0 and 1.
   */
  setGain(value) {
    this.maxGain = value;
    if (this.masterGain && this.initialized) {
      this.masterGain.gain.linearRampToValueAtTime(value, this.ctx.currentTime + 0.1);
    }
  }

  /**
   * Updates the base drone frequency.
   * @param {number} value - Frequency in Hz (e.g. 55 to 330).
   */
  setDroneFreq(value) {
    this.baseDroneFreq = value;
    if (this.droneOsc && this.droneOsc2 && this.initialized) {
      const now = this.ctx.currentTime;
      this.droneOsc.frequency.exponentialRampToValueAtTime(value, now + 0.3);
      this.droneOsc2.frequency.exponentialRampToValueAtTime(value * 1.5 + 1.2, now + 0.3);
    }
  }

  /**
   * Updates LFO pitch modulation rate.
   * @param {number} value - Speed in Hz (e.g. 0.1 to 15).
   */
  setLfoRate(value) {
    this.lfoRate = value;
    if (this.lfo && this.initialized) {
      this.lfo.frequency.setValueAtTime(value, this.ctx.currentTime);
    }
  }

  /**
   * Updates delay/feedback amount.
   * @param {number} time - Delay time in seconds (e.g. 0 to 1.0).
   */
  setDelayTime(time) {
    this.delayTime = time;
    if (this.delayNode && this.initialized) {
      this.delayNode.delayTime.linearRampToValueAtTime(time, this.ctx.currentTime + 0.2);
    }
  }
}
