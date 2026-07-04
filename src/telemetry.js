/**
 * Aetheris Telemetry HUD Controller
 * Manages live canvas oscilloscope waveforms and animated scientific metrics.
 */
export class TelemetryHUD {
  constructor(canvasId, soundEngine) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.soundEngine = soundEngine;
    
    this.activeColor = '#00f2fe';
    this.activeGlow = 'rgba(0, 242, 254, 0.5)';
    this.themeName = 'orion';
    
    this.animationId = null;
    this.lastStatsUpdate = 0;
    
    // Diagnostic values cache
    this.stats = {
      stability: 99.84,
      entropy: 0.024,
      temp: 12.4,
      higgs: 1.442,
      dark: 0.724,
      velocity: 88.24,
      mutator: 4.120,
    };
  }

  init() {
    if (!this.canvas) return;
    this.resizeCanvas();
    window.addEventListener('resize', this.resizeCanvas.bind(this));
    this.animate();
  }

  /**
   * Adjusts the overlay oscilloscope canvas size to its DOM layout.
   */
  resizeCanvas() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.canvas.width = rect.width;
    this.canvas.height = rect.height;
  }

  /**
   * Changes the color theme mapping of the oscilloscope visualizer.
   */
  setThemeColor(themeName) {
    this.themeName = themeName;
    if (themeName === 'orion') {
      this.activeColor = '#00f2fe';
      this.activeGlow = 'rgba(0, 242, 254, 0.5)';
    } else if (themeName === 'pulsar') {
      this.activeColor = '#ff007f';
      this.activeGlow = 'rgba(255, 0, 127, 0.5)';
    } else if (themeName === 'nebula') {
      this.activeColor = '#bd00ff';
      this.activeGlow = 'rgba(189, 0, 255, 0.5)';
    } else if (themeName === 'solar') {
      this.activeColor = '#ff4b2b';
      this.activeGlow = 'rgba(255, 75, 43, 0.5)';
    } else {
      this.activeColor = '#ffffff';
      this.activeGlow = 'rgba(255, 255, 255, 0.3)';
    }
  }

  /**
   * Main telemetry rendering and diagnostic randomizer loop.
   */
  animate(timestamp = 0) {
    this.animationId = requestAnimationFrame(this.animate.bind(this));
    
    this.drawOscilloscope();
    this.updateDiagnostics(timestamp);
  }

  /**
   * Draws a beautiful glowing audio wave in the oscilloscope canvas block.
   */
  drawOscilloscope() {
    if (!this.ctx || !this.canvas) return;

    const width = this.canvas.width;
    const height = this.canvas.height;

    // Clear previous drawing
    this.ctx.clearRect(0, 0, width, height);

    // Retrieve audio data
    let dataArray = null;
    let bufferLength = 0;

    if (this.soundEngine && this.soundEngine.initialized && this.soundEngine.analyser) {
      bufferLength = this.soundEngine.analyser.frequencyBinCount;
      dataArray = new Uint8Array(bufferLength);
      this.soundEngine.analyser.getByteTimeDomainData(dataArray);
    }

    this.ctx.lineWidth = 2.5;
    this.ctx.strokeStyle = this.activeColor;
    this.ctx.shadowBlur = 8;
    this.ctx.shadowColor = this.activeGlow;
    this.ctx.beginPath();

    if (dataArray && bufferLength > 0) {
      // Draw actual audio waveform
      const sliceWidth = width / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        // Map 0-255 domain data to height
        const v = dataArray[i] / 128.0;
        const y = (v * height) / 2;

        if (i === 0) {
          this.ctx.moveTo(x, y);
        } else {
          this.ctx.lineTo(x, y);
        }

        x += sliceWidth;
      }
    } else {
      // Draw a subtle flat/scanning line if audio is inactive
      this.ctx.moveTo(0, height / 2);
      const scanPeriod = 2000; // ms
      const pulseX = (performance.now() % scanPeriod) / scanPeriod * width;
      
      for (let x = 0; x < width; x++) {
        // Draw a simulated ambient noise sine wave
        const amp = 4 * Math.sin(x * 0.05 + performance.now() * 0.005);
        const focusGlow = Math.max(0, 1 - Math.abs(x - pulseX) / 100); // glowing scan envelope
        const y = height / 2 + amp * (1 + focusGlow * 3);
        
        if (x === 0) {
          this.ctx.moveTo(x, y);
        } else {
          this.ctx.lineTo(x, y);
        }
      }
    }

    this.ctx.stroke();
    
    // Reset shadow values for performance
    this.ctx.shadowBlur = 0;
  }

  /**
   * Updates diagnostic stats on the DOM at regular intervals.
   */
  updateDiagnostics(timestamp) {
    // Only update elements in DOM every ~250ms to keep it human-readable and performant
    if (timestamp - this.lastStatsUpdate < 250) return;
    this.lastStatsUpdate = timestamp;

    const stabilityEl = document.getElementById('stability-val');
    const entropyEl = document.getElementById('entropy-val');
    const tempEl = document.getElementById('temp-val');
    
    const higgsEl = document.getElementById('m-higgs');
    const darkEl = document.getElementById('m-dark');
    const velocityEl = document.getElementById('m-velocity');
    const mutatorEl = document.getElementById('m-mutator');

    // 1. Stability (fluctuates around 99.8%)
    this.stats.stability = 99.7 + Math.random() * 0.25;
    if (stabilityEl) stabilityEl.innerText = this.stats.stability.toFixed(2) + '%';

    // 2. Entropy (fluctuates around 0.024)
    this.stats.entropy = 0.02 + Math.random() * 0.01;
    if (entropyEl) entropyEl.innerText = this.stats.entropy.toFixed(3);

    // 3. Core Temp (12.4K - responds to sound levels or speed)
    let speedCoeff = 1.0;
    const speedSlider = document.getElementById('slider-speed');
    if (speedSlider) {
      speedCoeff = parseFloat(speedSlider.value);
    }
    this.stats.temp = 10.0 + speedCoeff * 2.0 + Math.random() * 0.5;
    if (tempEl) tempEl.innerText = this.stats.temp.toFixed(1) + 'K';

    // 4. Matrix Panel values
    this.stats.higgs = 1.4 + Math.random() * 0.08;
    if (higgsEl) higgsEl.innerText = this.stats.higgs.toFixed(3) + ' GeV';

    this.stats.dark = 0.7 + Math.random() * 0.05;
    if (darkEl) darkEl.innerText = this.stats.dark.toFixed(3) + ' eV';

    this.stats.velocity = 80.0 + speedCoeff * 7.5 + Math.random() * 3.0;
    if (velocityEl) velocityEl.innerText = this.stats.velocity.toFixed(2) + ' km/s';

    this.stats.mutator = 3.8 + Math.random() * 0.5;
    if (mutatorEl) mutatorEl.innerText = this.stats.mutator.toFixed(3) + ' kHz';
  }

  destroy() {
    cancelAnimationFrame(this.animationId);
    window.removeEventListener('resize', this.resizeCanvas.bind(this));
  }
}
