import './style.css';
import { gsap } from 'gsap';
import { NebulaEngine } from './nebulaEngine.js';
import { SoundscapeEngine } from './soundscape.js';
import { TelemetryHUD } from './telemetry.js';

// Instantiate Core Engines
const soundEngine = new SoundscapeEngine();
const nebulaEngine = new NebulaEngine('webgl-canvas');
const telemetryHUD = new TelemetryHUD('oscillator-canvas', soundEngine);

// Custom Cursor Smooth Tracker
let targetCursorX = window.innerWidth / 2;
let targetCursorY = window.innerHeight / 2;
let cursorOuterX = targetCursorX;
let cursorOuterY = targetCursorY;
let cursorDotX = targetCursorX;
let cursorDotY = targetCursorY;

const customCursor = document.getElementById('custom-cursor');
const customCursorDot = document.getElementById('custom-cursor-dot');

window.addEventListener('mousemove', (e) => {
  targetCursorX = e.clientX;
  targetCursorY = e.clientY;
});

function animateCustomCursor() {
  // Lerp calculations for smooth trailing physics
  cursorOuterX += (targetCursorX - cursorOuterX) * 0.12;
  cursorOuterY += (targetCursorY - cursorOuterY) * 0.12;
  
  cursorDotX += (targetCursorX - cursorDotX) * 0.25;
  cursorDotY += (targetCursorY - cursorDotY) * 0.25;
  
  if (customCursor) {
    customCursor.style.left = `${cursorOuterX}px`;
    customCursor.style.top = `${cursorOuterY}px`;
  }
  if (customCursorDot) {
    customCursorDot.style.left = `${cursorDotX}px`;
    customCursorDot.style.top = `${cursorDotY}px`;
  }
  
  requestAnimationFrame(animateCustomCursor);
}
animateCustomCursor();

// INITIALIZATION LOGIC (FADE IN GATEWAY)
const initBtn = document.getElementById('btn-init');
const initOverlay = document.getElementById('init-overlay');
const dashboard = document.getElementById('dashboard');

initBtn.addEventListener('click', () => {
  // 1. Initialize Audio Engine
  soundEngine.init();
  
  // 2. Initialize 3D Particle Cloud
  nebulaEngine.init();
  
  // 3. Initialize Visual Telemetry waveforms
  telemetryHUD.init();

  // 4. GSAP Transition Sequence (Gateway out, dashboard in)
  const tl = gsap.timeline();
  
  tl.to('.init-card', {
    y: -30,
    opacity: 0,
    scale: 0.95,
    duration: 0.6,
    ease: 'power3.in',
  });
  
  tl.to(initOverlay, {
    opacity: 0,
    duration: 0.8,
    ease: 'power2.out',
    onComplete: () => {
      initOverlay.style.visibility = 'hidden';
      dashboard.classList.remove('hidden');
      
      // Animate dashboard panels entering
      gsap.from('.dashboard-header', {
        y: -40,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
      });
      
      gsap.from('.left-panel', {
        x: -100,
        opacity: 0,
        duration: 1.0,
        ease: 'power3.out',
        delay: 0.2,
      });
      
      gsap.from('.right-panel', {
        x: 100,
        opacity: 0,
        duration: 1.0,
        ease: 'power3.out',
        delay: 0.2,
      });
      
      gsap.from('.dashboard-footer', {
        y: 40,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        delay: 0.4,
      });
    }
  });
});

// INTERACTIVE SOUND TRIGGER ON CANVAS INTERACTIONS
const webglCanvas = document.getElementById('webgl-canvas');

let lastChimeTime = 0;
let isDragging = false;

webglCanvas.addEventListener('mousedown', () => { isDragging = true; });
window.addEventListener('mouseup', () => { isDragging = false; nebulaEngine.resetMouse(); });

webglCanvas.addEventListener('mousemove', (e) => {
  if (isDragging) {
    const now = performance.now();
    if (now - lastChimeTime > 150) { // Limit trigger speed
      const xPercent = e.clientX / window.innerWidth;
      const yPercent = 1 - (e.clientY / window.innerHeight);
      
      // Pitch based on mouse height, volume based on X
      soundEngine.triggerChime(yPercent, 0.15 + xPercent * 0.15);
      lastChimeTime = now;
    }
  }
});

