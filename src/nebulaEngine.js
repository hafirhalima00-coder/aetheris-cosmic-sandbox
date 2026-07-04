import * as THREE from 'three';
import { gsap } from 'gsap';

/**
 * Aetheris 3D GPU-Simulated Nebula Engine
 * Implements real-time particle simulations, mouse gravity, color morphing,
 * and preset transitions.
 */
export class NebulaEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    
    // Simulation state variables (tweenable via GSAP)
    this.params = {
      density: 70000,
      speed: 1.2,
      gravity: 0.45,
      turbulence: 1.0,
      colorTheme: 'orion',
      preset: 'supernova',
      size: 0.12,
      expansion: 1.0,      // Custom morph multiplier
      swirl: 0.8,          // Accretion swirl amount
      noiseFreq: 0.35,     // Noise frequency
    };
    
    // Physics variables
    this.particles = null;
    this.particleGeometry = null;
    this.particleMaterial = null;
    this.particlePositions = null;
    this.particleColors = null;
    this.originalPositions = null;
    
    // Interactive mouse trackers
    this.mouse = new THREE.Vector2(-9999, -9999);
    this.mouseWorld = new THREE.Vector3(0, 0, 0);
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); // Raycast interaction plane
    
    this.time = 0;
    this.animationFrameId = null;
  }

  init() {
    // 1. Setup Scene & Renderer
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x030308, 0.015);

    // 2. Camera Setup
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    this.camera.position.z = 25;

    // 3. Renderer Setup
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // 4. Generate Particle System
    this.rebuildParticleSystem();

    // 5. Start Event Listeners
    window.addEventListener('resize', this.onResize.bind(this));
    window.addEventListener('mousemove', this.onMouseMove.bind(this));
    window.addEventListener('touchmove', this.onTouchMove.bind(this), { passive: true });

    // 6. Start Loop
    this.animate();
  }

  /**
   * Generates a circular glow texture dynamically to avoid loading physical assets.
   */
  createGlowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.2, 'rgba(240, 248, 255, 0.85)');
    gradient.addColorStop(0.5, 'rgba(0, 242, 254, 0.15)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);

    return new THREE.CanvasTexture(canvas);
  }

  /**
   * Generates or regenerates particle geometry and buffer arrays.
   */
  rebuildParticleSystem() {
    if (this.particles) {
      this.scene.remove(this.particles);
      this.particleGeometry.dispose();
      this.particleMaterial.dispose();
    }

    const count = this.params.density;
    this.particleGeometry = new THREE.BufferGeometry();
    
    this.particlePositions = new Float32Array(count * 3);
    this.particleColors = new Float32Array(count * 3);
    this.originalPositions = new Float32Array(count * 3); // Stored for morphing/physics resets

    // Setup base distribution inside a sphere
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      
      // Spherical distribution
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = Math.cbrt(Math.random()) * 12; // Radius distribution

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi) * 0.4; // Slightly flattened sphere

      this.particlePositions[i3] = x;
      this.particlePositions[i3 + 1] = y;
      this.particlePositions[i3 + 2] = z;

      this.originalPositions[i3] = x;
      this.originalPositions[i3 + 1] = y;
      this.originalPositions[i3 + 2] = z;
    }

    this.updateColors();

    this.particleGeometry.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    this.particleGeometry.setAttribute('color', new THREE.BufferAttribute(this.particleColors, 3));

    // Particle Material
    this.particleMaterial = new THREE.PointsMaterial({
      size: this.params.size,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: this.createGlowTexture(),
    });

    this.particles = new THREE.Points(this.particleGeometry, this.particleMaterial);
    this.scene.add(this.particles);
  }

  /**
   * Recalculates particle colors based on active color theme spectrum.
   */
  updateColors() {
    const count = this.params.density;
    const color = new THREE.Color();
    
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const r = Math.sqrt(
        this.particlePositions[i3] ** 2 + 
        this.particlePositions[i3 + 1] ** 2 + 
        this.particlePositions[i3 + 2] ** 2
      );
      const factor = THREE.MathUtils.clamp(r / 12, 0, 1); // Radial factor for gradient sweeps

      // Map factors to palettes
      if (this.params.colorTheme === 'orion') {
        // Cyan to Royal Blue
        color.setHSL(0.5 + factor * 0.15, 0.9, 0.4 + (1 - factor) * 0.3);
      } else if (this.params.colorTheme === 'pulsar') {
        // Fuchsia to Magenta / Electric Blue
        color.setHSL(0.85 - factor * 0.1, 0.9, 0.45);
      } else if (this.params.colorTheme === 'nebula') {
        // Indigo to Dark Violet
        color.setHSL(0.72 + factor * 0.1, 0.95, 0.35 + (1 - factor) * 0.25);
      } else if (this.params.colorTheme === 'solar') {
        // Flame Red to Yellow Orange
        color.setHSL(0.0 + factor * 0.12, 0.95, 0.5);
      } else if (this.params.colorTheme === 'monochrome') {
        // White/Grey
        color.setRGB(0.7 - factor * 0.4, 0.7 - factor * 0.4, 0.8 - factor * 0.35);
      }

      this.particleColors[i3] = color.r;
      this.particleColors[i3 + 1] = color.g;
      this.particleColors[i3 + 2] = color.b;
    }

    if (this.particleGeometry) {
      const colorAttribute = this.particleGeometry.getAttribute('color');
      if (colorAttribute) {
        colorAttribute.copyArray(this.particleColors);
        colorAttribute.needsUpdate = true;
      }
    }
  }

  /**
   * Sets particle density and reconstructs buffer arrays.
   */
  setDensity(value) {
    this.params.density = value;
    this.rebuildParticleSystem();
  }

  /**
   * Sets the active color theme and morphs colors.
   */
  setColorTheme(theme) {
    this.params.colorTheme = theme;
    // Animate color transition
    this.updateColors();
  }

  /**
   * Core animation update loop running physics.
   */
  animate() {
    this.animationFrameId = requestAnimationFrame(this.animate.bind(this));
    
    if (!this.particles) return;

    this.time += 0.01 * this.params.speed;

    const positions = this.particleGeometry.attributes.position.array;
    const count = this.params.density;

    // Projected mouse world coordinate updates
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersectPoint = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(this.plane, intersectPoint);
    this.mouseWorld.lerp(intersectPoint, 0.1); // Smooth follow target

    // Physics Loop for Particles
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      
      let x = this.originalPositions[i3];
      let y = this.originalPositions[i3 + 1];
      let z = this.originalPositions[i3 + 2];

      const r = Math.sqrt(x * x + y * y);
      const angle = Math.atan2(y, x);

      // 1. Base Preset Trajectories
      if (this.params.preset === 'supernova') {
        // Expand/contract bubble breathing cycle
        const breathe = 1.0 + Math.sin(this.time * 2.0 + r * 0.15) * 0.12 * this.params.expansion;
        x *= breathe;
        y *= breathe;
        z *= breathe;
      } 
      else if (this.params.preset === 'blackhole') {
        // Spiral accretion disk: orbit + radial collapse
        const spin = this.time * 1.5 + r * this.params.swirl * 0.25;
        const radius = r * (0.8 + 0.2 * Math.sin(this.time * 0.5));
        
        x = Math.cos(spin + angle) * radius * this.params.expansion;
        y = Math.sin(spin + angle) * radius * this.params.expansion;
        z *= 0.3; // Flatten completely
      } 
      else if (this.params.preset === 'cradle') {
        // Slowly shifting organic nebula clouds
        const wave = Math.sin(this.time * 0.6 + r * 0.1) * 0.6 * this.params.expansion;
        x += wave * Math.cos(this.time + angle);
        y += wave * Math.sin(this.time + angle);
        z += Math.cos(this.time * 0.3 + r * 0.05) * 0.4 * this.params.expansion;
      } 
      else if (this.params.preset === 'chaos') {
        // High frequency micro turbulence
        const t = this.time * 3.5;
        x += Math.sin(t + y * this.params.noiseFreq) * 0.6 * this.params.turbulence;
        y += Math.cos(t + x * this.params.noiseFreq) * 0.6 * this.params.turbulence;
        z += Math.sin(t * 0.5 + z * this.params.noiseFreq) * 0.4 * this.params.turbulence;
      }

      // 2. Wave-based macro turbulence
      const noiseAmp = this.params.turbulence * 0.8;
      const noiseX = Math.sin(this.time * 1.2 + y * 0.08) * noiseAmp;
      const noiseY = Math.cos(this.time * 1.2 + x * 0.08) * noiseAmp;
      
      x += noiseX;
      y += noiseY;

      // 3. Mouse gravitational deformation
      if (this.mouse.x > -9000) {
        const dx = this.mouseWorld.x - x;
        const dy = this.mouseWorld.y - y;
        const dz = this.mouseWorld.z - z;
        const distSq = dx * dx + dy * dy + dz * dz;
        const dist = Math.sqrt(distSq);

        if (dist < 8.0) {
          // Attract force inversely proportional to distance (limited to avoid infinity)
          const force = (8.0 - dist) * this.params.gravity * 0.08;
          x += dx * force;
          y += dy * force;
          z += dz * force;
        }
      }

      // Write updated physics coordinate back into buffer
      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;
    }

    this.particleGeometry.attributes.position.needsUpdate = true;

    // Slowly rotate the whole particle cloud scene for visual depth
    this.particles.rotation.y = this.time * 0.02;
    this.particles.rotation.x = this.time * 0.01;

    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Morphs current preset layout into target preset with smooth GSAP animations.
   */
  setPreset(presetName) {
    if (presetName === this.params.preset) return;

    this.params.preset = presetName;

    // Reset base configurations
    gsap.killTweensOf(this.params);

    if (presetName === 'supernova') {
      gsap.to(this.params, {
        expansion: 1.0,
        swirl: 0.8,
        noiseFreq: 0.35,
        duration: 2.0,
        ease: 'power3.out',
      });
      gsap.to(this.camera.position, { z: 25, duration: 2.0 });
    } 
    else if (presetName === 'blackhole') {
      gsap.to(this.params, {
        expansion: 0.7,
        swirl: 2.2,
        noiseFreq: 0.15,
        duration: 2.0,
        ease: 'power4.inOut',
      });
      gsap.to(this.camera.position, { z: 20, duration: 2.5 });
    } 
    else if (presetName === 'cradle') {
      gsap.to(this.params, {
        expansion: 1.4,
        swirl: 0.4,
        noiseFreq: 0.2,
        duration: 2.0,
        ease: 'sine.inOut',
      });
      gsap.to(this.camera.position, { z: 28, duration: 2.0 });
    } 
    else if (presetName === 'chaos') {
      gsap.to(this.params, {
        expansion: 1.2,
        swirl: 1.0,
        noiseFreq: 0.6,
        duration: 1.5,
        ease: 'back.out(1.5)',
      });
      gsap.to(this.camera.position, { z: 30, duration: 2.0 });
    }
  }

  /**
   * Double-click shockwave event trigger.
   */
  triggerShockwave() {
    const tl = gsap.timeline();
    
    // Collapse rapidly then explode outward
    tl.to(this.params, {
      expansion: 0.15,
      turbulence: 0.2,
      speed: 4.0,
      duration: 0.4,
      ease: 'power4.in',
    });
    
    tl.to(this.params, {
      expansion: 3.5,
      turbulence: 4.5,
      speed: 0.3,
      size: 0.35,
      duration: 0.8,
      ease: 'expo.out',
      onStart: () => {
        if (this.particleMaterial) {
          this.particleMaterial.size = 0.35;
        }
      }
    });

    tl.to(this.params, {
      expansion: 1.0,
      turbulence: 1.0,
      speed: 1.2,
      size: 0.12,
      duration: 2.5,
      ease: 'sine.inOut',
      onUpdate: () => {
        if (this.particleMaterial) {
          this.particleMaterial.size = this.params.size;
        }
      }
    });
  }

  /**
   * Resets mouse state when it exits the window frame.
   */
  resetMouse() {
    this.mouse.set(-9999, -9999);
  }

  onMouseMove(e) {
    // Convert coordinate to normalized device coordinates (-1 to +1)
    this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }

  onTouchMove(e) {
    if (e.touches.length > 0) {
      this.mouse.x = (e.touches[0].clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(e.touches[0].clientY / window.innerHeight) * 2 + 1;
    }
  }

  onResize() {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  destroy() {
    cancelAnimationFrame(this.animationFrameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('touchmove', this.onTouchMove);
    
    if (this.particles) {
      this.scene.remove(this.particles);
      this.particleGeometry.dispose();
      this.particleMaterial.dispose();
    }
    
    this.renderer.dispose();
  }
}
