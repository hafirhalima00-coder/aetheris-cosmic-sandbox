# Aetheris — Quantum Nebula & Soundscape Generator

<p align="center">
  <img src="https://img.shields.io/badge/Three.js-r185-blue?style=for-the-badge&logo=three.js" alt="Three.js">
  <img src="https://img.shields.io/badge/WebGPU-Particles-00f2fe?style=for-the-badge" alt="WebGL">
  <img src="https://img.shields.io/badge/WebAudio-Synth-ff007f?style=for-the-badge" alt="Web Audio">
  <img src="https://img.shields.io/badge/GSAP-3.15-green?style=for-the-badge" alt="GSAP">
  <img src="https://img.shields.io/badge/Vite-8-purple?style=for-the-badge&logo=vite" alt="Vite">
</p>

<p align="center">
  <a href="https://hafirhalima00-coder.github.io/aetheris-cosmic-sandbox/"><img src="https://img.shields.io/badge/Live-Aetheris%20Dashboard-6366f1?style=for-the-badge" alt="Live Demo"></a>
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License">
</p>

An interactive 3D particle simulation and audio synthesis playground. Shape cosmic nebulae with real-time GPU physics while generative soundscapes respond to every drag, click, and parameter change.

[![Watch Demo Video](public/thumbnail.png)](public/demo.mp4)

---

## Features

### Nebula Core Engine
- **70,000+ GPU particles** with real-time physics simulation
- **4 cosmic presets**: Supernova, Singularity, Cradle, Chaos
- **5 color spectrums**: Orion Teal, Pulsar Fuchsia, Deep Void Indigo, Solar Flare, Monochrome
- Interactive **mouse gravity** — drag to shape the nebula
- **Double-click shockwave** collapse effect with audio blast
- Adjustable density, speed, gravity intensity, and quantum turbulence

### Soundscape Synthesizer
- **Generative audio** driven by Web Audio API oscillators
- **Live oscilloscope** visualization
- Mouse position controls pitch and volume — play the nebula like an instrument
- Configurable drone frequency, LFO rate, gain, and space delay
- Cosmic blast FX triggered on preset changes and double-click

### Interface
- Cyberpunk neon dashboard with live telemetry
- Custom cursor with smooth trailing physics
- Animations and transitions powered by GSAP
- Responsive layout with left/right control panels

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm

### Install & Run
```bash
# Clone
git clone https://github.com/hafirhalima00-coder/aetheris-cosmic-sandbox.git
cd aetheris-cosmic-sandbox

# Install
npm install

# Dev server
npm run dev

# Build for production
npm run build
```

Open `http://localhost:5173` in your browser. Click **INITIATE CORE SYNAPSE** to start the experience.

---

## Architecture

```
aetheris-cosmic-sandbox/
├── public/                    # Static assets (favicon, demo video, thumbnail)
├── src/
│   ├── main.js               # Entry point — initializes all engines
│   ├── style.css              # 850+ lines of neon cyberpunk CSS
│   ├── nebulaEngine.js        # Three.js GPU particle system
│   ├── soundscape.js          # Web Audio API synthesizer engine
│   ├── telemetry.js           # Live oscilloscope & diagnostic HUD
│   └── assets/                # Static imports
├── .github/workflows/
│   └── deploy.yml             # GitHub Pages auto-deploy
├── index.html
├── vite.config.js
├── package.json
└── README.md
```

### Engine Flow
```
User Interaction
     │
     ▼
┌─────────────────────┐
│  main.js            │
│  (Initialization)   │
└─────────┬───────────┘
          │
    ┌─────┴──────┐
    │            │
    ▼            ▼
┌────────┐  ┌──────────┐
│ Nebula │  │Soundscape│
│ Engine │  │ Engine   │
│ (3D)   │  │ (Audio)  │
└───┬────┘  └────┬─────┘
    │            │
    ▼            ▼
┌────────┐  ┌──────────┐
│Three.js│  │Web Audio │
│ WebGL  │  │   API    │
└────────┘  └──────────┘
    │            │
    └─────┬──────┘
          ▼
┌──────────────────┐
│Telemetry HUD     │
│(Oscilloscope +   │
│ Diagnostic Feed) │
└──────────────────┘
```

---

## Controls

| Control | Description |
|---------|-------------|
| **Drag** | Rotate the nebula / play the synth |
| **Double-click** | Trigger shockwave collapse + audio blast |
| **Preset buttons** | Switch between Supernova, Singularity, Cradle, Chaos |
| **Color chips** | Change particle and UI theme |
| **Sliders** | Adjust density, speed, gravity, turbulence, gain, drone, LFO, delay |

---

## Deployment

The project includes GitHub Actions for automatic deployment to GitHub Pages on every push to `main`:

```bash
git push origin main
```

The workflow builds the project and deploys `./dist` to GitHub Pages.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| **Three.js** | 3D WebGL rendering and GPU particle system |
| **Web Audio API** | Generative sound synthesis oscillators |
| **GSAP** | Smooth animations and preset transitions |
| **Vite** | Lightning-fast dev server and build tool |

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

<p align="center">
  <strong>built by Halima Hafir</strong>
</p>