// Double click triggers shockwave collapse and synthesizer blast
webglCanvas.addEventListener('dblclick', () => {
  nebulaEngine.triggerShockwave();
  soundEngine.triggerCosmicBlast();
  
  // Flash status indicator bar to pink
  const statusIndicator = document.querySelector('.status-indicator');
  if (statusIndicator) {
    gsap.to(statusIndicator, {
      borderColor: '#ff007f',
      backgroundColor: 'rgba(255, 0, 127, 0.15)',
      duration: 0.1,
      yoyo: true,
      repeat: 3,
    });
  }
});

// SLIDER INTERACTION AND VALUE BINDINGS
const bindSlider = (sliderId, displayId, unit, callback) => {
  const slider = document.getElementById(sliderId);
  const display = document.getElementById(displayId);
  if (!slider || !display) return;

  const update = () => {
    let val = parseFloat(slider.value);
    let formattedVal = val.toString();
    
    if (unit === 'Hz') {
      formattedVal = `${val} Hz`;
    } else if (unit === '%') {
      formattedVal = `${Math.round(val * 100)}%`;
    } else if (unit === 's') {
      formattedVal = `${val.toFixed(1)}s`;
    } else if (unit === 'x') {
      formattedVal = `${val.toFixed(1)}x`;
    } else if (unit === 'comma') {
      formattedVal = val.toLocaleString();
    }
    
    display.innerText = formattedVal;
    callback(val);
  };

  slider.addEventListener('input', update);
};

// Bind Particle Parameters
bindSlider('slider-density', 'density-display', 'comma', (val) => {
  nebulaEngine.setDensity(val);
});

bindSlider('slider-speed', 'speed-display', 'x', (val) => {
  nebulaEngine.params.speed = val;
});

bindSlider('slider-gravity', 'gravity-display', '', (val) => {
  nebulaEngine.params.gravity = val;
});

bindSlider('slider-turbulence', 'turbulence-display', '', (val) => {
  nebulaEngine.params.turbulence = val;
});

// Bind Synthesizer Parameters
bindSlider('slider-gain', 'gain-display', '%', (val) => {
  soundEngine.setGain(val);
});

bindSlider('slider-drone', 'drone-display', 'Hz', (val) => {
  soundEngine.setDroneFreq(val);
});

bindSlider('slider-lfo', 'lfo-display', 'Hz', (val) => {
  soundEngine.setLfoRate(val);
});

bindSlider('slider-delay', 'delay-display', 's', (val) => {
  soundEngine.setDelayTime(val);
});

// PRESET SELECTOR TRIGGERS
const presetButtons = document.querySelectorAll('.preset-btn');
presetButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    // 1. Update UI active class
    presetButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // 2. Load Preset into 3D Nebula Engine
    const targetPreset = btn.getAttribute('data-preset');
    nebulaEngine.setPreset(targetPreset);

    // 3. Trigger synthesizer filter sweep indicating morph state
    soundEngine.triggerCosmicBlast();
  });
});

// COLOR SCHEME SELECTION TRIGGERS
const colorChips = document.querySelectorAll('.color-chip');
colorChips.forEach(chip => {
  chip.addEventListener('click', () => {
    colorChips.forEach(c => c.classList.remove('active'));
    chip.classList.add('active');

    const targetTheme = chip.getAttribute('data-color');
    nebulaEngine.setColorTheme(targetTheme);
    telemetryHUD.setThemeColor(targetTheme);

    // Update neon CSS variables on cursor dynamically to match selected theme
    const themeColorHex = telemetryHUD.activeColor;
    const themeGlowHex = telemetryHUD.activeGlow;
    document.documentElement.style.setProperty('--neon-cyan', themeColorHex);
    document.documentElement.style.setProperty('--neon-cyan-glow', themeGlowHex);
  });
});
