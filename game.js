    (() => {
      'use strict';

      // ============================================================
      // 1. AUDIO ENGINE (Compressed Bus, Turbine, Vulcan, RWR, Thunder)
      // ============================================================
      class SoundEngine {
        constructor() {
          this.ctx = null;
          this.master = null;
          this.comp = null;
          this.muted = false;
          this.engineOsc = null;
          this.engineSub = null;
          this.engineGain = null;
          this.noiseBuf = null;
        }
        init() {
          if (this.ctx) {
            if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
            return;
          }
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
          this.comp = this.ctx.createDynamicsCompressor();
          this.comp.threshold.value = -14;
          this.comp.ratio.value = 6;
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.55;
          this.comp.connect(this.master);
          this.master.connect(this.ctx.destination);

          // Shared noise buffer for explosions, missiles, thunder & afterburner
          const len = this.ctx.sampleRate * 1.5;
          this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const data = this.noiseBuf.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

          // Multi-oscillator jet turbine hum
          this.engineOsc = this.ctx.createOscillator();
          this.engineSub = this.ctx.createOscillator();
          this.engineGain = this.ctx.createGain();
          this.engineOsc.type = 'sawtooth';
          this.engineSub.type = 'triangle';
          this.engineOsc.frequency.value = 64;
          this.engineSub.frequency.value = 32;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 220;
          this.engineGain.gain.value = 0.0;
          this.engineOsc.connect(filter);
          this.engineSub.connect(filter);
          filter.connect(this.engineGain);
          this.engineGain.connect(this.comp);
          this.engineOsc.start();
          this.engineSub.start();
        }
        toggleMute() {
          this.muted = !this.muted;
          if (this.master && this.ctx) {
            this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.03);
          }
          return this.muted;
        }
        updateEngine(speed, isNitro, active) {
          if (!this.ctx || !this.engineGain) return;
          const t = this.ctx.currentTime;
          const targetGain = active ? (isNitro ? 0.24 : 0.11) : 0.0;
          const baseF = 50 + (Math.abs(speed) / 220) * (isNitro ? 120 : 66);
          this.engineGain.gain.setTargetAtTime(targetGain, t, 0.08);
          this.engineOsc.frequency.setTargetAtTime(baseF, t, 0.08);
          this.engineSub.frequency.setTargetAtTime(baseF * 0.5, t, 0.08);
        }
        playGun() {
          if (!this.ctx || this.muted) return;
          const t = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(165 + Math.random() * 45, t);
          osc.frequency.exponentialRampToValueAtTime(40, t + 0.055);
          gain.gain.setValueAtTime(0.22, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
          osc.connect(gain); gain.connect(this.comp);
          osc.start(t); osc.stop(t + 0.065);
        }
        playMissile() {
          if (!this.ctx || this.muted || !this.noiseBuf) return;
          const t = this.ctx.currentTime;
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuf;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(750, t);
          filter.frequency.exponentialRampToValueAtTime(160, t + 0.42);
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.38, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
          src.connect(filter); filter.connect(gain); gain.connect(this.comp);
          src.start(t); src.stop(t + 0.44);
        }
        playExplosion(big = true) {
          if (!this.ctx || this.muted || !this.noiseBuf) return;
          const t = this.ctx.currentTime;
          const dur = big ? 0.72 : 0.34;
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuf;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(big ? 480 : 680, t);
          filter.frequency.exponentialRampToValueAtTime(55, t + dur);
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(big ? 0.62 : 0.34, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
          src.connect(filter); filter.connect(gain); gain.connect(this.comp);
          src.start(t); src.stop(t + dur + 0.02);
        }
        playFlare() {
          if (!this.ctx || this.muted || !this.noiseBuf) return;
          const t = this.ctx.currentTime;
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuf;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.setValueAtTime(1800, t);
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.22, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
          src.connect(filter); filter.connect(gain); gain.connect(this.comp);
          src.start(t); src.stop(t + 0.26);
        }
        playRWRBeep(pitch = 1280) {
          if (!this.ctx || this.muted) return;
          const t = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(pitch, t);
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
          osc.connect(gain); gain.connect(this.comp);
          osc.start(t); osc.stop(t + 0.06);
        }
        playSonicBoom() {
          if (!this.ctx || this.muted) return;
          const t = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(140, t);
          osc.frequency.exponentialRampToValueAtTime(32, t + 0.45);
          gain.gain.setValueAtTime(0.45, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
          osc.connect(gain); gain.connect(this.comp);
          osc.start(t); osc.stop(t + 0.5);
        }
        playThunder() {
          if (!this.ctx || this.muted || !this.noiseBuf) return;
          const t = this.ctx.currentTime;
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuf;
          const f = this.ctx.createBiquadFilter();
          f.type = 'lowpass';
          f.frequency.setValueAtTime(180, t);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.01, t);
          g.gain.linearRampToValueAtTime(0.28, t + 0.15);
          g.gain.exponentialRampToValueAtTime(0.001, t + 1.45);
          src.connect(f); f.connect(g); g.connect(this.comp);
          src.start(t); src.stop(t + 1.48);
        }
        playBonus() {
          if (!this.ctx || this.muted) return;
          const t = this.ctx.currentTime;
          [523.25, 659.25, 783.99].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t + idx * 0.055);
            gain.gain.setValueAtTime(0.16, t + idx * 0.055);
            gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.18);
            osc.connect(gain); gain.connect(this.comp);
            osc.start(t + idx * 0.055); osc.stop(t + idx * 0.055 + 0.2);
          });
        }
      }
      const sfx = new SoundEngine();

      // ============================================================
      // 2. CONFIGURATION CONSTANTS (DECLARED ONCE)
      // ============================================================
      const WEATHER = {
        mist:  { skyTop: 0x1b3a4b, skyMid: 0x3b6978, horizon: 0x99b8b8, fog: 0x3b6978, fogDensity: 0.00125, sun: 0xffe4b5, amb: 0x93c5fd, riverDeep: 0x0b3a4a, riverShallow: 0x1b7a7f, sunDir: new THREE.Vector3(0.45, 0.36, -0.82).normalize(), stars: 0.0 },
        storm: { skyTop: 0x09101d, skyMid: 0x1e293b, horizon: 0x334155, fog: 0x1e293b, fogDensity: 0.00185, sun: 0x94a3b8, amb: 0x475569, riverDeep: 0x071a26, riverShallow: 0x164152, sunDir: new THREE.Vector3(0.2, 0.5, -0.84).normalize(), stars: 0.0 },
        dusk:  { skyTop: 0x1f1135, skyMid: 0x7c2d12, horizon: 0xfb923c, fog: 0x6c2e1c, fogDensity: 0.00135, sun: 0xfdba74, amb: 0xfdba74, riverDeep: 0x1e1330, riverShallow: 0x7c341d, sunDir: new THREE.Vector3(0.18, 0.16, -0.96).normalize(), stars: 0.25 },
        night: { skyTop: 0x010308, skyMid: 0x091226, horizon: 0x172554, fog: 0x0a1326, fogDensity: 0.00148, sun: 0xcbd5e1, amb: 0x334155, riverDeep: 0x040b18, riverShallow: 0x0c2e47, sunDir: new THREE.Vector3(-0.35, 0.42, -0.83).normalize(), stars: 1.0 }
      };

      const LIVERIES = {
        teal:    { hull: 0x476678, accent: 0x22d3ee },
        viper:   { hull: 0x8b6b4a, accent: 0xf97316 },
        stealth: { hull: 0x22262f, accent: 0xa855f7 },
        arctic:  { hull: 0xdbe4ee, accent: 0xef4444 }
      };

      const AIRCRAFT = {
        raptor:    { name: 'F-22 RAPTOR',    speed: 122, turn: 1.0,  hull: 100, missileBonus: 0, wingSpan: 9.4,  wingSweep: 0.0,  canards: false, straightWing: false },
        felon:     { name: 'SU-57 FELON',    speed: 126, turn: 1.24, hull: 95,  missileBonus: 1, wingSpan: 10.2, wingSweep: 0.0,  canards: true,  straightWing: false },
        blackbird: { name: 'SR-71 BLACKBIRD',speed: 148, turn: 0.88, hull: 85,  missileBonus: 0, wingSpan: 8.6,  wingSweep: 0.3,  canards: false, straightWing: false },
        warthog:   { name: 'A-10 WARTHOG',   speed: 104, turn: 0.96, hull: 145, missileBonus: 4, wingSpan: 11.4, wingSweep: 0.0,  canards: false, straightWing: true  },
        tomcat:    { name: 'F-14 TOMCAT',    speed: 132, turn: 1.08, hull: 112, missileBonus: 2, wingSpan: 10.8, wingSweep: 0.15, canards: false, straightWing: false }
      };

      const DIFFICULTIES = {
        easy:   { label: 'EASY',   enemySpeed: 74, enemyFireInterval: 2.4, enemyDamage: 9,  rewardMult: 1,   startMissiles: 8, missileTurn: 1.35, missileSpeed: 142 },
        medium: { label: 'MEDIUM', enemySpeed: 92, enemyFireInterval: 1.6, enemyDamage: 13, rewardMult: 1.5, startMissiles: 6, missileTurn: 2.25, missileSpeed: 168 },
        hard:   { label: 'HARD',   enemySpeed: 112, enemyFireInterval: 1.05, enemyDamage: 18, rewardMult: 2, startMissiles: 5, missileTurn: 3.1,  missileSpeed: 192 }
      };

      const QUALITY = {
        high:    { dpr: 1.25, shadows: false, rays: true,  rainCount: 250 },
        extreme: { dpr: 1.75, shadows: true,  rays: true,  rainCount: 550 },
        ultra:   { dpr: 2.0,  shadows: true,  rays: true,  rainCount: 900 }
      };

      let currentMode = 'finish';
      let currentDiffKey = 'medium';
      let currentDiff = DIFFICULTIES.medium;
      let currentPlaneKey = 'raptor';
      let currentLiveryKey = 'teal';
      let currentWeatherKey = 'mist';
      let selectedWeatherKey = 'mist';
      let currentQualityKey = 'ultra';
      let cameraMode = 0; // 0: Chase, 1: Wide Tactical, 2: Cockpit

      // ============================================================
      // 3. THREE.JS RENDERER, LIGHTING & PROCEDURAL SHADERS
      // ============================================================
      const canvas = document.getElementById('game-canvas');
      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      } catch (err) {
        document.getElementById('webgl-error').classList.remove('hidden');
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY.extreme.dpr));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.32;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.5, 2200);
      camera.position.set(0, 56, 36);

      scene.background = new THREE.Color(WEATHER.mist.skyMid);
      scene.fog = new THREE.FogExp2(WEATHER.mist.fog, WEATHER.mist.fogDensity);

      // 3-Point Atmospheric Lighting Rig
      const hemiLight = new THREE.HemisphereLight(WEATHER.mist.amb, 0x1b4332, 0.95);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(WEATHER.mist.sun, 1.75);
      sunLight.position.set(160, 220, -180);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.bias = -0.00018;
      sunLight.shadow.normalBias = 0.035;
      sunLight.shadow.radius = 3;
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 650;
      const sd = 140;
      sunLight.shadow.camera.left = -sd; sunLight.shadow.camera.right = sd;
      sunLight.shadow.camera.top = sd;   sunLight.shadow.camera.bottom = -sd;
      scene.add(sunLight);

      // Cool cyan river-bounce fill light illuminating jet belly from below
      const riverBounce = new THREE.DirectionalLight(0x38bdf8, 0.65);
      riverBounce.position.set(0, -80, 0);
      scene.add(riverBounce);

      // Custom GLSL Procedural Sky Dome (Rayleigh/Mie + Sun/Moon + Clouds + Stars)
      const skyUniforms = {
        uTime: { value: 0 },
        uTopColor: { value: new THREE.Color(WEATHER.mist.skyTop) },
        uMidColor: { value: new THREE.Color(WEATHER.mist.skyMid) },
        uHorizonColor: { value: new THREE.Color(WEATHER.mist.horizon) },
        uSunDir: { value: WEATHER.mist.sunDir.clone() },
        uSunColor: { value: new THREE.Color(WEATHER.mist.sun) },
        uStars: { value: WEATHER.mist.stars },
        uLightning: { value: 0.0 }
      };
      const skyMat = new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vWorldDir;
          void main() {
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uTopColor;
          uniform vec3 uMidColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          uniform float uStars;
          uniform float uLightning;
          varying vec3 vWorldDir;

          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                       mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
          }
          float fbm(vec2 p) {
            float v = 0.0, a = 0.5;
            for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.04; a *= 0.5; }
            return v;
          }
          void main() {
            vec3 d = normalize(vWorldDir);
            float h = clamp(d.y, 0.0, 1.0);
            vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.35, h));
            col = mix(col, uTopColor, smoothstep(0.28, 0.92, h));

            // Sun / Moon disc & Mie halo
            float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
            col += uSunColor * pow(sunDot, 12.0) * 0.35;
            col += uSunColor * smoothstep(0.996, 0.999, sunDot) * 1.4;

            // Drifting multi-octave cloud deck
            if (d.y > 0.04) {
              vec2 uv = d.xz / (d.y + 0.16) * 1.4 + vec2(uTime * 0.015, uTime * 0.008);
              float c = smoothstep(0.46, 0.78, fbm(uv));
              col = mix(col, mix(uSunColor, vec3(0.95), 0.35) * (0.65 + uLightning * 0.8), c * smoothstep(0.04, 0.25, d.y) * 0.45);
            }

            // Starfield in Dusk / Night
            if (uStars > 0.01 && d.y > 0.08) {
              vec2 sg = floor(d.xz / (d.y + 0.1) * 140.0);
              float s = step(0.994, hash(sg)) * (0.6 + 0.4 * sin(uTime * 3.0 + hash(sg + 1.0) * 20.0));
              col += vec3(s) * uStars * smoothstep(0.08, 0.45, d.y);
            }

            col += vec3(0.75, 0.88, 1.0) * uLightning * 0.45;
            gl_FragColor = vec4(col, 1.0);
          }
        `
      });
      const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 20), skyMat);
      scene.add(skyDome);

      // Custom GLSL Reflective Animated River Shader
      const riverUniforms = {
        uTime: { value: 0 },
        uDeepColor: { value: new THREE.Color(WEATHER.mist.riverDeep) },
        uShallowColor: { value: new THREE.Color(WEATHER.mist.riverShallow) },
        uSkyColor: { value: new THREE.Color(WEATHER.mist.horizon) },
        uSunColor: { value: new THREE.Color(WEATHER.mist.sun) },
        uSunDir: { value: WEATHER.mist.sunDir.clone() },
        uPlayerPos: { value: new THREE.Vector3(0, 48, 0) }
      };
      const riverMat = new THREE.ShaderMaterial({
        uniforms: riverUniforms,
        vertexShader: `
          varying vec3 vWorldPos;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uDeepColor;
          uniform vec3 uShallowColor;
          uniform vec3 uSkyColor;
          uniform vec3 uSunColor;
          uniform vec3 uSunDir;
          uniform vec3 uPlayerPos;
          varying vec3 vWorldPos;
          varying vec2 vUv;

          void main() {
            float edge = abs(vWorldPos.x) / 145.0;
            float w1 = sin(vWorldPos.x * 0.14 + uTime * 2.1 + vWorldPos.z * 0.08) * 0.5;
            float w2 = cos(vWorldPos.z * 0.18 - uTime * 2.9 + vWorldPos.x * 0.07) * 0.5;
            float ripple = (w1 + w2) * 0.5;

            vec3 waterCol = mix(uDeepColor, uShallowColor, smoothstep(0.32, 0.88, edge) + ripple * 0.08);

            // Shoreline foam & darkened canyon bank shadow
            float foam = smoothstep(0.84, 0.96, edge + ripple * 0.06);
            waterCol = mix(waterCol, vec3(0.82, 0.96, 0.98), foam * 0.48);
            waterCol *= 1.0 - smoothstep(0.75, 1.08, edge) * 0.55;

            // Fresnel sky reflection
            vec3 viewDir = normalize(uPlayerPos - vWorldPos);
            vec3 norm = normalize(vec3(ripple * 0.14, 1.0, (w1 - w2) * 0.14));
            float fresnel = pow(1.0 - max(dot(viewDir, norm), 0.0), 3.0);
            waterCol = mix(waterCol, uSkyColor, fresnel * 0.58);

            // Directional sun specular glitter trail
            vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
            float spec = pow(max(dot(norm, halfVec), 0.0), 48.0);
            waterCol += uSunColor * spec * 1.15;

            // Atmospheric fog fade
            float dist = length(vWorldPos - uPlayerPos);
            float fogAmt = 1.0 - exp(-pow(dist * 0.0012, 2.0));
            waterCol = mix(waterCol, uSkyColor, clamp(fogAmt, 0.0, 1.0));

            gl_FragColor = vec4(waterCol, 1.0);
          }
        `
      });
      const riverGeo = new THREE.PlaneGeometry(360, 3400, 1, 1);
      riverGeo.rotateX(-Math.PI / 2);
      const river = new THREE.Mesh(riverGeo, riverMat);
      river.position.set(0, 0, -1200);
      scene.add(river);

      // Procedural Stratified Rock PBR Texture + BumpMap
      function makeRockTextures() {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#535852';
        ctx.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 5) {
          const v = 70 + Math.sin(y * 0.16) * 22 + Math.random() * 16;
          ctx.fillStyle = y > 210 ? 'rgba(28, 36, 38, 0.92)' : `rgb(${Math.floor(v * 1.08)},${Math.floor(v)},${Math.floor(v * 0.86)})`;
          ctx.fillRect(0, y, 256, 5);
        }
        for (let i = 0; i < 420; i++) {
          ctx.fillStyle = Math.random() < 0.42 ? 'rgba(46, 98, 56, 0.45)' : 'rgba(22, 26, 24, 0.32)';
          ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 200, 4 + Math.random() * 14, 0, Math.PI * 2); ctx.fill();
        }
        const map = new THREE.CanvasTexture(c);
        map.wrapS = map.wrapT = THREE.RepeatWrapping;
        return map;
      }

      function makeHullPanelTexture() {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#d4d8dd';
        ctx.fillRect(0, 0, 128, 128);
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 128; i += 32) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        return tex;
      }

      const rockMap = makeRockTextures();
      const hullBump = makeHullPanelTexture();
      const rockMat = new THREE.MeshStandardMaterial({ map: rockMap, bumpMap: rockMap, bumpScale: 1.6, roughness: 0.9, metalness: 0.06 });
      const foliageMat = new THREE.MeshStandardMaterial({ color: 0x264c2e, roughness: 0.88, metalness: 0.04 });

      // Volumetric God Ray light shafts
      const rays = [];
      const rayMat = new THREE.MeshBasicMaterial({
        color: 0xffe4b5,
        transparent: true,
        opacity: 0.068,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });
      for (let i = 0; i < 10; i++) {
        const ray = new THREE.Mesh(new THREE.ConeGeometry(44, 350, 10, 1, true), rayMat);
        ray.position.set((Math.random() - 0.5) * 190, 145, -i * 220 - 120);
        ray.rotation.z = -0.34;
        scene.add(ray);
        rays.push(ray);
      }

      // Storm Rain Streaks System
      const MAX_RAIN = 900;
      const rainGeo = new THREE.BufferGeometry();
      const rainPos = new Float32Array(MAX_RAIN * 3);
      for (let i = 0; i < MAX_RAIN; i++) {
        rainPos[i * 3] = (Math.random() - 0.5) * 260;
        rainPos[i * 3 + 1] = Math.random() * 140;
        rainPos[i * 3 + 2] = (Math.random() - 0.5) * 260;
      }
      rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
      const rainPoints = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xcbd5e1, size: 1.2, transparent: true, opacity: 0.45 }));
      rainPoints.visible = false;
      scene.add(rainPoints);

      // ============================================================
      // 4. STRATIFIED KARST TOWERS, HILLS, DEPOTS & SHARED POOLING
      // ============================================================
      const WORLD_SPAN_Z = 1850;
      const FINISH_DISTANCE = 3500;
      const towers = [];
      const hills = [];

      function buildKarstTower(x, z) {
        const g = new THREE.Group();
        const r = 15 + Math.random() * 18;
        const h = 86 + Math.random() * 116;

        const geo = new THREE.CylinderGeometry(r * 0.52, r * 1.18, h, 9, 5);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
          const strata = Math.sin(vy * 0.14) * 2.2 + (Math.random() - 0.5) * 2.8;
          pos.setX(i, vx + Math.sign(vx || 1) * strata * 0.5);
          pos.setZ(i, vz + Math.sign(vz || 1) * strata * 0.5);
        }
        geo.computeVertexNormals();
        const cliff = new THREE.Mesh(geo, rockMat);
        cliff.position.y = h * 0.5 - 6;
        cliff.castShadow = true;
        cliff.receiveShadow = true;
        g.add(cliff);

        // Emerald mossy ledge cap + jungle canopy clusters
        const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.72, 0), foliageMat);
        cap.scale.set(1.1, 0.45, 1.1);
        cap.position.y = h - 4;
        g.add(cap);

        g.position.set(x, 0, z);
        g.userData = { radius: r * 0.86, height: h - 3 };
        scene.add(g);
        return g;
      }

      for (let i = 0; i < 42; i++) {
        const z = -i * (WORLD_SPAN_Z / 42) - 80;
        const side = i % 2 === 0 ? -1 : 1;
        towers.push(buildKarstTower(side * (66 + Math.random() * 118), z));
      }

      // Flanking organic mountain ridges
      for (let i = 0; i < 24; i++) {
        const z = -i * (WORLD_SPAN_Z / 12) + 80;
        const side = i % 2 === 0 ? -1 : 1;
        const hRad = 96 + Math.random() * 48;
        const hHeight = 155 + Math.random() * 120;
        const hill = new THREE.Mesh(new THREE.ConeGeometry(hRad, hHeight, 10, 3), rockMat);
        hill.position.set(side * (175 + Math.random() * 52), hHeight * 0.34 - 14, z);
        hill.scale.z = 1.65;
        scene.add(hill);
        hills.push(hill);
      }

      // Finish Extraction Arch
      const finishArch = new THREE.Group();
      const archRing = new THREE.Mesh(new THREE.TorusGeometry(68, 4.5, 12, 36, Math.PI), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
      archRing.position.y = 4;
      finishArch.add(archRing);
      finishArch.position.set(0, 0, -FINISH_DISTANCE);
      scene.add(finishArch);

      // Shared Particle Geometry (capped pool for high FPS)
      const sharedSphereGeo = new THREE.SphereGeometry(1, 6, 6);
      const sharedBulletGeo = new THREE.BoxGeometry(0.28, 0.28, 3.4);
      const sharedBulletMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

      // ============================================================
      // 4B. SHARED RESOURCE REGISTRY & SAFE DISPOSAL HELPER
      // ============================================================
      const SHARED_GEOS = new Set([sharedSphereGeo, sharedBulletGeo]);
      const SHARED_MATS = new Set([rockMat, foliageMat, sharedBulletMat]);
      const SHARED_TEXTURES = new Set([rockMap, hullBump]);

      function registerSharedGeo(geo) { SHARED_GEOS.add(geo); return geo; }
      function registerSharedMat(mat) { SHARED_MATS.add(mat); return mat; }

      // Cached shared dynamic entity geometries & static materials
      const sharedPlayerMissileGeo = registerSharedGeo(new THREE.CylinderGeometry(0.28, 0.35, 3.6, 8).rotateX(Math.PI / 2));
      const sharedPlayerMissileMatHoming = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      const sharedPlayerMissileMatDumb = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      const sharedAllyMissileGeo = registerSharedGeo(new THREE.CylinderGeometry(0.24, 0.3, 3.2, 8).rotateX(Math.PI / 2));
      const sharedAllyMissileMat = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0x34d399 }));
      const sharedFlareMat = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      const sharedBarrierGeo = registerSharedGeo(new THREE.TorusGeometry(15, 0.95, 10, 28));
      const sharedBarrierMat = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.85 }));
      const sharedDepotTankGeo = registerSharedGeo(new THREE.CylinderGeometry(4.5, 4.5, 11, 10));
      const sharedDepotMatRed = registerSharedMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }));
      const sharedDepotMatWhite = registerSharedMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }));

      // Shared enemy missile sub-part geometries & materials
      const mslBodyGeo = registerSharedGeo(new THREE.CylinderGeometry(0.28, 0.34, 4.4, 8).rotateX(Math.PI / 2));
      const mslCollarGeo = registerSharedGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.4, 8).rotateX(Math.PI / 2));
      const mslNoseGeo = registerSharedGeo(new THREE.ConeGeometry(0.28, 1.2, 8).rotateX(-Math.PI / 2));
      const mslFinHGeo = registerSharedGeo(new THREE.BoxGeometry(1.45, 0.08, 0.85));
      const mslFinVGeo = registerSharedGeo(new THREE.BoxGeometry(0.08, 1.45, 0.85));
      const mslExhaustGeo = registerSharedGeo(new THREE.ConeGeometry(0.34, 2.8, 8).rotateX(Math.PI / 2));
      const mslBodyMat = registerSharedMat(new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.78, roughness: 0.25 }));
      const mslCollarMat = registerSharedMat(new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.9, roughness: 0.2 }));
      const mslNoseMat = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0xff3b3b }));
      const mslFinMat = registerSharedMat(new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.7, roughness: 0.35 }));
      const mslExhaustMat = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0xffa62b, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending }));

      // Safely remove and dispose any non-shared GPU buffers & materials in a dynamic object tree
      function disposeDynamicObject(obj) {
        if (!obj) return;
        if (obj.parent) obj.parent.remove(obj);
        const disposedGeos = new Set();
        const disposedMats = new Set();
        obj.traverse((child) => {
          if (child.userData && child.userData.pooled) return;
          if (child.geometry && !SHARED_GEOS.has(child.geometry) && !disposedGeos.has(child.geometry)) {
            disposedGeos.add(child.geometry);
            child.geometry.dispose();
          }
          if (child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            for (const mat of mats) {
              if (!mat || SHARED_MATS.has(mat) || disposedMats.has(mat)) continue;
              // Never dispose long-lived shared textures (e.g., hullBump, rockMap)
              ['map', 'bumpMap', 'normalMap', 'emissiveMap', 'roughnessMap', 'metalnessMap'].forEach((slot) => {
                const tex = mat[slot];
                if (tex && !SHARED_TEXTURES.has(tex) && tex.userData && tex.userData.dynamic) {
                  tex.dispose();
                }
              });
              disposedMats.add(mat);
              mat.dispose();
            }
          }
        });
      }

      // ============================================================
      // 5. MULTI-PART AAA SCULPTED FIGHTER JET (EXTRUDED SWEPT WINGS) & MISSILE BUILDERS
      // ============================================================
      // Shared static aircraft sub-part geometries & materials
      const sharedCanopyGeo = registerSharedGeo(new THREE.SphereGeometry(0.72, 12, 8));
      const sharedIntakeGeo = registerSharedGeo(new THREE.BoxGeometry(0.55, 0.65, 2.8));
      const sharedPitotGeo = registerSharedGeo(new THREE.CylinderGeometry(0.03, 0.04, 1.2, 6).rotateX(Math.PI / 2));
      const sharedStrobeGeo = registerSharedGeo(new THREE.SphereGeometry(0.16, 6, 6));
      const sharedBurnOuterGeo = registerSharedGeo(new THREE.ConeGeometry(0.36, 3.2, 8).rotateX(Math.PI / 2));
      const sharedBurnInnerGeo = registerSharedGeo(new THREE.ConeGeometry(0.18, 1.8, 8).rotateX(Math.PI / 2));
      const sharedVaporGeo = registerSharedGeo(new THREE.ConeGeometry(4.8, 6.2, 16, 1, true).rotateX(Math.PI / 2));
      const sharedNacelleGeo = registerSharedGeo(new THREE.CylinderGeometry(0.58, 0.52, 3.2, 10).rotateX(Math.PI / 2));
      const sharedSpikeGeo = registerSharedGeo(new THREE.ConeGeometry(0.45, 1.6, 8).rotateX(-Math.PI / 2));

      const sharedStrobeLMat = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0xff2b2b }));
      const sharedStrobeRMat = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0x22c55e }));
      const sharedBurnInnerMat = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending }));
      const sharedBurnOuterMats = {
        player: registerSharedMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })),
        ally:   registerSharedMat(new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })),
        enemy:  registerSharedMat(new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending }))
      };
      const sharedCanopyMats = {
        friendly: registerSharedMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.92, roughness: 0.08, transparent: true, opacity: 0.78 })),
        enemy:    registerSharedMat(new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.92, roughness: 0.08, transparent: true, opacity: 0.78 }))
      };

      // Helpers: Extruded swept wings (rotateX(+PI/2) maps shape -Y -> world -Z forward, shape +Y -> world +Z rear)
      function createExtrudedPlanformGeo(pointsCCW, thickness = 0.16) {
        const shape = new THREE.Shape();
        shape.moveTo(pointsCCW[0][0], pointsCCW[0][1]);
        for (let i = 1; i < pointsCCW.length; i++) shape.lineTo(pointsCCW[i][0], pointsCCW[i][1]);
        shape.closePath();
        const geo = new THREE.ExtrudeGeometry(shape, {
          depth: thickness,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.05,
          bevelSegments: 1
        });
        // Center extrusion along local Z before rotating so thickness is centered around Y = 0
        geo.translate(0, 0, -thickness * 0.5);
        geo.rotateX(Math.PI / 2);
        geo.computeVertexNormals();
        return registerSharedGeo(geo);
      }

      // Helpers: Extruded vertical tail fin (rotateY(-PI/2) maps shape -X -> world -Z forward, shape +X -> world +Z rear, shape +Y -> world +Y up)
      function createExtrudedFinGeo(rootFront, rootRear, topFront, topRear, height, thickness = 0.14) {
        const shape = new THREE.Shape();
        shape.moveTo(rootFront, 0);
        shape.lineTo(rootRear, 0);
        shape.lineTo(topRear, height);
        shape.lineTo(topFront, height);
        shape.closePath();
        const geo = new THREE.ExtrudeGeometry(shape, {
          depth: thickness,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.03,
          bevelSegments: 1
        });
        geo.translate(0, 0, -thickness * 0.5);
        geo.rotateY(-Math.PI / 2);
        geo.computeVertexNormals();
        return registerSharedGeo(geo);
      }

      // Cached extruded geometry packs per aircraft class (built once, zero runtime allocation)
      const AIRCRAFT_GEO_CACHE = {};
      function getAircraftGeos(planeKey) {
        if (AIRCRAFT_GEO_CACHE[planeKey]) return AIRCRAFT_GEO_CACHE[planeKey];
        const spec = AIRCRAFT[planeKey] || AIRCRAFT.raptor;
        const fuselageLen = planeKey === 'blackbird' ? 8.2 : planeKey === 'warthog' ? 6.6 : 6.2;
        const noseLen = planeKey === 'blackbird' ? 4.4 : planeKey === 'warthog' ? 2.6 : 3.4;
        const fuselage = registerSharedGeo(new THREE.CylinderGeometry(0.55, 1.02, fuselageLen, 8).rotateX(Math.PI / 2));
        const nose = registerSharedGeo(new THREE.ConeGeometry(0.55, noseLen, 8).rotateX(-Math.PI / 2));

        let wingPoints, wingY = -0.04, stabGeo = null, canardGeo = null, finGeo, finCant = 0.28, finX = 1.15, finY = 0.45, finZ = 2.4;
        let aileronX = spec.wingSpan * 0.34, aileronZ = 2.0, aileronW = 2.2, tipOffset;

        if (planeKey === 'felon') {
          wingPoints = [[0, -2.25], [5.2, 1.05], [5.2, 2.05], [1.75, 2.65], [0, 1.95], [-1.75, 2.65], [-5.2, 2.05], [-5.2, 1.05]];
          canardGeo = createExtrudedPlanformGeo([[0, -0.75], [2.25, 0.25], [2.25, 0.72], [0.55, 0.55], [-0.55, 0.55], [-2.25, 0.72], [-2.25, 0.25]], 0.1);
          stabGeo = createExtrudedPlanformGeo([[0, -0.7], [3.05, 0.7], [3.05, 1.35], [0.85, 1.05], [-0.85, 1.05], [-3.05, 1.35], [-3.05, 0.7]], 0.11);
          finGeo = createExtrudedFinGeo(-1.2, 0.9, 0.25, 1.35, 2.05);
          finCant = 0.34; finX = 1.25; finY = 0.38; finZ = 2.6;
          aileronX = 3.5; aileronZ = 2.38; aileronW = 2.3;
          tipOffset = { x: 5.1, y: wingY, z: 1.55 };
        } else if (planeKey === 'blackbird') {
          wingPoints = [[0, -3.9], [1.55, -0.9], [4.4, 2.35], [4.4, 3.45], [1.45, 3.25], [0, 3.0], [-1.45, 3.25], [-4.4, 3.45], [-4.4, 2.35], [-1.55, -0.9]];
          finGeo = createExtrudedFinGeo(-1.35, 0.85, 0.15, 1.45, 1.95);
          finCant = -0.24; finX = 2.35; finY = 0.42; finZ = 2.55;
          aileronX = 2.8; aileronZ = 3.48; aileronW = 2.0;
          tipOffset = { x: 4.35, y: wingY, z: 2.9 };
        } else if (planeKey === 'warthog') {
          wingY = 0.24;
          wingPoints = [[0, -1.05], [5.85, -0.42], [5.85, 0.82], [1.25, 1.12], [-1.25, 1.12], [-5.85, 0.82], [-5.85, -0.42]];
          stabGeo = createExtrudedPlanformGeo([[0, -0.55], [2.75, -0.35], [2.75, 0.6], [-2.75, 0.6], [-2.75, -0.35]], 0.12);
          finGeo = createExtrudedFinGeo(-0.75, 0.78, -0.35, 0.9, 1.95);
          finCant = 0.0; finX = 2.65; finY = 0.25; finZ = 3.15;
          aileronX = 4.25; aileronZ = 1.02; aileronW = 2.4;
          tipOffset = { x: 5.8, y: wingY, z: 0.25 };
        } else if (planeKey === 'tomcat') {
          wingPoints = [[0, -1.85], [5.5, 1.45], [5.5, 2.35], [1.55, 1.85], [0, 1.65], [-1.55, 1.85], [-5.5, 2.35], [-5.5, 1.45]];
          stabGeo = createExtrudedPlanformGeo([[0, -0.75], [3.15, 0.75], [3.15, 1.45], [0.85, 1.1], [-0.85, 1.1], [-3.15, 1.45], [-3.15, 0.75]], 0.11);
          finGeo = createExtrudedFinGeo(-1.25, 0.95, 0.15, 1.35, 2.25);
          finCant = 0.14; finX = 1.28; finY = 0.42; finZ = 2.6;
          aileronX = 3.7; aileronZ = 2.25; aileronW = 2.2;
          tipOffset = { x: 5.4, y: wingY, z: 1.9 };
        } else {
          // F-22 Raptor default diamond stealth wing
          wingPoints = [[0, -2.05], [1.45, -0.7], [4.8, 1.28], [4.8, 2.15], [1.65, 2.48], [0, 1.8], [-1.65, 2.48], [-4.8, 2.15], [-4.8, 1.28], [-1.45, -0.7]];
          stabGeo = createExtrudedPlanformGeo([[0, -0.68], [2.85, 0.65], [2.85, 1.3], [0.8, 1.02], [-0.8, 1.02], [-2.85, 1.3], [-2.85, 0.65]], 0.11);
          finGeo = createExtrudedFinGeo(-1.15, 0.85, 0.25, 1.28, 2.12);
          finCant = 0.30; finX = 1.18; finY = 0.42; finZ = 2.5;
          aileronX = 3.25; aileronZ = 2.38; aileronW = 2.2;
          tipOffset = { x: 4.75, y: wingY, z: 1.72 };
        }

        const wingGeo = createExtrudedPlanformGeo(wingPoints, 0.16);
        const aileronGeo = registerSharedGeo(new THREE.BoxGeometry(aileronW, 0.11, 0.56));
        AIRCRAFT_GEO_CACHE[planeKey] = {
          fuselageLen, noseLen, fuselage, nose, wingGeo, wingY, stabGeo, canardGeo,
          finGeo, finCant, finX, finY, finZ, aileronGeo, aileronX, aileronZ, tipOffset
        };
        return AIRCRAFT_GEO_CACHE[planeKey];
      }

      function buildFighterJet(isEnemy = false, isAlly = false, planeKey = 'raptor') {
        const geos = getAircraftGeos(planeKey);
        const g = new THREE.Group();
        const pal = isEnemy
          ? { hull: 0x1b1e24, accent: 0xef4444 }
          : isAlly
            ? { hull: 0x385c47, accent: 0x34d399 }
            : LIVERIES[currentLiveryKey];

        // Per-jet hull & accent materials (disposed safely on removal; shared hullBump texture skipped)
        const hullMat = new THREE.MeshStandardMaterial({
          color: pal.hull,
          bumpMap: hullBump,
          bumpScale: 0.1,
          metalness: 0.76,
          roughness: 0.24
        });
        const accentMat = new THREE.MeshStandardMaterial({
          color: pal.accent,
          metalness: 0.58,
          roughness: 0.22,
          emissive: pal.accent,
          emissiveIntensity: 0.34
        });

        // Sculpted chined fuselage + nose cone + pitot probe
        const fuselage = new THREE.Mesh(geos.fuselage, hullMat);
        fuselage.castShadow = true;
        g.add(fuselage);

        const nose = new THREE.Mesh(geos.nose, accentMat);
        nose.position.z = -(geos.fuselageLen * 0.5 + geos.noseLen * 0.5 - 0.05);
        g.add(nose);

        const pitot = new THREE.Mesh(sharedPitotGeo, hullMat);
        pitot.position.z = nose.position.z - geos.noseLen * 0.5 - 0.45;
        g.add(pitot);

        // Twin side air intakes
        [-1.02, 1.02].forEach((x) => {
          const intake = new THREE.Mesh(sharedIntakeGeo, hullMat);
          intake.position.set(x, -0.14, -0.5);
          g.add(intake);
        });

        // Class-specific twin engine pods (SR-71 mid-wing shock spikes / A-10 high rear turbofans)
        if (planeKey === 'blackbird') {
          [-2.35, 2.35].forEach((x) => {
            const pod = new THREE.Mesh(sharedNacelleGeo, hullMat);
            pod.position.set(x, 0.08, 1.45);
            const spike = new THREE.Mesh(sharedSpikeGeo, accentMat);
            spike.position.set(x, 0.08, -0.8);
            g.add(pod, spike);
          });
        } else if (planeKey === 'warthog') {
          [-1.55, 1.55].forEach((x) => {
            const pod = new THREE.Mesh(sharedNacelleGeo, hullMat);
            pod.scale.set(0.9, 0.9, 0.78);
            pod.position.set(x, 0.78, 2.05);
            g.add(pod);
          });
        }

        // Forward swept canards (Su-57 Felon)
        if (geos.canardGeo) {
          const canard = new THREE.Mesh(geos.canardGeo, accentMat);
          canard.position.set(0, 0.05, -2.45);
          g.add(canard);
        }

        // Extruded swept main wing
        const wings = new THREE.Mesh(geos.wingGeo, hullMat);
        wings.position.set(0, geos.wingY, 0);
        wings.castShadow = true;
        g.add(wings);

        // Articulated flaperons / ailerons aligned to trailing edge
        const aileronL = new THREE.Mesh(geos.aileronGeo, accentMat);
        aileronL.position.set(-geos.aileronX, geos.wingY, geos.aileronZ);
        const aileronR = new THREE.Mesh(geos.aileronGeo, accentMat);
        aileronR.position.set(geos.aileronX, geos.wingY, geos.aileronZ);
        g.add(aileronL, aileronR);

        // Rear horizontal stabilators / tailplane
        if (geos.stabGeo) {
          const stab = new THREE.Mesh(geos.stabGeo, hullMat);
          stab.position.set(0, planeKey === 'warthog' ? 0.25 : 0.0, 3.05);
          g.add(stab);
        }

        // Extruded canted twin vertical stabilizers
        const finL = new THREE.Mesh(geos.finGeo, accentMat);
        finL.position.set(-geos.finX, geos.finY, geos.finZ);
        finL.rotation.z = geos.finCant;
        const finR = new THREE.Mesh(geos.finGeo, accentMat);
        finR.position.set(geos.finX, geos.finY, geos.finZ);
        finR.rotation.z = -geos.finCant;
        g.add(finL, finR);

        // Tinted bubble canopy
        const canopy = new THREE.Mesh(sharedCanopyGeo, isEnemy ? sharedCanopyMats.enemy : sharedCanopyMats.friendly);
        canopy.scale.set(0.78, 0.62, 2.25);
        canopy.position.set(0, 0.62, -1.3);
        g.add(canopy);

        // Port/Starboard wingtip navigation strobes aligned to extruded wingtips
        const strobeL = new THREE.Mesh(sharedStrobeGeo, sharedStrobeLMat);
        strobeL.position.set(-geos.tipOffset.x, geos.tipOffset.y, geos.tipOffset.z);
        const strobeR = new THREE.Mesh(sharedStrobeGeo, sharedStrobeRMat);
        strobeR.position.set(geos.tipOffset.x, geos.tipOffset.y, geos.tipOffset.z);
        g.add(strobeL, strobeR);

        // Dual layered volumetric afterburner cones
        const burnOuterMat = isEnemy ? sharedBurnOuterMats.enemy : isAlly ? sharedBurnOuterMats.ally : sharedBurnOuterMats.player;
        const makeBurner = (x, y = 0, z = 4.35) => {
          const bg = new THREE.Group();
          const outer = new THREE.Mesh(sharedBurnOuterGeo, burnOuterMat);
          const inner = new THREE.Mesh(sharedBurnInnerGeo, sharedBurnInnerMat);
          inner.position.z = -0.5;
          bg.add(outer, inner);
          bg.position.set(x, y, z);
          return bg;
        };
        const burnL = makeBurner(planeKey === 'blackbird' ? -2.35 : planeKey === 'warthog' ? -1.55 : -0.46, planeKey === 'warthog' ? 0.78 : 0, planeKey === 'warthog' ? 4.25 : 4.35);
        const burnR = makeBurner(planeKey === 'blackbird' ? 2.35 : planeKey === 'warthog' ? 1.55 : 0.46, planeKey === 'warthog' ? 0.78 : 0, planeKey === 'warthog' ? 4.25 : 4.35);
        g.add(burnL, burnR);

        // Translucent Mach shockwave vapor cone (per-jet opacity material, disposed cleanly on removal)
        const vaporCone = new THREE.Mesh(
          sharedVaporGeo,
          new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
        );
        vaporCone.position.z = 0.6;
        g.add(vaporCone);

        g.userData = { hullMat, accentMat, burnL, burnR, aileronL, aileronR, vaporCone, strobeL, strobeR, tipOffset: geos.tipOffset };
        return g;
      }

      // Multi-part realistic 3D Enemy Missile (uses shared pooled geometries & materials)
      function buildEnemyMissile() {
        const g = new THREE.Group();
        const body = new THREE.Mesh(mslBodyGeo, mslBodyMat);
        const collar = new THREE.Mesh(mslCollarGeo, mslCollarMat);
        collar.position.z = -0.8;
        const nose = new THREE.Mesh(mslNoseGeo, mslNoseMat);
        nose.position.z = -2.8;
        const finH = new THREE.Mesh(mslFinHGeo, mslFinMat);
        finH.position.z = 1.65;
        const finV = new THREE.Mesh(mslFinVGeo, mslFinMat);
        finV.position.z = 1.65;
        const exhaust = new THREE.Mesh(mslExhaustGeo, mslExhaustMat);
        exhaust.position.z = 3.5;
        g.add(body, collar, nose, finH, finV, exhaust);
        return g;
      }

      let player = buildFighterJet(false, false, currentPlaneKey);
      player.position.set(0, 48, 0);
      scene.add(player);

      function rebuildPlayerJet(planeKey) {
        currentPlaneKey = planeKey;
        const prevPos = player.position.clone();
        const prevRot = player.rotation.clone();
        disposeDynamicObject(player);
        player = buildFighterJet(false, false, currentPlaneKey);
        player.position.copy(prevPos);
        player.rotation.copy(prevRot);
        player.visible = (cameraMode !== 2);
        scene.add(player);
        const s = AIRCRAFT[currentPlaneKey];
        document.getElementById('plane-stats-bar').innerHTML =
          `<span>SPD <b class="text-sky-300">${s.speed}</b></span>` +
          `<span>AGI <b class="text-emerald-300">${s.turn.toFixed(2)}</b></span>` +
          `<span>HULL <b class="text-amber-300">${s.hull}</b></span>` +
          `<span>MSL <b class="text-orange-300">+${s.missileBonus}</b></span>`;
      }

      // Holographic Ghost Replay Jet
      const ghostJet = new THREE.Mesh(
        new THREE.ConeGeometry(1.8, 7.5, 6).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.42 })
      );
      ghostJet.visible = false;
      scene.add(ghostJet);

      function applyLivery(key) {
        currentLiveryKey = key;
        const pal = LIVERIES[key];
        player.userData.hullMat.color.setHex(pal.hull);
        player.userData.accentMat.color.setHex(pal.accent);
        player.userData.accentMat.emissive.setHex(pal.accent);
      }

      function applyWeather(key) {
        currentWeatherKey = key;
        selectedWeatherKey = key;
        const w = WEATHER[key];
        scene.background.setHex(w.skyMid);
        scene.fog.color.setHex(w.fog);
        scene.fog.density = w.fogDensity;
        sunLight.color.setHex(w.sun);
        hemiLight.color.setHex(w.amb);
        skyUniforms.uTopColor.value.setHex(w.skyTop);
        skyUniforms.uMidColor.value.setHex(w.skyMid);
        skyUniforms.uHorizonColor.value.setHex(w.horizon);
        skyUniforms.uSunColor.value.setHex(w.sun);
        skyUniforms.uSunDir.value.copy(w.sunDir);
        skyUniforms.uStars.value = w.stars;
        riverUniforms.uDeepColor.value.setHex(w.riverDeep);
        riverUniforms.uShallowColor.value.setHex(w.riverShallow);
        riverUniforms.uSkyColor.value.setHex(w.horizon);
        riverUniforms.uSunColor.value.setHex(w.sun);
        riverUniforms.uSunDir.value.copy(w.sunDir);
        rainPoints.visible = (key === 'storm');
      }

      function applyQuality(key) {
        currentQualityKey = key;
        const q = QUALITY[key];
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.dpr));
        renderer.shadowMap.enabled = q.shadows;
        sunLight.castShadow = q.shadows;
        rays.forEach(r => r.visible = q.rays);
      }

      // ============================================================
      // 6. GAME STATE, ENTITIES & CONTROLS
      // ============================================================
      const STATE = { MENU: 'MENU', PLAYING: 'PLAYING', PAUSED: 'PAUSED', GAMEOVER: 'GAMEOVER' };
      let gameState = STATE.MENU;
      let upgradeSystems = null;

      const enemies = [];
      const allies = [];
      const playerBullets = [];
      const playerMissiles = [];
      const enemyProjectiles = [];
      const barriers = [];
      const depots = [];
      const flares = [];
      const particles = [];

      const BOT_CALLSIGNS = ['VIPER-X', 'GHOST-9', 'REAPER', 'SHADOW', 'KESTREL', 'NOMAD'];
      const MAX_PARTICLES = 320;
      const ENEMY_PLANES = ['felon', 'raptor', 'tomcat'];
      const ALLY_PLANES = ['raptor', 'tomcat', 'warthog'];
      let particleCursor = 0;

      // Pre-allocate pooled particle meshes & materials ONCE (zero per-frame GC allocations)
      function initParticlePool() {
        for (let i = 0; i < MAX_PARTICLES; i++) {
          const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
          registerSharedMat(mat);
          const mesh = new THREE.Mesh(sharedSphereGeo, mat);
          mesh.visible = false;
          mesh.userData.pooled = true;
          scene.add(mesh);
          particles.push({ mesh, vel: new THREE.Vector3(), life: 0, maxLife: 1, active: false });
        }
      }
      initParticlePool();

      // Core simulation & input state variables (required under 'use strict')
      let score = 0, combo = 1, comboTimer = 0;
      let kills = 0, barriersCleared = 0, depotsDestroyed = 0, missilesEvaded = 0;
      let blueKills = 0, redKills = 0, botKillCounts = {};
      let hull = 100, missiles = 6, flareCount = 4, nitro = 40;
      let nitroTimer = 0, doubleSpeedTimer = 0;
      let speed = 122, pitch = 0, yaw = 0, roll = 0, runElapsed = 0;
      let reverseThrust = false, flipTimer = 0, cameraShake = 0, gunCooldown = 0;
      let rwrTimer = 0, lightningTimer = 4;
      let lockTarget = null, wingmanOrder = 'attack';
      let telemetry = [], telemetryTimer = 0;
      let ghostFrames = [], ghostRecTimer = 0, activeGhost = [];
      const keys = {};
      let btnGunHeld = false;
      const touchSteer = { active: false, dx: 0, dy: 0 };

      const startScreen = document.getElementById('start-screen');
      const hudEl = document.getElementById('hud');
      const pauseScreen = document.getElementById('pause-screen');
      const gameoverScreen = document.getElementById('gameover-screen');
      const optionsDrawer = document.getElementById('options-drawer');
      const targetReticlesEl = document.getElementById('target-reticles');
      const warningBanner = document.getElementById('warning-banner');
      const missileWarnBanner = document.getElementById('missile-warn-banner');
      const bonusBanner = document.getElementById('bonus-banner');
      const killFeed = document.getElementById('kill-feed');
      const radioTicker = document.getElementById('radio-ticker');
      const damageFlash = document.getElementById('damage-flash');
      const speedLines = document.getElementById('speed-lines');
      const cockpitOverlay = document.getElementById('cockpit-overlay');
      const hitMarker = document.getElementById('hit-marker');
      const radarCanvas = document.getElementById('radar-canvas');
      const radarCtx = radarCanvas ? radarCanvas.getContext('2d') : null;
      const telemetryCanvas = document.getElementById('telemetry-canvas');
      const telemetryCtx = telemetryCanvas ? telemetryCanvas.getContext('2d') : null;

      scene.add(sunLight.target);

      let lastScorecardHtml = '';
      let wasNitro = false;
      let radioTimer = 8;
      let hitMarkerTimer = 0;
      const RADIO_LINES = [
        'AWACS: BANDITS DETECTED IN RIVER CORRIDOR.',
        'AWACS: WATCH YOUR 6 — POP FLARES [Q/E] ON LOCK.',
        'AWACS: STRIKE FUEL DEPOTS FOR BONUS SCORE.',
        'AWACS: STAY CLEAR OF KARST WALLS & WATER SURFACE.',
        'AWACS: FLY THROUGH TEAL GATES FOR MISSILE RESUPPLY.'
      ];

      function formatTime(sec) {
        const m = Math.floor(sec / 60).toString().padStart(2, '0');
        const s = Math.floor(sec % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
      }

      function getBestTimes() {
        try { return JSON.parse(localStorage.getItem('canyon_strike_best') || '{}'); } catch { return {}; }
      }

      function saveBestTime(diffKey, t) {
        const times = getBestTimes();
        if (!times[diffKey] || t < times[diffKey]) {
          times[diffKey] = t;
          try { localStorage.setItem('canyon_strike_best', JSON.stringify(times)); } catch {}
        }
      }

      function loadSavedGhost() {
        try {
          const data = JSON.parse(localStorage.getItem(`canyon_strike_ghost_${currentDiffKey}`) || '[]');
          return Array.isArray(data) ? data : [];
        } catch {
          return [];
        }
      }

      function saveGhost(frames) {
        try {
          localStorage.setItem(`canyon_strike_ghost_${currentDiffKey}`, JSON.stringify(frames.slice(0, 450)));
        } catch {}
      }

      function refreshBestTimeLabel() {
        const times = getBestTimes();
        const t = times[currentDiffKey];
        document.getElementById('best-time-badge').textContent = t ? `BEST: ${formatTime(t)}` : 'BEST: --:--';
        document.getElementById('menu-status-chip').textContent = `${currentMode.toUpperCase()} • ${currentDiff.label}`;
      }

      function showBanner(el, text, ms = 1600) {
        if (!el) return;
        el.textContent = text;
        el.classList.remove('hidden');
        clearTimeout(el._bannerTimer);
        el._bannerTimer = setTimeout(() => el.classList.add('hidden'), ms);
      }

      function flashDamage() {
        damageFlash.style.opacity = '1';
        clearTimeout(flashDamage._t);
        flashDamage._t = setTimeout(() => { damageFlash.style.opacity = '0'; }, 160);
      }

      function flashHitMarker() {
        hitMarker.style.opacity = '1';
        hitMarkerTimer = 0.1;
      }

      function bumpCombo(basePoints) {
        score += Math.round(basePoints * combo * currentDiff.rewardMult);
        combo = Math.min(8, combo + 1);
        comboTimer = 5.5;
        const comboEl = document.getElementById('hud-combo');
        const wrapEl = document.getElementById('combo-bar-wrap');
        comboEl.textContent = `x${combo}`;
        comboEl.classList.remove('hidden');
        wrapEl.classList.remove('hidden');
      }

      // O(1) ring-buffer particle spawner backed by pre-allocated pool
      function spawnParticle(pos, color, size = 0.8, life = 0.4, vel = null) {
        const p = particles[particleCursor];
        if (!p) return;
        particleCursor = (particleCursor + 1) % MAX_PARTICLES;
        p.active = true;
        p.life = life;
        p.maxLife = life;
        p.mesh.position.copy(pos);
        p.mesh.scale.setScalar(size);
        p.mesh.material.color.setHex(color);
        p.mesh.material.opacity = 0.9;
        p.mesh.visible = true;
        if (vel) p.vel.copy(vel);
        else p.vel.set(0, 0, 0);
      }

      const _expVel = new THREE.Vector3();
      function spawnExplosion(pos, big = true) {
        sfx.playExplosion(big);
        const count = big ? 18 : 8;
        for (let i = 0; i < count; i++) {
          _expVel.set((Math.random() - 0.5) * 48, (Math.random() - 0.25) * 38, (Math.random() - 0.5) * 48);
          spawnParticle(
            pos,
            i % 3 === 0 ? 0xffedd5 : i % 2 === 0 ? 0xffa62b : 0x4b5563,
            big ? 1.5 + Math.random() * 1.4 : 0.8 + Math.random() * 0.5,
            0.42 + Math.random() * 0.48,
            _expVel
          );
        }
      }

      function createBarrier(zPos) {
        const x = (Math.random() - 0.5) * 74;
        const y = 34 + Math.random() * 46;
        const ring = new THREE.Mesh(sharedBarrierGeo, sharedBarrierMat);
        ring.position.set(x, y, zPos);
        scene.add(ring);
        barriers.push({ mesh: ring, passed: false });
      }

      function createDepot(zPos) {
        const g = new THREE.Group();
        const t1 = new THREE.Mesh(sharedDepotTankGeo, sharedDepotMatRed);
        t1.position.set(-4.6, 0, 0);
        const t2 = new THREE.Mesh(sharedDepotTankGeo, sharedDepotMatWhite);
        t2.position.set(4.6, 0, 0);
        g.add(t1, t2);
        const side = Math.random() < 0.5 ? -1 : 1;
        g.position.set(side * (32 + Math.random() * 34), 6, zPos);
        scene.add(g);
        depots.push({ mesh: g, hp: 90 });
      }

      function spawnEnemy(customCallsign = null) {
        const planeKey = ENEMY_PLANES[Math.floor(Math.random() * ENEMY_PLANES.length)];
        const mesh = buildFighterJet(true, false, planeKey);
        mesh.position.set(
          player.position.x + (Math.random() - 0.5) * 145,
          36 + Math.random() * 64,
          player.position.z - 260 - Math.random() * 210
        );
        scene.add(mesh);
        const callsign = customCallsign || BOT_CALLSIGNS[Math.floor(Math.random() * BOT_CALLSIGNS.length)];
        enemies.push({
          mesh,
          callsign,
          hp: 100,
          speed: currentDiff.enemySpeed + Math.random() * 18,
          phase: Math.random() * Math.PI * 2,
          fireTimer: currentDiff.enemyFireInterval * (0.55 + Math.random() * 0.65)
        });
      }

      function spawnAlly(callsign) {
        const planeKey = ALLY_PLANES[Math.floor(Math.random() * ALLY_PLANES.length)];
        const mesh = buildFighterJet(false, true, planeKey);
        mesh.position.set(
          player.position.x + (Math.random() - 0.5) * 70,
          player.position.y + (Math.random() - 0.5) * 10,
          player.position.z + 25 + Math.random() * 20
        );
        scene.add(mesh);
        allies.push({
          mesh,
          callsign,
          phase: Math.random() * Math.PI * 2,
          fireTimer: 1.4 + Math.random() * 1.1
        });
      }

      function fireGun() {
        if (gunCooldown > 0) return;
        gunCooldown = 0.088;
        sfx.playGun();
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(player.quaternion).normalize();
        const m = new THREE.Mesh(sharedBulletGeo, sharedBulletMat);
        m.position.copy(player.position).addScaledVector(fwd, 5.2);
        m.quaternion.copy(player.quaternion);
        scene.add(m);
        playerBullets.push({ mesh: m, vel: fwd.multiplyScalar(430), life: 1.6 });
      }

      function fireMissile() {
        if (missiles <= 0) {
          showBanner(bonusBanner, 'NO MISSILES — FLY THROUGH GATES');
          return;
        }
        missiles--;
        const bossTarget = upgradeSystems ? upgradeSystems.getMissileTarget() : null;
        const enemyTarget = lockTarget !== null && enemies.includes(lockTarget) ? lockTarget : null;
        const missileTarget = bossTarget || enemyTarget;
        const isHoming = missileTarget !== null;
        document.getElementById('hud-missiles').textContent = missiles;
        document.getElementById('hud-missile-type').textContent = isHoming ? 'LOCK-ON' : 'UNGUIDED';
        sfx.playMissile();
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(player.quaternion).normalize();
        const m = new THREE.Mesh(
          sharedPlayerMissileGeo,
          isHoming ? sharedPlayerMissileMatHoming : sharedPlayerMissileMatDumb
        );
        m.position.copy(player.position).addScaledVector(fwd, 4.6);
        m.quaternion.copy(player.quaternion);
        scene.add(m);
        playerMissiles.push({ mesh: m, vel: fwd.multiplyScalar(285), life: 4.2, target: missileTarget });
      }

      function fireAllyMissile(ally, target) {
        if (!target) return;
        const toTarget = target.mesh.position.clone().sub(ally.mesh.position);
        const m = new THREE.Mesh(sharedAllyMissileGeo, sharedAllyMissileMat);
        m.position.copy(ally.mesh.position);
        m.lookAt(target.mesh.position);
        scene.add(m);
        enemyProjectiles.push({
          mesh: m,
          vel: toTarget.normalize().multiplyScalar(210),
          life: 3.4,
          smokeTimer: 0,
          shooter: ally.callsign,
          shooterIsAlly: true,
          targetEnemy: target,
          spoofed: false
        });
      }

      function fireEnemyMissile(e, targetEnemy = null) {
        const aimPos = targetEnemy ? targetEnemy.mesh.position : player.position;
        const toTarget = aimPos.clone().sub(e.mesh.position);
        const dist = toTarget.length();
        if (dist > 480 || dist < 24) return;
        const m = buildEnemyMissile();
        m.position.copy(e.mesh.position);
        m.lookAt(aimPos);
        scene.add(m);
        enemyProjectiles.push({
          mesh: m,
          vel: toTarget.normalize().multiplyScalar(currentDiff.missileSpeed),
          life: 3.8,
          smokeTimer: 0,
          shooter: e.callsign,
          shooterIsAlly: false,
          targetEnemy,
          spoofed: false
        });
      }

      function deployFlares() {
        if (flareCount <= 0) {
          showBanner(bonusBanner, 'NO FLARES LEFT — HIT GATES');
          return;
        }
        flareCount--;
        document.getElementById('hud-flares').textContent = flareCount;
        sfx.playFlare();
        for (let i = 0; i < 6; i++) {
          const fm = new THREE.Mesh(sharedSphereGeo, sharedFlareMat);
          fm.scale.setScalar(0.55);
          fm.position.copy(player.position);
          scene.add(fm);
          const spread = new THREE.Vector3((Math.random() - 0.5) * 44, -8 - Math.random() * 14, 18 + Math.random() * 20);
          spread.applyQuaternion(player.quaternion);
          flares.push({ mesh: fm, vel: spread, life: 1.5 });
        }
        let spoofedCount = 0;
        for (const ep of enemyProjectiles) {
          if (!ep.shooterIsAlly && !ep.targetEnemy && !ep.spoofed && ep.mesh.position.distanceTo(player.position) < 320) {
            ep.spoofed = true;
            ep.vel.x += (Math.random() < 0.5 ? -1 : 1) * 42;
            ep.vel.y -= 18;
            spoofedCount++;
            missilesEvaded++;
          }
        }
        showBanner(bonusBanner, spoofedCount > 0 ? `COUNTERMEASURES • ${spoofedCount} EVADED` : 'FLARES DEPLOYED');
      }

      function activateNitro() {
        if (nitro < 100 || nitroTimer > 0) return;
        if (upgradeSystems) upgradeSystems.pulseEMP('nitro');
        nitro = 0;
        nitroTimer = 4.2;
        sfx.playSonicBoom();
        sfx.playBonus();
        showBanner(bonusBanner, 'AFTERBURNER ENGAGED');
      }

      function cycleCamera() {
        cameraMode = (cameraMode + 1) % 3;
        const labels = ['CAM: 3RD', 'CAM: WIDE', 'CAM: COCKPIT'];
        document.getElementById('cam-btn').textContent = labels[cameraMode];
        cockpitOverlay.classList.toggle('hidden', cameraMode !== 2 || gameState !== STATE.PLAYING);
        player.visible = (cameraMode !== 2 || gameState === STATE.MENU);
      }

      function drawRadar() {
        if (!radarCtx) return;
        const w = radarCanvas.width, h = radarCanvas.height;
        const cx = w * 0.5, cy = h * 0.5, R = w * 0.46;
        radarCtx.clearRect(0, 0, w, h);

        // Tactical sweep rings & crosshair
        radarCtx.strokeStyle = 'rgba(45, 212, 191, 0.28)';
        radarCtx.lineWidth = 1;
        [0.35, 0.7, 1].forEach((s) => {
          radarCtx.beginPath();
          radarCtx.arc(cx, cy, R * s, 0, Math.PI * 2);
          radarCtx.stroke();
        });
        radarCtx.beginPath();
        radarCtx.moveTo(cx - R, cy); radarCtx.lineTo(cx + R, cy);
        radarCtx.moveTo(cx, cy - R); radarCtx.lineTo(cx, cy + R);
        radarCtx.stroke();

        // Forward FOV cone
        radarCtx.fillStyle = 'rgba(45, 212, 191, 0.12)';
        radarCtx.beginPath();
        radarCtx.moveTo(cx, cy);
        radarCtx.arc(cx, cy, R, -Math.PI * 0.72, -Math.PI * 0.28);
        radarCtx.closePath();
        radarCtx.fill();

        const range = 520;
        const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
        const plot = (pos, color, r = 2.8, square = false) => {
          const dx = pos.x - player.position.x;
          const dz = pos.z - player.position.z;
          const rx = dx * cosY - dz * sinY;
          const rz = dx * sinY + dz * cosY;
          const scale = R / range;
          let px = cx + rx * scale;
          let py = cy + rz * scale;
          const dist = Math.hypot(px - cx, py - cy);
          if (dist > R - 3) {
            px = cx + ((px - cx) / dist) * (R - 3);
            py = cy + ((py - cy) / dist) * (R - 3);
          }
          radarCtx.fillStyle = color;
          if (square) {
            radarCtx.fillRect(px - r, py - r, r * 2, r * 2);
          } else {
            radarCtx.beginPath();
            radarCtx.arc(px, py, r, 0, Math.PI * 2);
            radarCtx.fill();
          }
        };

        for (const d of depots) plot(d.mesh.position, '#fb923c', 2.4, true);
        for (const b of barriers) plot(b.mesh.position, '#2dd4bf', 2.2);
        for (const a of allies) plot(a.mesh.position, '#34d399', 2.8);
        for (const e of enemies) plot(e.mesh.position, '#f87171', 3.1);
        for (const ep of enemyProjectiles) {
          if (!ep.shooterIsAlly) plot(ep.mesh.position, '#fef08a', 1.8);
        }

        // Player triangle icon
        radarCtx.fillStyle = '#ffffff';
        radarCtx.beginPath();
        radarCtx.moveTo(cx, cy - 4.5);
        radarCtx.lineTo(cx - 3.5, cy + 4);
        radarCtx.lineTo(cx + 3.5, cy + 4);
        radarCtx.closePath();
        radarCtx.fill();
      }

      function drawTelemetry() {
        if (!telemetryCtx || telemetry.length < 2) return;
        const w = telemetryCanvas.width, h = telemetryCanvas.height;
        telemetryCtx.clearRect(0, 0, w, h);
        telemetryCtx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        telemetryCtx.fillRect(0, 0, w, h);

        const drawLine = (key, maxVal, color) => {
          telemetryCtx.strokeStyle = color;
          telemetryCtx.lineWidth = 2;
          telemetryCtx.beginPath();
          telemetry.forEach((pt, idx) => {
            const x = (idx / Math.max(1, telemetry.length - 1)) * (w - 8) + 4;
            const y = h - 4 - Math.min(1, pt[key] / maxVal) * (h - 10);
            if (idx === 0) telemetryCtx.moveTo(x, y);
            else telemetryCtx.lineTo(x, y);
          });
          telemetryCtx.stroke();
        };
        drawLine('alt', 170, '#34d399');
        drawLine('spd', 900, '#38bdf8');
      }

      function triggerGameOver(isVictory = false, reason = 'SIGNAL LOST') {
        if (gameState === STATE.GAMEOVER) return;
        gameState = STATE.GAMEOVER;
        if (upgradeSystems) upgradeSystems.stop();
        sfx.updateEngine(0, false, false);
        releaseGunPointer();
        resetJoystick();
        cockpitOverlay.classList.add('hidden');
        const kicker = document.getElementById('go-kicker');
        const title = document.getElementById('go-title');
        if (isVictory) {
          kicker.textContent = currentMode === '5v5' ? 'Blue Squad Victorious' : 'Extraction Complete';
          kicker.className = 'text-xs tracking-[0.3em] text-emerald-400 uppercase font-semibold';
          title.textContent = 'MISSION COMPLETE';
          sfx.playBonus();
          if (currentMode === 'finish') {
            saveBestTime(currentDiffKey, runElapsed);
            if (ghostFrames.length > 5) saveGhost(ghostFrames);
          }
          refreshBestTimeLabel();
        } else {
          player.visible = false;
          spawnExplosion(player.position.clone(), true);
          kicker.textContent = reason;
          kicker.className = 'text-xs tracking-[0.3em] text-red-400 uppercase font-semibold';
          title.textContent = 'AIRCRAFT DOWN';
        }
        document.getElementById('go-score').textContent = score.toLocaleString();
        document.getElementById('go-kills').textContent = kills;
        document.getElementById('go-depots').textContent = depotsDestroyed;
        document.getElementById('go-barriers').textContent = barriersCleared;
        document.getElementById('go-evaded').textContent = missilesEvaded;
        document.getElementById('go-time').textContent = `${formatTime(runElapsed)} / ${currentDiff.label}`;
        document.getElementById('go-rank').textContent = `RANK: ${score >= 12000 ? 'ACE PILOT ★' : score >= 5000 ? 'VETERAN' : 'ROOKIE'}`;
        drawTelemetry();
        hudEl.classList.add('hidden');
        hideAllReticles();
        gameoverScreen.classList.remove('hidden');
      }

      function clearDynamicEntities() {
        [enemies, allies, playerBullets, playerMissiles, enemyProjectiles, barriers, depots, flares].forEach((arr) => {
          for (const item of arr) disposeDynamicObject(item.mesh);
          arr.length = 0;
        });
        for (const p of particles) {
          p.active = false;
          p.mesh.visible = false;
        }
        hideAllReticles();
      }

      function resetGame() {
        clearDynamicEntities();
        currentDiff = DIFFICULTIES[currentDiffKey];
        const planeSpec = AIRCRAFT[currentPlaneKey] || AIRCRAFT.raptor;
        score = 0; combo = 1; comboTimer = 0;
        kills = 0; barriersCleared = 0; depotsDestroyed = 0; missilesEvaded = 0;
        blueKills = 0; redKills = 0; botKillCounts = {};
        lastScorecardHtml = '';
        hull = planeSpec.hull;
        missiles = currentDiff.startMissiles + planeSpec.missileBonus;
        flareCount = 4;
        nitro = 45;
        nitroTimer = 0; doubleSpeedTimer = 0; wasNitro = false;
        speed = planeSpec.speed;
        pitch = 0; yaw = 0; roll = 0; runElapsed = 0;
        reverseThrust = false; flipTimer = 0; cameraShake = 0; gunCooldown = 0;
        rwrTimer = 0; radioTimer = 6;
        telemetry = []; telemetryTimer = 0;
        ghostFrames = []; ghostRecTimer = 0;
        activeGhost = (currentMode === 'finish') ? loadSavedGhost() : [];
        ghostJet.visible = activeGhost.length > 0;

        player.position.set(0, 48, 0);
        player.rotation.set(0, 0, 0);
        player.visible = (cameraMode !== 2);
        finishArch.visible = (currentMode === 'finish');

        document.getElementById('wingman-cmd-bar').classList.toggle('hidden', currentMode !== '5v5');
        document.getElementById('hud-combo').classList.add('hidden');
        document.getElementById('combo-bar-wrap').classList.add('hidden');
        document.getElementById('hud-missiles').textContent = missiles;
        document.getElementById('hud-flares').textContent = flareCount;
        missileWarnBanner.classList.add('hidden');
        warningBanner.classList.add('hidden');

        for (let i = 0; i < 6; i++) createBarrier(-240 - i * 310);
        for (let i = 0; i < 5; i++) createDepot(-320 - i * 340);

        if (currentMode === '5v5') {
          const redCalls = ['VIPER-X', 'GHOST-9', 'REAPER', 'SHADOW', 'KESTREL'];
          redCalls.forEach((c) => spawnEnemy(c));
          ['ALPHA-1', 'ALPHA-2', 'ALPHA-3', 'ALPHA-4'].forEach((c) => spawnAlly(c));
          setWingmanOrder('attack', true);
        } else {
          for (let i = 0; i < 4; i++) spawnEnemy();
        }

        optionsDrawer.classList.remove('open');
        startScreen.classList.add('hidden');
        gameoverScreen.classList.add('hidden');
        pauseScreen.classList.add('hidden');
        hudEl.classList.remove('hidden');
        cockpitOverlay.classList.toggle('hidden', cameraMode !== 2);
        gameState = STATE.PLAYING;
        if (selectedWeatherKey !== currentWeatherKey) applyWeather(selectedWeatherKey);
        if (upgradeSystems) upgradeSystems.reset();
      }

      function togglePause() {
        if (gameState === STATE.PLAYING) {
          gameState = STATE.PAUSED;
          releaseGunPointer();
          resetJoystick();
          sfx.updateEngine(0, false, false);
          pauseScreen.classList.remove('hidden');
        } else if (gameState === STATE.PAUSED) {
          gameState = STATE.PLAYING;
          pauseScreen.classList.add('hidden');
        }
      }

      // Options Drawer & Loadout Button Bindings
      document.getElementById('open-options-btn').addEventListener('click', () => optionsDrawer.classList.add('open'));
      document.getElementById('close-options-btn').addEventListener('click', () => optionsDrawer.classList.remove('open'));

      document.querySelectorAll('.mode-btn').forEach((btn) => btn.addEventListener('click', () => {
        currentMode = btn.dataset.mode;
        document.querySelectorAll('.mode-btn').forEach((b) => {
          b.className = 'mode-btn py-2 rounded-lg mono text-[10px] font-bold bg-slate-900/70 border border-slate-700 text-slate-300';
        });
        btn.className = 'mode-btn py-2 rounded-lg mono text-[10px] font-bold bg-teal-500/30 border border-teal-300 text-white';
        refreshBestTimeLabel();
      }));

      document.querySelectorAll('.diff-btn').forEach((btn) => btn.addEventListener('click', () => {
        currentDiffKey = btn.dataset.diff;
        currentDiff = DIFFICULTIES[currentDiffKey];
        document.querySelectorAll('.diff-btn').forEach((b) => {
          b.className = 'diff-btn py-2 rounded-lg mono text-[10px] font-bold bg-slate-900/70 border border-slate-700 text-slate-300';
        });
        btn.className = 'diff-btn py-2 rounded-lg mono text-[10px] font-bold bg-amber-500/30 border border-amber-300 text-white';
        refreshBestTimeLabel();
      }));

      document.querySelectorAll('.plane-btn').forEach((btn) => btn.addEventListener('click', () => {
        rebuildPlayerJet(btn.dataset.plane);
        document.querySelectorAll('.plane-btn').forEach((b) => {
          b.className = 'plane-btn py-2 rounded-lg mono text-[9px] font-bold bg-slate-900/70 border border-slate-700 text-slate-300';
        });
        btn.className = 'plane-btn py-2 rounded-lg mono text-[9px] font-bold bg-cyan-500/35 border border-cyan-300 text-white';
      }));

      document.querySelectorAll('.livery-btn').forEach((btn) => btn.addEventListener('click', () => {
        applyLivery(btn.dataset.livery);
        document.querySelectorAll('.livery-btn').forEach((b) => {
          b.className = 'livery-btn py-2 rounded-lg mono text-[10px] font-bold bg-slate-900/70 border border-slate-700 text-slate-300';
        });
        btn.className = 'livery-btn py-2 rounded-lg mono text-[10px] font-bold bg-cyan-500/30 border border-cyan-300 text-white';
      }));

      document.querySelectorAll('.weather-btn').forEach((btn) => btn.addEventListener('click', () => {
        applyWeather(btn.dataset.weather);
        document.querySelectorAll('.weather-btn').forEach((b) => {
          b.className = 'weather-btn py-2 rounded-lg mono text-[10px] font-bold bg-slate-900/70 border border-slate-700 text-slate-300';
        });
        btn.className = 'weather-btn py-2 rounded-lg mono text-[10px] font-bold bg-emerald-500/30 border border-emerald-300 text-white';
      }));

      document.getElementById('launch-btn').addEventListener('click', () => { sfx.init(); resetGame(); });
      document.getElementById('restart-btn').addEventListener('click', () => { sfx.init(); resetGame(); });
      document.getElementById('pause-restart-btn').addEventListener('click', () => { sfx.init(); resetGame(); });
      document.getElementById('pause-btn').addEventListener('click', togglePause);
      document.getElementById('resume-btn').addEventListener('click', togglePause);
      document.getElementById('cam-btn').addEventListener('click', cycleCamera);
      document.getElementById('quit-btn').addEventListener('click', () => {
        if (upgradeSystems) upgradeSystems.stop();
        if (selectedWeatherKey !== currentWeatherKey) applyWeather(selectedWeatherKey);
        pauseScreen.classList.add('hidden');
        hudEl.classList.add('hidden');
        cockpitOverlay.classList.add('hidden');
        startScreen.classList.remove('hidden');
        sfx.updateEngine(0, false, false);
        player.visible = true;
        hideAllReticles();
        gameState = STATE.MENU;
      });
      document.getElementById('go-menu-btn').addEventListener('click', () => {
        if (upgradeSystems) upgradeSystems.stop();
        if (selectedWeatherKey !== currentWeatherKey) applyWeather(selectedWeatherKey);
        gameoverScreen.classList.add('hidden');
        hudEl.classList.add('hidden');
        cockpitOverlay.classList.add('hidden');
        startScreen.classList.remove('hidden');
        sfx.updateEngine(0, false, false);
        player.visible = true;
        hideAllReticles();
        gameState = STATE.MENU;
      });
      document.getElementById('mute-btn').addEventListener('click', () => {
        sfx.init();
        const m = sfx.toggleMute();
        document.getElementById('mute-btn').textContent = m ? 'SFX OFF' : 'SFX ON';
      });

      const btnGunEl = document.getElementById('btn-gun');
      let gunPointerId = null;
      const releaseGunPointer = (e) => {
        if (e && gunPointerId !== null && e.pointerId !== undefined && e.pointerId !== gunPointerId) return;
        btnGunHeld = false;
        if (gunPointerId !== null && btnGunEl.releasePointerCapture) {
          try { btnGunEl.releasePointerCapture(gunPointerId); } catch {}
        }
        gunPointerId = null;
      };
      btnGunEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sfx.init();
        btnGunHeld = true;
        gunPointerId = e.pointerId;
        if (btnGunEl.setPointerCapture) {
          try { btnGunEl.setPointerCapture(e.pointerId); } catch {}
        }
      });
      btnGunEl.addEventListener('pointerup', releaseGunPointer);
      btnGunEl.addEventListener('pointercancel', releaseGunPointer);
      window.addEventListener('blur', () => releaseGunPointer());

      document.getElementById('btn-missile').addEventListener('click', () => { if (gameState === STATE.PLAYING) fireMissile(); });
      document.getElementById('btn-flare').addEventListener('click', () => { if (gameState === STATE.PLAYING) deployFlares(); });
      document.getElementById('btn-nitro').addEventListener('click', () => { if (gameState === STATE.PLAYING) activateNitro(); });
      document.getElementById('btn-reverse').addEventListener('click', () => {
        if (gameState !== STATE.PLAYING) return;
        reverseThrust = !reverseThrust;
        showBanner(bonusBanner, reverseThrust ? 'REVERSE THRUST ON' : 'FORWARD THRUST');
      });
      document.getElementById('btn-flip').addEventListener('click', () => {
        if (gameState === STATE.PLAYING && flipTimer <= 0) {
          flipTimer = 0.55;
          showBanner(bonusBanner, '180° FLIP');
        }
      });

      // Unified Pointer Events Virtual Joystick (multi-touch safe + deadzone + screen-adaptive)
      const joyZone = document.getElementById('joystick-zone');
      const joyKnob = document.getElementById('joystick-knob');
      let joyPointerId = null;

      function updateJoystickVisibility() {
        const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        const showJoy = isCoarse || window.innerWidth <= 900;
        joyZone.classList.toggle('hidden', !showJoy);
      }

      function applyJoystickCoords(clientX, clientY) {
        const r = joyZone.getBoundingClientRect();
        const maxR = Math.max(24, r.width * 0.36);
        let nx = THREE.MathUtils.clamp((clientX - (r.left + r.width / 2)) / maxR, -1, 1);
        let ny = THREE.MathUtils.clamp((clientY - (r.top + r.height / 2)) / maxR, -1, 1);
        // Radial clamping + small center deadzone
        const mag = Math.hypot(nx, ny);
        if (mag > 1) { nx /= mag; ny /= mag; }
        const dz = 0.08;
        touchSteer.active = true;
        touchSteer.dx = Math.abs(nx) < dz ? 0 : nx;
        touchSteer.dy = Math.abs(ny) < dz ? 0 : ny;
        const knobTravel = maxR * 0.72;
        joyKnob.style.transform = `translate(${nx * knobTravel}px, ${ny * knobTravel}px)`;
      }

      function resetJoystick(e) {
        if (e && joyPointerId !== null && e.pointerId !== undefined && e.pointerId !== joyPointerId) return;
        if (joyPointerId !== null && joyZone.releasePointerCapture) {
          try { joyZone.releasePointerCapture(joyPointerId); } catch {}
        }
        joyPointerId = null;
        touchSteer.active = false;
        touchSteer.dx = 0;
        touchSteer.dy = 0;
        joyZone.classList.remove('joy-active');
        joyKnob.style.transform = 'translate(0px, 0px)';
      }

      joyZone.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        joyPointerId = e.pointerId;
        joyZone.classList.add('joy-active');
        if (joyZone.setPointerCapture) {
          try { joyZone.setPointerCapture(e.pointerId); } catch {}
        }
        applyJoystickCoords(e.clientX, e.clientY);
      });
      joyZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== joyPointerId) return;
        e.preventDefault();
        applyJoystickCoords(e.clientX, e.clientY);
      });
      joyZone.addEventListener('pointerup', resetJoystick);
      joyZone.addEventListener('pointercancel', resetJoystick);
      window.addEventListener('blur', () => resetJoystick());

      // Auto-pause when switching tabs so delta-time spikes or stray fire never punish the player
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && gameState === STATE.PLAYING) {
          togglePause();
        }
      });

      function handleResize() {
        const w = window.innerWidth;
        const h = Math.max(1, window.innerHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, (QUALITY[currentQualityKey] || QUALITY.extreme).dpr));
        renderer.setSize(w, h);
        updateJoystickVisibility();
      }
      window.addEventListener('resize', handleResize);
      handleResize();

      // Pre-allocated DOM reticle pool (eliminates per-frame innerHTML thrashing)
      const reticlePool = [];
      const diamondPool = [];
      const leadPipEl = document.createElement('div');
      leadPipEl.className = 'fixed w-4 h-4 rounded-full border border-dashed border-cyan-300/90 pointer-events-none';
      leadPipEl.style.display = 'none';
      leadPipEl.style.transform = 'translate(-50%, -50%)';
      targetReticlesEl.appendChild(leadPipEl);

      function getReticleNode(idx) {
        while (reticlePool.length <= idx) {
          const box = document.createElement('div');
          box.className = 'fixed w-12 h-12 rounded border-2 pointer-events-none';
          box.style.transform = 'translate(-50%, -50%)';
          box.style.display = 'none';
          const lbl = document.createElement('div');
          lbl.className = 'mono text-[9px] text-center -mt-4 whitespace-nowrap';
          box.appendChild(lbl);
          targetReticlesEl.appendChild(box);
          reticlePool.push({ box, lbl });
        }
        return reticlePool[idx];
      }

      function getDiamondNode(idx) {
        while (diamondPool.length <= idx) {
          const d = document.createElement('div');
          d.className = 'fixed w-4 h-4 border-2 border-red-500 rotate-45 pointer-events-none';
          d.style.transform = 'translate(-50%, -50%) rotate(45deg)';
          d.style.display = 'none';
          targetReticlesEl.appendChild(d);
          diamondPool.push(d);
        }
        return diamondPool[idx];
      }

      function hideAllReticles() {
        for (const r of reticlePool) r.box.style.display = 'none';
        for (const d of diamondPool) d.style.display = 'none';
        leadPipEl.style.display = 'none';
      }

      function setWingmanOrder(order, silent = false) {
        wingmanOrder = order;
        document.querySelectorAll('.wingman-cmd-btn').forEach((btn) => {
          const active = btn.dataset.cmd === order;
          btn.className = active
            ? 'wingman-cmd-btn interactive-btn px-2 sm:px-2.5 py-1.5 rounded-lg mono text-[9px] sm:text-[10px] font-bold bg-sky-500/35 border border-sky-300 text-white transition active:scale-95'
            : 'wingman-cmd-btn interactive-btn px-2 sm:px-2.5 py-1.5 rounded-lg mono text-[9px] sm:text-[10px] font-bold bg-slate-900/80 border border-slate-600 text-slate-300 hover:border-teal-300 transition active:scale-95';
        });
        if (!silent) {
          sfx.playRWRBeep(order === 'attack' ? 980 : order === 'cover' ? 1120 : 820);
          showBanner(radioTicker, `AWACS: ALPHA SQUAD — ${order.toUpperCase()} ORDER ACKNOWLEDGED`, 2000);
        }
      }

      document.querySelectorAll('.wingman-cmd-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (gameState === STATE.PLAYING && currentMode === '5v5') {
            setWingmanOrder(btn.dataset.cmd);
          }
        });
      });

      window.addEventListener('keydown', (e) => {
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
        }
        keys[e.code] = true;
        if (e.repeat) return;
        if (e.code === 'KeyP' || e.code === 'Escape') {
          togglePause();
          return;
        }
        if (e.code === 'KeyC') {
          cycleCamera();
          return;
        }
        if (gameState !== STATE.PLAYING) return;
        if (e.code === 'KeyF') fireMissile();
        if (e.code === 'KeyQ' || e.code === 'KeyE') deployFlares();
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyN') activateNitro();
        if (e.code === 'KeyX') {
          reverseThrust = !reverseThrust;
          showBanner(bonusBanner, reverseThrust ? 'REVERSE THRUST ON' : 'FORWARD THRUST');
        }
        if (e.code === 'KeyU' && flipTimer <= 0) {
          flipTimer = 0.55;
          showBanner(bonusBanner, '180° FLIP');
        }
        if (currentMode === '5v5') {
          if (e.code === 'Digit1') setWingmanOrder('attack');
          if (e.code === 'Digit2') setWingmanOrder('cover');
          if (e.code === 'Digit3') setWingmanOrder('regroup');
        }
      });
      window.addEventListener('keyup', (e) => { keys[e.code] = false; });

      // Loading screen
      const loadingScreen = document.getElementById('loading-screen');
      const loadingBar = document.getElementById('loading-bar');
      const loadingStatus = document.getElementById('loading-status');
      const loadingSteps = [
        'COMPILING GLSL SKY & RIVER SHADERS...',
        'GENERATING STRATIFIED KARST CLIFFS...',
        'ASSEMBLING 5 EXTRUDED AIRFRAMES...',
        'ARMING HOMING 3D MISSILES...',
        'READY FOR LAUNCH'
      ];
      let loadingPct = 14;
      function finishLoading() {
        loadingScreen.style.opacity = '0';
        setTimeout(() => loadingScreen.classList.add('hidden'), 480);
      }
      const loadingTimer = setInterval(() => {
        loadingPct = Math.min(100, loadingPct + 22);
        loadingBar.style.width = `${loadingPct}%`;
        loadingStatus.textContent = loadingSteps[Math.min(loadingSteps.length - 1, Math.floor((loadingPct / 100) * loadingSteps.length))];
        if (loadingPct >= 100) {
          clearInterval(loadingTimer);
          setTimeout(finishLoading, 260);
        }
      }, 320);
      document.getElementById('skip-loading-btn').addEventListener('click', () => {
        clearInterval(loadingTimer);
        finishLoading();
      });

      // Initialize plane stats & best time label on load
      applyQuality(currentQualityKey);
      rebuildPlayerJet(currentPlaneKey);
      refreshBestTimeLabel();

      // ============================================================
      // 6B. CANYON STRIKE EXPANSION SYSTEMS
      // ============================================================
      upgradeSystems = window.CanyonStrikeUpgrades ? window.CanyonStrikeUpgrades.create({
        THREE, scene, camera, renderer, WEATHER, skyUniforms, riverUniforms,
        sunLight, hemiLight, rainPoints, disposeDynamicObject, spawnExplosion,
        spawnParticle, bumpCombo, showBanner, bonusBanner, flashDamage, sfx,
        getPlayer: () => player,
        getMode: () => currentMode,
        getWeatherKey: () => currentWeatherKey,
        setWeatherKey: (key) => { currentWeatherKey = key; },
        getElapsed: () => runElapsed,
        getHull: () => hull,
        setHull: (value) => { hull = value; },
        getMaxHull: () => (AIRCRAFT[currentPlaneKey] || AIRCRAFT.raptor).hull,
        getMissiles: () => missiles,
        setMissiles: (value) => { missiles = value; document.getElementById('hud-missiles').textContent = missiles; },
        getFlares: () => flareCount,
        setFlares: (value) => { flareCount = value; document.getElementById('hud-flares').textContent = flareCount; },
        getNitro: () => nitro,
        setNitro: (value) => { nitro = value; },
        getSpeed: () => speed,
        getDoubleSpeedTimer: () => doubleSpeedTimer,
        setDoubleSpeedTimer: (value) => { doubleSpeedTimer = value; },
        getDiff: () => currentDiff,
        getPlayerBullets: () => playerBullets,
        getPlayerMissiles: () => playerMissiles,
        getEnemyProjectiles: () => enemyProjectiles,
        isPlaying: () => gameState === STATE.PLAYING,
        triggerGameOver: (victory, reason) => triggerGameOver(victory, reason)
      }) : null;

      // ============================================================
      // 7. MAIN ANIMATION LOOP
      // ============================================================
      const _tipL = new THREE.Vector3();
      const _tipR = new THREE.Vector3();
      let lastTime = performance.now();

      function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        const tSec = now * 0.001;
        skyDome.position.copy(camera.position);
        skyUniforms.uTime.value = tSec;
        riverUniforms.uTime.value = tSec;
        riverUniforms.uPlayerPos.value.copy(player.position);

        // Blink wingtip navigation strobes
        const strobeOn = Math.sin(now * 0.009) > 0.65;
        if (player.userData.strobeL) {
          player.userData.strobeL.visible = strobeOn;
          player.userData.strobeR.visible = strobeOn;
        }

        // Storm rain & lightning simulation
        if (currentWeatherKey === 'storm') {
          rainPoints.position.set(player.position.x, 0, player.position.z);
          const rp = rainGeo.attributes.position.array;
          for (let i = 0; i < MAX_RAIN; i++) {
            rp[i * 3 + 1] -= 130 * dt;
            if (rp[i * 3 + 1] < 0) rp[i * 3 + 1] = 140;
          }
          rainGeo.attributes.position.needsUpdate = true;
          lightningTimer -= dt;
          if (lightningTimer <= 0) {
            lightningTimer = 4.5 + Math.random() * 7;
            skyUniforms.uLightning.value = 1.0;
            if (gameState === STATE.PLAYING) sfx.playThunder();
          }
        }
        skyUniforms.uLightning.value = Math.max(0, skyUniforms.uLightning.value - dt * 2.8);

        if (hitMarkerTimer > 0) {
          hitMarkerTimer -= dt;
          if (hitMarkerTimer <= 0) hitMarker.style.opacity = '0';
        }

        // Ambient menu showcase flyover
        if (gameState === STATE.MENU) {
          const t = now * 0.00055;
          river.position.z = -1200;
          player.visible = true;
          player.position.set(Math.sin(t) * 14, 48 + Math.cos(t * 1.4) * 4, 0);
          player.rotation.set(Math.cos(t * 1.4) * 0.06, Math.cos(t) * 0.14, -Math.cos(t) * 0.2);
          camera.position.set(Math.sin(t * 0.6) * 20, 56, 26);
          camera.lookAt(0, 44, -60);
          renderer.render(scene, camera);
          return;
        }

        if (gameState === STATE.PLAYING) {
          const planeSpec = AIRCRAFT[currentPlaneKey] || AIRCRAFT.raptor;
          gunCooldown = Math.max(0, gunCooldown - dt);
          if (nitroTimer > 0) {
            nitroTimer = Math.max(0, nitroTimer - dt);
            wasNitro = true;
          } else {
            wasNitro = false;
          }
          if (doubleSpeedTimer > 0) doubleSpeedTimer = Math.max(0, doubleSpeedTimer - dt);

          if (comboTimer > 0) {
            comboTimer -= dt;
            document.getElementById('combo-bar').style.width = `${Math.max(0, (comboTimer / 5.5) * 100)}%`;
            if (comboTimer <= 0) {
              combo = 1;
              document.getElementById('hud-combo').classList.add('hidden');
              document.getElementById('combo-bar-wrap').classList.add('hidden');
            }
          }

          speed = planeSpec.speed * (nitroTimer > 0 ? 1.85 : doubleSpeedTimer > 0 ? 1.38 : 1.0);
          speedLines.style.opacity = nitroTimer > 0 ? '0.85' : doubleSpeedTimer > 0 ? '0.32' : '0';
          sfx.updateEngine(speed, wasNitro, true);

          // Keyboard + Unified Pointer Joystick + Optional Gamepad Input
          const keyUp = (keys['KeyW'] || keys['ArrowUp']) ? 1 : 0;
          const keyDown = (keys['KeyS'] || keys['ArrowDown']) ? 1 : 0;
          const keyLeft = (keys['KeyA'] || keys['ArrowLeft']) ? 1 : 0;
          const keyRight = (keys['KeyD'] || keys['ArrowRight']) ? 1 : 0;
          let gpPitch = 0, gpYaw = 0, gpFire = false;
          try {
            const pads = navigator.getGamepads ? navigator.getGamepads() : [];
            const gp = pads && pads[0];
            if (gp) {
              gpYaw = Math.abs(gp.axes[0] || 0) > 0.14 ? gp.axes[0] : 0;
              gpPitch = Math.abs(gp.axes[1] || 0) > 0.14 ? gp.axes[1] : 0;
              gpFire = !!(gp.buttons[0] && gp.buttons[0].pressed);
            }
          } catch {}

          const pitchInput = THREE.MathUtils.clamp(
            (keyUp - keyDown) - (touchSteer.active ? touchSteer.dy : 0) - gpPitch,
            -1, 1
          );
          const turnInput = THREE.MathUtils.clamp(
            (keyLeft - keyRight) - (touchSteer.active ? touchSteer.dx : 0) - gpYaw,
            -1, 1
          );

          pitch = THREE.MathUtils.clamp(pitch + pitchInput * dt * 1.38 * planeSpec.turn, -0.62, 0.62);
          player.position.y = Math.min(165, player.position.y + pitchInput * speed * 0.42 * dt);
          if (player.position.y <= 3.2) {
            triggerGameOver(false, 'WATER IMPACT');
          }
          warningBanner.classList.toggle('hidden', player.position.y > 22);

          if (flipTimer > 0) {
            flipTimer -= dt;
            yaw += (Math.PI / 0.55) * dt;
          } else if (currentMode === 'battle360' || currentMode === '5v5') {
            yaw += turnInput * dt * 2.1 * planeSpec.turn;
          } else {
            yaw += (turnInput * 0.58 - yaw) * dt * 3.8 * planeSpec.turn;
          }
          roll += (turnInput * 0.78 - roll) * dt * 5.2;

          player.rotation.order = 'YXZ';
          player.rotation.set(pitch, yaw, roll);
          const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(player.quaternion).normalize();
          player.position.addScaledVector(forward, speed * (reverseThrust ? -1 : 1) * dt);

          // Articulated flaperons, dual afterburners, Mach vapor cone & wingtip contrails
          if (player.userData.aileronL) {
            player.userData.aileronL.rotation.x = roll * 0.55;
            player.userData.aileronR.rotation.x = -roll * 0.55;
            const burnScale = nitroTimer > 0 ? 2.1 : 1.0 + Math.random() * 0.25;
            player.userData.burnL.scale.set(1, 1, burnScale);
            player.userData.burnR.scale.set(1, 1, burnScale);
            player.userData.vaporCone.material.opacity = THREE.MathUtils.lerp(
              player.userData.vaporCone.material.opacity,
              nitroTimer > 0 ? 0.36 : 0.0,
              dt * 8
            );
            if ((Math.abs(roll) > 0.36 || nitroTimer > 0) && player.userData.tipOffset && Math.random() < 0.7) {
              const tip = player.userData.tipOffset;
              _tipL.set(-tip.x, tip.y, tip.z).applyQuaternion(player.quaternion).add(player.position);
              _tipR.set(tip.x, tip.y, tip.z).applyQuaternion(player.quaternion).add(player.position);
              spawnParticle(_tipL, 0xe0f2fe, 0.28, 0.32);
              spawnParticle(_tipR, 0xe0f2fe, 0.28, 0.32);
            }
          }

          if (keys['Space'] || btnGunHeld || gpFire) fireGun();

          runElapsed += dt;
          if (currentMode === 'finish') {
            const pct = Math.min(100, Math.round((Math.abs(player.position.z) / FINISH_DISTANCE) * 100));
            document.getElementById('hud-dist').textContent = `${pct}%`;
            if (player.position.z <= -FINISH_DISTANCE) {
              score += 3000;
              triggerGameOver(true);
            }
          } else if (currentMode === '5v5') {
            document.getElementById('hud-dist').textContent = `${blueKills}-${redKills}`;
            if (blueKills >= 20) triggerGameOver(true);
          } else {
            document.getElementById('hud-dist').textContent = currentMode === 'battle360' ? '360°' : 'END';
          }

          // Holographic Ghost Replay record & playback (Finish mode)
          if (currentMode === 'finish') {
            ghostRecTimer += dt;
            if (ghostRecTimer >= 0.15) {
              ghostRecTimer = 0;
              ghostFrames.push([player.position.x, player.position.y, player.position.z]);
            }
            if (activeGhost.length > 1) {
              const gIdx = Math.min(activeGhost.length - 1, Math.floor(runElapsed / 0.15));
              const gp = activeGhost[gIdx];
              ghostJet.position.set(gp[0], gp[1], gp[2]);
            }
          }

          // Periodic AWACS radio comms
          radioTimer -= dt;
          if (radioTimer <= 0) {
            radioTimer = 14 + Math.random() * 8;
            showBanner(radioTicker, RADIO_LINES[Math.floor(Math.random() * RADIO_LINES.length)], 3200);
          }

          // Track river, shadow sun target & god rays to player
          river.position.z = player.position.z - 1200;
          sunLight.position.set(player.position.x + 160, 220, player.position.z - 180);
          sunLight.target.position.copy(player.position);
          for (const r of rays) {
            if (r.position.z > player.position.z + 200) r.position.z -= 2200;
          }

          // Respawn depots periodically in open/endless modes
          if (depots.length < 4 && Math.random() < dt * 0.35) {
            createDepot(player.position.z - 1350);
          }

          // Telemetry sampling
          telemetryTimer += dt;
          if (telemetryTimer >= 0.4) {
            telemetryTimer = 0;
            telemetry.push({ alt: Math.max(0, player.position.y), spd: speed * 3.6 });
            if (telemetry.length > 90) telemetry.shift();
          }

          // Wrap karst towers & check radial collisions with per-tower cooldown
          for (const t of towers) {
            if ((t.userData.hitCooldown || 0) > 0) {
              t.userData.hitCooldown = Math.max(0, t.userData.hitCooldown - dt);
            }
            if (t.position.z > player.position.z + 150) {
              t.position.z -= WORLD_SPAN_Z;
              t.position.x = (Math.random() < 0.5 ? -1 : 1) * (66 + Math.random() * 118);
              t.userData.hitCooldown = 0;
            }
            const dx = player.position.x - t.position.x;
            const dz = player.position.z - t.position.z;
            const hitR = t.userData.radius + 3.0;
            const distSq = dx * dx + dz * dz;
            if (distSq < hitR * hitR && player.position.y < t.userData.height) {
              const dist = Math.sqrt(distSq);
              const nx = dist > 0.001 ? dx / dist : (player.position.x >= 0 ? 1 : -1);
              const nz = dist > 0.001 ? dz / dist : 0;
              // Push cleanly outside tower radius along radial normal (X and Z)
              const pushDist = hitR + 2.5;
              player.position.x = t.position.x + nx * pushDist;
              player.position.z = t.position.z + nz * pushDist;
              if ((t.userData.hitCooldown || 0) <= 0) {
                t.userData.hitCooldown = 0.85;
                hull -= 22;
                cameraShake = 1.25;
                flashDamage();
                sfx.playExplosion(false);
                if (hull <= 0) {
                  triggerGameOver(false, 'TOWER COLLISION');
                  break;
                }
              }
            }
          }

          // Friendly Wingmen in 360° & 5v5
          for (let idx = 0; idx < allies.length; idx++) {
            const a = allies[idx];
            a.phase += dt * 0.85;
            a.fireTimer -= dt;
            if (currentMode === '5v5' && enemies.length > 0 && wingmanOrder !== 'regroup') {
              // Pick target based on active tactical order
              let target = enemies[0];
              let bestDist = Infinity;
              for (const e of enemies) {
                const refPos = wingmanOrder === 'cover' ? player.position : a.mesh.position;
                const d = e.mesh.position.distanceTo(refPos);
                if (d < bestDist) { bestDist = d; target = e; }
              }
              const desired = target.mesh.position.clone().add(
                new THREE.Vector3(Math.sin(a.phase) * 26, 6 + Math.cos(a.phase * 0.8) * 8, wingmanOrder === 'cover' ? 28 : 42)
              );
              a.mesh.position.lerp(desired, Math.min(1, dt * (wingmanOrder === 'attack' ? 2.4 : 2.1)));
              a.mesh.lookAt(target.mesh.position);
              if (a.fireTimer <= 0 && bestDist < 420) {
                a.fireTimer = 1.6 + Math.random() * 0.9;
                fireAllyMissile(a, target);
              }
            } else {
              // Tight echelon / V-formation flanking the player
              const side = idx % 2 === 0 ? -1 : 1;
              const rank = Math.floor(idx / 2) + 1;
              const formOffset = new THREE.Vector3(side * (22 + rank * 14), 3 + rank * 2, rank * 18 + Math.cos(a.phase) * 4);
              const targetPos = player.position.clone().add(formOffset.applyQuaternion(player.quaternion));
              a.mesh.position.lerp(targetPos, Math.min(1, dt * 3.8));
              a.mesh.rotation.copy(player.rotation);
            }
          }
          for (const h of hills) {
            if (h.position.z > player.position.z + 240) h.position.z -= WORLD_SPAN_Z * 2;
          }

          // Energy Barrier Gates
          for (let i = barriers.length - 1; i >= 0; i--) {
            const b = barriers[i];
            b.mesh.rotation.z += dt * 0.9;
            if (!b.passed && b.mesh.position.distanceTo(player.position) < 16) {
              b.passed = true;
              barriersCleared++;
              if (upgradeSystems) upgradeSystems.pulseEMP('gate');
              bumpCombo(500);
              const gateMaxHull = (AIRCRAFT[currentPlaneKey] || AIRCRAFT.raptor).hull;
              missiles += 2; flareCount += 2; nitro = Math.min(100, nitro + 35); hull = Math.min(gateMaxHull, hull + 12);
              doubleSpeedTimer = 3.0;
              document.getElementById('hud-missiles').textContent = missiles;
              document.getElementById('hud-flares').textContent = flareCount;
              sfx.playBonus();
              showBanner(bonusBanner, 'GATE • +2 MSL • +2 FLARE • +35% NITRO');
            }
            if (b.mesh.position.z > player.position.z + 100) {
              disposeDynamicObject(b.mesh); barriers.splice(i, 1); createBarrier(player.position.z - 1500);
            }
          }

          // Destructible Fuel Depots
          for (let i = depots.length - 1; i >= 0; i--) {
            if (depots[i].mesh.position.z > player.position.z + 120) {
              depots[i].mesh.position.z -= 1800;
            }
          }

          // Enemies & Lock-on (Competitive FFA in non-5v5, Red Squad in 5v5)
          const minEnemies = currentMode === '5v5' ? 5 : 4;
          if (enemies.length < minEnemies) spawnEnemy();
          lockTarget = null;
          let bestDot = 0.72, sixThreat = false;
          const metrics = [];
          for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            e.phase += dt * 1.3;
            e.mesh.position.z -= e.speed * dt;
            e.mesh.position.x += Math.sin(e.phase) * 28 * dt;
            e.mesh.rotation.z = -Math.sin(e.phase) * 0.45;
            if (e.hp < 50 && Math.random() < 0.35) spawnParticle(e.mesh.position, 0x1f2937, 1.1, 0.4);
            if (e.mesh.position.z > player.position.z + 140 || e.mesh.position.z < player.position.z - 640) {
              e.mesh.position.z = player.position.z - 340 - Math.random() * 140;
              e.mesh.position.x = player.position.x + (Math.random() - 0.5) * 140;
            }
            e.fireTimer -= dt;
            if (e.fireTimer <= 0) {
              e.fireTimer = currentDiff.enemyFireInterval * (0.7 + Math.random() * 0.6);
              if (currentMode !== '5v5' && enemies.length > 1 && Math.random() < 0.55) {
                let rival = null, minD = Infinity;
                for (let k = 0; k < enemies.length; k++) {
                  if (k === i) continue;
                  const d = enemies[k].mesh.position.distanceTo(e.mesh.position);
                  if (d < minD) { minD = d; rival = enemies[k]; }
                }
                fireEnemyMissile(e, rival);
              } else {
                fireEnemyMissile(e, null);
              }
            }
            const toE = e.mesh.position.clone().sub(player.position);
            const dist = toE.length();
            const dot = forward.dot(toE.normalize());
            if (dot > bestDot && dist < 500) {
              bestDot = dot;
              lockTarget = e;
            }
            if (dot < -0.5 && dist < 240) sixThreat = true;
            metrics.push({ e, dist });
          }
          document.getElementById('six-clock-alert').classList.toggle('hidden', !sixThreat);

          // Render Enemy Reticles & Lead Pip via recycled DOM Pool
          let activeReticles = 0;
          let showLeadPip = false;
          for (const item of metrics) {
            const proj = item.e.mesh.position.clone().project(camera);
            if (proj.z > 0 && proj.z < 1) {
              const sx = (proj.x * 0.5 + 0.5) * window.innerWidth;
              const sy = (-proj.y * 0.5 + 0.5) * window.innerHeight;
              const isLocked = lockTarget === item.e;
              const node = getReticleNode(activeReticles++);
              node.box.style.display = 'block';
              node.box.className = `fixed w-12 h-12 rounded border-2 pointer-events-none ${isLocked ? 'border-red-400 lock-active' : 'border-amber-300/75'}`;
              node.box.style.left = `${sx}px`;
              node.box.style.top = `${sy}px`;
              node.lbl.className = `mono text-[9px] text-center -mt-4 whitespace-nowrap ${isLocked ? 'text-red-300 font-bold' : 'text-amber-200'}`;
              node.lbl.textContent = `${item.e.callsign} ${Math.round(item.dist)}M`;

              if (isLocked) {
                const leadPos = item.e.mesh.position.clone();
                leadPos.z -= item.e.speed * (item.dist / 430);
                const lp = leadPos.project(camera);
                if (lp.z > 0 && lp.z < 1) {
                  showLeadPip = true;
                  leadPipEl.style.display = 'block';
                  leadPipEl.style.left = `${(lp.x * 0.5 + 0.5) * window.innerWidth}px`;
                  leadPipEl.style.top = `${(-lp.y * 0.5 + 0.5) * window.innerHeight}px`;
                }
              }
            }
          }
          for (let k = activeReticles; k < reticlePool.length; k++) reticlePool[k].box.style.display = 'none';
          if (!showLeadPip) leadPipEl.style.display = 'none';

          // Flares update
          for (let i = flares.length - 1; i >= 0; i--) {
            const f = flares[i];
            f.life -= dt;
            f.mesh.position.addScaledVector(f.vel, dt);
            spawnParticle(f.mesh.position, 0xfef08a, 0.7, 0.25);
            if (f.life <= 0) { disposeDynamicObject(f.mesh); flares.splice(i, 1); }
          }

          // Player Bullets
          for (let i = playerBullets.length - 1; i >= 0; i--) {
            const b = playerBullets[i];
            b.life -= dt;
            b.mesh.position.addScaledVector(b.vel, dt);
            let hit = false;
            for (let j = enemies.length - 1; j >= 0; j--) {
              if (b.mesh.position.distanceTo(enemies[j].mesh.position) < 6.8) {
                enemies[j].hp -= 35; hit = true; flashHitMarker();
                if (enemies[j].hp <= 0) {
                  spawnExplosion(enemies[j].mesh.position.clone(), true);
                  bumpCombo(1500); kills++; blueKills++; nitro = Math.min(100, nitro + 18);
                  showBanner(killFeed, `${enemies[j].callsign} DOWN +1500`);
                  disposeDynamicObject(enemies[j].mesh); enemies.splice(j, 1);
                }
                break;
              }
            }
            if (!hit) {
              for (let j = depots.length - 1; j >= 0; j--) {
                if (b.mesh.position.distanceTo(depots[j].mesh.position) < 11) {
                  depots[j].hp -= 30; hit = true; flashHitMarker();
                  if (depots[j].hp <= 0) {
                    spawnExplosion(depots[j].mesh.position.clone(), true);
                    bumpCombo(1000); depotsDestroyed++;
                    showBanner(bonusBanner, 'FUEL DEPOT DESTROYED +1000');
                    disposeDynamicObject(depots[j].mesh); depots.splice(j, 1);
                  }
                  break;
                }
              }
            }
            if (hit || b.life <= 0) { disposeDynamicObject(b.mesh); playerBullets.splice(i, 1); }
          }

          // Player Missiles
          for (let i = playerMissiles.length - 1; i >= 0; i--) {
            const m = playerMissiles[i];
            m.life -= dt;
            let targetMesh = null;
            if (m.target && enemies.includes(m.target)) targetMesh = m.target.mesh;
            else if (m.target && upgradeSystems) targetMesh = upgradeSystems.getTargetMesh(m.target);
            if (targetMesh) {
              const dir = targetMesh.position.clone().sub(m.mesh.position).normalize();
              m.vel.lerp(dir.multiplyScalar(285), dt * 6.8);
              m.mesh.lookAt(targetMesh.position);
            }
            m.mesh.position.addScaledVector(m.vel, dt);
            spawnParticle(m.mesh.position, 0xfde68a, 0.5, 0.25);
            let hit = false;
            for (let j = enemies.length - 1; j >= 0; j--) {
              if (m.mesh.position.distanceTo(enemies[j].mesh.position) < 9.8) {
                spawnExplosion(enemies[j].mesh.position.clone(), true);
                bumpCombo(1500); kills++; blueKills++; nitro = Math.min(100, nitro + 22);
                showBanner(killFeed, `${enemies[j].callsign} DOWN +1500`);
                disposeDynamicObject(enemies[j].mesh); enemies.splice(j, 1);
                hit = true;
                break;
              }
            }
            if (hit || m.life <= 0) {
              disposeDynamicObject(m.mesh);
              playerMissiles.splice(i, 1);
            }
          }

          // REALISTIC HOMING 3D ENEMY & ALLY MISSILES + RWR WARNING
          let closestMissileDist = Infinity;
          let activeDiamonds = 0;
          for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
            const ep = enemyProjectiles[i];
            ep.life -= dt;
            if (ep.targetEnemy && enemies.includes(ep.targetEnemy)) {
              const toT = ep.targetEnemy.mesh.position.clone().sub(ep.mesh.position).normalize();
              ep.vel.lerp(toT.multiplyScalar(ep.shooterIsAlly ? 210 : currentDiff.missileSpeed), Math.min(1, dt * 3.8));
              ep.mesh.lookAt(ep.mesh.position.clone().add(ep.vel));
            } else if (!ep.shooterIsAlly && !ep.spoofed) {
              const toP = player.position.clone().sub(ep.mesh.position).normalize();
              const desired = toP.multiplyScalar(currentDiff.missileSpeed);
              ep.vel.lerp(desired, Math.min(1, dt * currentDiff.missileTurn));
              ep.mesh.lookAt(ep.mesh.position.clone().add(ep.vel));
            }
            ep.mesh.position.addScaledVector(ep.vel, dt);
            ep.smokeTimer -= dt;
            if (ep.smokeTimer <= 0) {
              ep.smokeTimer = 0.045;
              spawnParticle(ep.mesh.position.clone(), ep.shooterIsAlly ? 0x6ee7b7 : 0xe2e8f0, 0.72, 0.45);
            }

            // Bot-vs-bot or Ally-vs-Red hit detection
            if (ep.targetEnemy && enemies.includes(ep.targetEnemy) && ep.mesh.position.distanceTo(ep.targetEnemy.mesh.position) < 9.5) {
              const victim = ep.targetEnemy;
              spawnExplosion(victim.mesh.position.clone(), true);
              if (ep.shooter) botKillCounts[ep.shooter] = (botKillCounts[ep.shooter] || 0) + 1;
              if (ep.shooterIsAlly) blueKills++; else redKills++;
              showBanner(killFeed, `${ep.shooter || 'BOT'} DOWNED ${victim.callsign}`);
              const vIdx = enemies.indexOf(victim);
              if (vIdx !== -1) {
                disposeDynamicObject(victim.mesh);
                enemies.splice(vIdx, 1);
              }
              disposeDynamicObject(ep.mesh);
              enemyProjectiles.splice(i, 1);
              continue;
            }

            const distP = ep.mesh.position.distanceTo(player.position);
            if (!ep.shooterIsAlly && !ep.spoofed && distP < closestMissileDist) closestMissileDist = distP;

            // Directional red diamond missile warning via DOM pool
            const mp = ep.mesh.position.clone().project(camera);
            if (!ep.shooterIsAlly && mp.z > 0 && mp.z < 1 && distP < 360) {
              const d = getDiamondNode(activeDiamonds++);
              d.style.display = 'block';
              d.style.left = `${(mp.x * 0.5 + 0.5) * window.innerWidth}px`;
              d.style.top = `${(-mp.y * 0.5 + 0.5) * window.innerHeight}px`;
            }

            if (ep.mesh.position.y <= 1.2) {
              spawnExplosion(ep.mesh.position.clone(), false);
              disposeDynamicObject(ep.mesh); enemyProjectiles.splice(i, 1); continue;
            }
            if (!ep.shooterIsAlly && distP < 5.4) {
              hull -= currentDiff.enemyDamage;
              redKills++;
              cameraShake = 1.0; flashDamage(); sfx.playExplosion(false);
              disposeDynamicObject(ep.mesh); enemyProjectiles.splice(i, 1);
              if (hull <= 0) triggerGameOver(false, 'HIT BY ENEMY MISSILE');
              continue;
            }
            if (ep.life <= 0) { disposeDynamicObject(ep.mesh); enemyProjectiles.splice(i, 1); }
          }
          for (let k = activeDiamonds; k < diamondPool.length; k++) diamondPool[k].style.display = 'none';

          missileWarnBanner.classList.toggle('hidden', closestMissileDist > 260);
          if (closestMissileDist < 260) {
            rwrTimer -= dt;
            if (rwrTimer <= 0) {
              rwrTimer = Math.max(0.11, closestMissileDist / 650);
              sfx.playRWRBeep(closestMissileDist < 110 ? 1580 : 1220);
            }
          }

          // Seven modular Canyon Strike upgrades (bosses, weather, EMP, geysers, routes, tanker).
          if (upgradeSystems) upgradeSystems.update(dt);

          // Pooled Particles update (no scene removal or GC churn)
          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            if (!p.active) continue;
            p.life -= dt;
            if (p.life <= 0) {
              p.active = false;
              p.mesh.visible = false;
              continue;
            }
            p.mesh.position.addScaledVector(p.vel, dt);
            p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
          }

          // Camera Modes (Chase / Wide / Cockpit) + portrait aspect FOV compensation + nitro warp
          const aspectBoost = camera.aspect < 1 ? Math.min(18, (1 - camera.aspect) * 30) : 0;
          const targetFov = (nitroTimer > 0 ? 84 : cameraMode === 1 ? 74 : 64) + aspectBoost;
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 6);
          camera.updateProjectionMatrix();

          if (cameraMode === 2) {
            camera.position.copy(player.position).add(new THREE.Vector3(0, 1.4, -1.2).applyQuaternion(player.quaternion));
            camera.lookAt(player.position.clone().addScaledVector(forward, 60));
            const hdg = ((Math.round((-yaw * 180) / Math.PI) % 360) + 360) % 360;
            document.getElementById('cockpit-heading').textContent = `HDG ${String(hdg).padStart(3, '0')}°`;
          } else {
            const camDist = cameraMode === 1 ? 34 : 23;
            const camHeight = cameraMode === 1 ? 13 : 8.2;
            const camOffset = new THREE.Vector3(0, camHeight, camDist).applyQuaternion(player.quaternion);
            camera.position.lerp(player.position.clone().add(camOffset), Math.min(1, dt * 8.5));
            if (cameraShake > 0) {
              camera.position.x += (Math.random() - 0.5) * cameraShake;
              camera.position.y += (Math.random() - 0.5) * cameraShake;
              cameraShake = Math.max(0, cameraShake - dt * 3.5);
            }
            camera.lookAt(player.position.clone().addScaledVector(forward, 34));
          }

          // HUD updates
          const maxHull = (AIRCRAFT[currentPlaneKey] || AIRCRAFT.raptor).hull;
          const gForce = (1.0 + Math.abs(roll) * 4.2 + Math.abs(pitchInput) * 2.4).toFixed(1);
          const mach = (speed / 120 * 0.92).toFixed(2);
          document.getElementById('hud-score').textContent = score.toLocaleString();
          document.getElementById('hud-speed').textContent = Math.round(speed * 3.6);
          document.getElementById('hud-mach').textContent = `M${mach}`;
          document.getElementById('hud-gforce').textContent = `${gForce}G`;
          document.getElementById('hud-alt').textContent = Math.max(0, Math.round(player.position.y));
          document.getElementById('hud-hull-bar').style.width = `${Math.max(0, (hull / maxHull) * 100)}%`;
          document.getElementById('hud-nitro-bar').style.width = `${Math.round(nitro)}%`;
          document.getElementById('hud-nitro-pct').textContent = `${Math.round(nitro)}%`;
          document.getElementById('hud-flight-tag').textContent = reverseThrust ? 'REV' : 'FWD';
          document.getElementById('btn-nitro').classList.toggle('nitro-ready', nitro >= 100);
          // Compact Live Scorecard (dirty-checked to avoid per-frame DOM thrash)
          const scEl = document.getElementById('live-scorecard');
          let nextScorecardHtml = '';
          if (currentMode === '5v5') {
            nextScorecardHtml =
              `<div class="flex justify-between font-bold border-b border-teal-400/25 pb-0.5 mb-1">` +
                `<span class="text-emerald-300">BLUE ${blueKills}</span>` +
                `<span class="text-slate-400">VS</span>` +
                `<span class="text-rose-400">RED ${redKills}</span>` +
              `</div>` +
              `<div class="flex justify-between text-teal-200"><span>YOU</span><span>${kills}</span></div>` +
              Object.entries(botKillCounts)
                .filter(([, v]) => v > 0)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3)
                .map(([name, val]) => `<div class="flex justify-between ${name.startsWith('ALPHA') ? 'text-emerald-300/90' : 'text-rose-300/90'}"><span>${name}</span><span>${val}</span></div>`)
                .join('');
          } else {
            const rows = [{ name: 'YOU', val: kills, isMe: true }]
              .concat(Object.entries(botKillCounts).map(([name, val]) => ({ name, val, isMe: false })))
              .sort((a, b) => b.val - a.val)
              .slice(0, 4);
            nextScorecardHtml =
              `<div class="text-teal-300 font-bold border-b border-teal-400/25 pb-0.5 mb-1 tracking-wider">SCORECARD (FFA)</div>` +
              rows.map(r => `<div class="flex justify-between ${r.isMe ? 'text-amber-300 font-bold' : 'text-slate-200'}"><span>${r.name}</span><span>${r.val}</span></div>`).join('');
          }
          if (nextScorecardHtml !== lastScorecardHtml) {
            lastScorecardHtml = nextScorecardHtml;
            scEl.innerHTML = nextScorecardHtml;
          }

          drawRadar();
        }

        renderer.render(scene, camera);
      }

      requestAnimationFrame(animate);
    })();
