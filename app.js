// Extracted inline script 1

    window.addEventListener('load', () => {
      'use strict';

      function showFatalError(msg) {
        const loading = document.getElementById('loading-screen');
        if (loading) loading.classList.add('hidden');
        const errBox = document.getElementById('webgl-error');
        const errMsg = document.getElementById('webgl-error-msg');
        if (errMsg) errMsg.textContent = String(msg || 'Unknown initialization error.');
        if (errBox) errBox.classList.remove('hidden');
      }

      if (typeof THREE === 'undefined') {
        showFatalError('Three.js failed to load from CDN. Check your connection and refresh.');
        return;
      }

      try {
        initCanyonStrike();
      } catch (err) {
        console.error(err);
        showFatalError(err && err.message ? err.message : err);
      }

      function initCanyonStrike() {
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

            const len = this.ctx.sampleRate * 1.4;
            this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
            const data = this.noiseBuf.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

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
            filter.frequency.exponentialRampToValueAtTime(160, t + 0.4);
            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.36, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
            src.connect(filter); filter.connect(gain); gain.connect(this.comp);
            src.start(t); src.stop(t + 0.42);
          }
          playExplosion(big = true) {
            if (!this.ctx || this.muted || !this.noiseBuf) return;
            const t = this.ctx.currentTime;
            const dur = big ? 0.68 : 0.32;
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuf;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(big ? 480 : 680, t);
            filter.frequency.exponentialRampToValueAtTime(55, t + dur);
            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(big ? 0.6 : 0.32, t);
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
            g.gain.exponentialRampToValueAtTime(0.001, t + 1.35);
            src.connect(f); f.connect(g); g.connect(this.comp);
            src.start(t); src.stop(t + 1.38);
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
        // 2. CONFIGURATION, MODES & SHARED WORLD DIMENSIONS
        // ============================================================
        // Vibrant sunlit golden-turquoise mist + crisp storm/dusk/night presets
        const WEATHER = {
          mist:  { skyTop: 0x0ea5e9, skyMid: 0x46b5c4, horizon: 0xb7ebe0, fog: 0x7cd6cf, fogDensity: 0.00095, sun: 0xfff0c2, amb: 0xd9f99d, riverDeep: 0x065f7a, riverShallow: 0x14b8a6, sunDir: new THREE.Vector3(0.45, 0.38, -0.80).normalize(), stars: 0.0 },
          storm: { skyTop: 0x09101d, skyMid: 0x1e293b, horizon: 0x3b4d63, fog: 0x1e293b, fogDensity: 0.00180, sun: 0x94a3b8, amb: 0x64748b, riverDeep: 0x071a26, riverShallow: 0x164152, sunDir: new THREE.Vector3(0.20, 0.50, -0.84).normalize(), stars: 0.0 },
          dusk:  { skyTop: 0x221038, skyMid: 0x8b2f15, horizon: 0xfb923c, fog: 0x7a311b, fogDensity: 0.00125, sun: 0xfdba74, amb: 0xfdba74, riverDeep: 0x241336, riverShallow: 0x9a3d1f, sunDir: new THREE.Vector3(0.18, 0.16, -0.96).normalize(), stars: 0.25 },
          night: { skyTop: 0x020612, skyMid: 0x0a162f, horizon: 0x1d346b, fog: 0x0b152c, fogDensity: 0.00142, sun: 0xcbd5e1, amb: 0x475569, riverDeep: 0x040b18, riverShallow: 0x0e3a5c, sunDir: new THREE.Vector3(-0.35, 0.42, -0.83).normalize(), stars: 1.0 }
        };

        const LIVERIES = {
          teal:    { hull: 0x476678, accent: 0x22d3ee },
          viper:   { hull: 0x8b6b4a, accent: 0xf97316 },
          stealth: { hull: 0x22262f, accent: 0xa855f7 },
          arctic:  { hull: 0xdbe4ee, accent: 0xef4444 }
        };

        const AIRCRAFT = {
          raptor:    { name: 'F-22 RAPTOR',     speed: 122, turn: 1.00, hull: 100, missileBonus: 0, wingSpan: 9.4,  sweepNitro: false },
          felon:     { name: 'SU-57 FELON',     speed: 126, turn: 1.24, hull: 95,  missileBonus: 1, wingSpan: 10.2, sweepNitro: false },
          blackbird: { name: 'SR-71 BLACKBIRD', speed: 148, turn: 0.88, hull: 85,  missileBonus: 0, wingSpan: 8.6,  sweepNitro: false },
          warthog:   { name: 'A-10 WARTHOG',    speed: 104, turn: 0.96, hull: 145, missileBonus: 4, wingSpan: 11.4, sweepNitro: false },
          tomcat:    { name: 'F-14 TOMCAT',     speed: 132, turn: 1.08, hull: 112, missileBonus: 2, wingSpan: 10.8, sweepNitro: true  }
        };

        const DIFFICULTIES = {
          easy:   { label: 'EASY',   enemySpeed: 74,  enemyFireInterval: 2.4,  enemyDamage: 9,  rewardMult: 1.0, startMissiles: 8, missileTurn: 1.35, missileSpeed: 142 },
          medium: { label: 'MEDIUM', enemySpeed: 92,  enemyFireInterval: 1.6,  enemyDamage: 13, rewardMult: 1.5, startMissiles: 6, missileTurn: 2.25, missileSpeed: 168 },
          hard:   { label: 'HARD',   enemySpeed: 112, enemyFireInterval: 1.05, enemyDamage: 18, rewardMult: 2.0, startMissiles: 5, missileTurn: 3.10, missileSpeed: 192 }
        };

        // Shared exact world geometry dimensions (visuals AND collision read these exact functions!)
        const CANYON_SEG_LEN = 1200;
        const CANYON_HALF_BASE = 148;
        const FINISH_REAR_Z = 340;
        const FINISH_DAM_Z = -2560;
        const FINISH_DISTANCE = 2700; // Extraction Arch sits just past the Hydro-Dam
        const ARENA_BASE_INNER_R = 500; // 1,000m+ circular mountain-ring battleground

        function normalizeAngle(a) {
          while (a > Math.PI) a -= Math.PI * 2;
          while (a < -Math.PI) a += Math.PI * 2;
          return a;
        }
        function getCanyonWallInnerX(side, z) {
          // Exact 1200m periodic curve so tiled wall segments weld with zero seam
          const w1 = Math.sin(z * (Math.PI * 2 / 600)) * 18;
          const w2 = Math.cos(z * (Math.PI * 2 / 300)) * 10;
          return side * (CANYON_HALF_BASE + w1 + w2);
        }
        function getArenaWallInnerR(angle) {
          // Integer harmonics guarantee a seamless closed ring
          return ARENA_BASE_INNER_R + Math.sin(angle * 7) * 16 + Math.cos(angle * 11) * 10;
        }

        let currentMode = 'finish'; // 'finish' | 'endless' | '5v5'
        let currentDiffKey = 'medium';
        let currentDiff = DIFFICULTIES.medium;
        let currentPlaneKey = 'raptor';
        let currentLiveryKey = 'teal';
        let currentWeatherKey = 'mist';
        let selectedWeatherKey = 'mist';
        let cameraMode = 0; // 0: Chase, 1: Wide Tactical, 2: Cockpit

        // ============================================================
        // 3. THREE.JS RENDERER, LIGHTING & FAST GLSL SHADERS
        // ============================================================
        const canvas = document.getElementById('game-canvas');
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
        const initW = Math.max(1, window.innerWidth);
        const initH = Math.max(1, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        renderer.setSize(initW, initH);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.42;
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.shadowMap.enabled = false; // Zero shadow-map stalls on mobile; vertex-lit + 3-pt rig renders blazingly fast

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(64, initW / initH, 0.5, 2400);
        camera.position.set(0, 56, 36);

        scene.background = new THREE.Color(WEATHER.mist.skyMid);
        scene.fog = new THREE.FogExp2(WEATHER.mist.fog, WEATHER.mist.fogDensity);

        const hemiLight = new THREE.HemisphereLight(WEATHER.mist.amb, 0x2dd4bf, 1.32);
        scene.add(hemiLight);
        const sunLight = new THREE.DirectionalLight(WEATHER.mist.sun, 1.95);
        sunLight.position.set(180, 240, -160);
        scene.add(sunLight);
        const riverBounce = new THREE.DirectionalLight(0x38bdf8, 0.72);
        riverBounce.position.set(0, -80, 0);
        scene.add(riverBounce);

        // Fast 3-octave GLSL Procedural Sky Dome (safe pow bases for all GPUs)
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
              for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
              return v;
            }
            void main() {
              vec3 d = normalize(vWorldDir);
              float h = clamp(d.y, 0.0, 1.0);
              vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.35, h));
              col = mix(col, uTopColor, smoothstep(0.28, 0.92, h));

              float sunDot = max(dot(d, normalize(uSunDir)), 0.0001);
              col += uSunColor * pow(sunDot, 10.0) * 0.42;
              col += uSunColor * smoothstep(0.996, 0.9992, sunDot) * 1.45;

              if (d.y > 0.04) {
                vec2 uv = d.xz / (d.y + 0.16) * 1.35 + vec2(uTime * 0.015, uTime * 0.008);
                float c = smoothstep(0.45, 0.78, fbm(uv));
                col = mix(col, mix(uSunColor, vec3(0.97), 0.42) * (0.72 + uLightning * 0.8), c * smoothstep(0.04, 0.25, d.y) * 0.48);
              }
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
        const skyDome = new THREE.Mesh(new THREE.SphereGeometry(2000, 28, 18), skyMat);
        scene.add(skyDome);

        // Reflective Animated Water Shader (synced uFogColor & uFogDensity + safe pow!)
        const riverUniforms = {
          uTime: { value: 0 },
          uDeepColor: { value: new THREE.Color(WEATHER.mist.riverDeep) },
          uShallowColor: { value: new THREE.Color(WEATHER.mist.riverShallow) },
          uSkyColor: { value: new THREE.Color(WEATHER.mist.horizon) },
          uFogColor: { value: new THREE.Color(WEATHER.mist.fog) },
          uFogDensity: { value: WEATHER.mist.fogDensity },
          uSunColor: { value: new THREE.Color(WEATHER.mist.sun) },
          uSunDir: { value: WEATHER.mist.sunDir.clone() },
          uPlayerPos: { value: new THREE.Vector3(0, 48, 0) },
          uIsArena: { value: 0.0 }
        };
        const riverMat = new THREE.ShaderMaterial({
          uniforms: riverUniforms,
          vertexShader: `
            varying vec3 vWorldPos;
            void main() {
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
            uniform vec3 uFogColor;
            uniform float uFogDensity;
            uniform vec3 uSunColor;
            uniform vec3 uSunDir;
            uniform vec3 uPlayerPos;
            uniform float uIsArena;
            varying vec3 vWorldPos;

            void main() {
              float edge = uIsArena > 0.5
                ? length(vWorldPos.xz) / 515.0
                : abs(vWorldPos.x) / 160.0;
              float w1 = sin(vWorldPos.x * 0.14 + uTime * 2.2 + vWorldPos.z * 0.08) * 0.5;
              float w2 = cos(vWorldPos.z * 0.18 - uTime * 3.0 + vWorldPos.x * 0.07) * 0.5;
              float ripple = (w1 + w2) * 0.5;

              vec3 waterCol = mix(uDeepColor, uShallowColor, smoothstep(0.28, 0.90, edge) + ripple * 0.10);
              float foam = smoothstep(0.84, 0.96, edge + ripple * 0.05);
              waterCol = mix(waterCol, vec3(0.88, 0.99, 1.0), foam * 0.52);

              vec3 viewDir = normalize(uPlayerPos - vWorldPos);
              vec3 norm = normalize(vec3(ripple * 0.16, 1.0, (w1 - w2) * 0.16));
              float fresnel = pow(max(1.0 - max(dot(viewDir, norm), 0.0), 0.0001), 3.0);
              waterCol = mix(waterCol, uSkyColor, fresnel * 0.55);

              vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
              float spec = pow(max(dot(norm, halfVec), 0.0001), 38.0);
              waterCol += uSunColor * spec * 1.25;

              float dist = length(vWorldPos - uPlayerPos);
              float fogArg = dist * uFogDensity;
              float fogAmt = 1.0 - exp(-(fogArg * fogArg));
              waterCol = mix(waterCol, uFogColor, clamp(fogAmt, 0.0, 1.0));
              gl_FragColor = vec4(waterCol, 1.0);
            }
          `
        });

        const waterSurfaceGeo = new THREE.PlaneGeometry(380, 4200, 1, 1);
        waterSurfaceGeo.rotateX(-Math.PI / 2);
        const river = new THREE.Mesh(waterSurfaceGeo, riverMat);
        river.position.set(0, 0, -1200);
        scene.add(river);

        const arenaWaterGeo = new THREE.CircleGeometry(575, 48);
        arenaWaterGeo.rotateX(-Math.PI / 2);
        const arenaWater = new THREE.Mesh(arenaWaterGeo, riverMat);
        arenaWater.position.set(0, 0, 0);
        arenaWater.visible = false;
        scene.add(arenaWater);

        // Animated Waterfall Shader Material
        const waterfallUniforms = { uTime: { value: 0 } };
        const waterfallMat = new THREE.ShaderMaterial({
          uniforms: waterfallUniforms,
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform float uTime;
            varying vec2 vUv;
            void main() {
              float flow = sin(vUv.y * 32.0 + uTime * 11.0) * 0.5 + 0.5;
              float streak = sin(vUv.x * 26.0 + sin(vUv.y * 8.0 + uTime * 3.0)) * 0.5 + 0.5;
              vec3 col = mix(vec3(0.32, 0.78, 0.96), vec3(0.95, 0.99, 1.0), flow * 0.55 + streak * 0.45);
              float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
              float topFade = smoothstep(1.0, 0.88, vUv.y);
              gl_FragColor = vec4(col, 0.78 * edgeFade * topFade);
            }
          `
        });

        // Fast small procedural textures
        function makeHullPanelTexture() {
          const c = document.createElement('canvas');
          c.width = 64; c.height = 64;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#d4d8dd';
          ctx.fillRect(0, 0, 64, 64);
          ctx.strokeStyle = 'rgba(0,0,0,0.22)';
          ctx.lineWidth = 1;
          for (let i = 0; i < 64; i += 16) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 64); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(64, i); ctx.stroke();
          }
          const tex = new THREE.CanvasTexture(c);
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          return tex;
        }
        const hullBump = makeHullPanelTexture();

        const mountainMat = new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.88,
          metalness: 0.05,
          flatShading: true
        });
        const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c6866, roughness: 0.86, metalness: 0.08, flatShading: true });
        const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2a663b, roughness: 0.9, metalness: 0.04, flatShading: true });
        const splashRingMat = new THREE.MeshBasicMaterial({
          color: 0xe0f2fe, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false
        });

        // Volumetric God Rays
        const rays = [];
        const rayMat = new THREE.MeshBasicMaterial({
          color: 0xfff0c2, transparent: true, opacity: 0.06,
          depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
        });
        for (let i = 0; i < 8; i++) {
          const ray = new THREE.Mesh(new THREE.ConeGeometry(44, 360, 8, 1, true), rayMat);
          ray.position.set((i % 2 === 0 ? -1 : 1) * (25 + Math.random() * 65), 145, -i * 290 - 120);
          ray.rotation.z = -0.32;
          scene.add(ray);
          rays.push(ray);
        }

        // Storm Rain Streaks
        const MAX_RAIN = 520;
        const rainGeo = new THREE.BufferGeometry();
        const rainPos = new Float32Array(MAX_RAIN * 3);
        for (let i = 0; i < MAX_RAIN; i++) {
          rainPos[i * 3] = (Math.random() - 0.5) * 260;
          rainPos[i * 3 + 1] = Math.random() * 145;
          rainPos[i * 3 + 2] = (Math.random() - 0.5) * 260;
        }
        rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
        const rainPoints = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xcbd5e1, size: 1.25, transparent: true, opacity: 0.48 }));
        rainPoints.visible = false;
        scene.add(rainPoints);

        // Drifting Canyon Speed Clouds
        const speedClouds = [];
        const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.96, metalness: 0.0, transparent: true, opacity: 0.52 });
        const cloudGeo = new THREE.DodecahedronGeometry(12, 1);
        for (let i = 0; i < 20; i++) {
          const c = new THREE.Mesh(cloudGeo, cloudMat);
          const sc = 0.8 + (i % 3) * 0.42;
          c.scale.set(1.85 * sc, 0.55 * sc, 1.25 * sc);
          c.position.set((Math.random() - 0.5) * 220, 46 + Math.random() * 115, -i * 130 - 50);
          scene.add(c);
          speedClouds.push({ mesh: c, speed: 10 + Math.random() * 16 });
        }

        // ============================================================
        // 4. CONTINUOUS TWIN CANYON MOUNTAIN WALLS, WATERFALLS, BRIDGES & 5v5 ARENA
        // ============================================================
        const canyonGroup = new THREE.Group();
        scene.add(canyonGroup);
        const canyonWallSegments = []; // 3 left + 3 right tiling segments (period = 1200)
        const splashRings = [];
        const bridges = [];

        function colorMountainGeometry(geo, maxH) {
          const pos = geo.attributes.position;
          const colors = new Float32Array(pos.count * 3);
          const c = new THREE.Color();
          for (let i = 0; i < pos.count; i++) {
            const y = pos.getY(i);
            const hNorm = THREE.MathUtils.clamp(y / maxH, 0, 1);
            if (hNorm < 0.08) c.setHex(0x1f3a40);         // Wet shoreline base
            else if (hNorm < 0.48) c.setHex(0x526059);    // Stratified granite cliff
            else if (hNorm < 0.82) c.setHex(0x2d643d);    // Lush alpine forest ridge
            else c.setHex(0xd6e2e8);                      // High sunlit mist crest
            // Subtle warm strata variation
            const v = 0.9 + Math.sin(y * 0.14) * 0.1;
            colors[i * 3] = Math.min(1, c.r * v);
            colors[i * 3 + 1] = Math.min(1, c.g * v);
            colors[i * 3 + 2] = Math.min(1, c.b * v);
          }
          geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        }

        function createWaterfall(parent, x, yTop, z, width, rotY) {
          const wf = new THREE.Mesh(new THREE.PlaneGeometry(width, yTop + 6), waterfallMat);
          wf.position.set(x, yTop * 0.5 - 1, z);
          wf.rotation.y = rotY;
          parent.add(wf);
          const ring = new THREE.Mesh(new THREE.RingGeometry(width * 0.35, width * 0.85, 16), splashRingMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(x + Math.sin(rotY) * 2.5, 0.7, z + Math.cos(rotY) * 2.5);
          parent.add(ring);
          splashRings.push({ mesh: ring, phase: Math.random() * Math.PI * 2 });
        }

        function buildCanyonWallSegment(side, segCenterZ) {
          const g = new THREE.Group();
          const zSegs = 28;
          const xCols = 5; // inner cliff foot -> cliff face -> terrace -> peak -> outer drop
          const positions = [];
          const indices = [];
          for (let iz = 0; iz <= zSegs; iz++) {
            const lz = -CANYON_SEG_LEN * 0.5 + (iz / zSegs) * CANYON_SEG_LEN;
            const worldZ = segCenterZ + lz;
            const innerX = getCanyonWallInnerX(side, worldZ);
            const ridgeWave = Math.sin(worldZ * (Math.PI * 2 / 400)) * 26 + Math.cos(worldZ * (Math.PI * 2 / 240)) * 18;
            const profile = [
              { dx: 0,   y: -8 },
              { dx: 18,  y: 95 + ridgeWave * 0.45 },
              { dx: 64,  y: 168 + ridgeWave * 0.7 },
              { dx: 138, y: 245 + ridgeWave },
              { dx: 230, y: -12 }
            ];
            for (let ix = 0; ix < xCols; ix++) {
              positions.push(innerX + side * profile[ix].dx, profile[ix].y, lz);
            }
          }
          for (let iz = 0; iz < zSegs; iz++) {
            for (let ix = 0; ix < xCols - 1; ix++) {
              const a = iz * xCols + ix;
              const b = a + 1;
              const c = a + xCols;
              const d = c + 1;
              if (side > 0) {
                indices.push(a, c, b, b, c, d);
              } else {
                indices.push(a, b, c, b, d, c);
              }
            }
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
          geo.setIndex(indices);
          geo.computeVertexNormals();
          colorMountainGeometry(geo, 260);
          g.add(new THREE.Mesh(geo, mountainMat));

          // Waterfalls pouring down both mountain walls into the river
          [-380, 120, 440].forEach((lz, k) => {
            if ((k + (side > 0 ? 1 : 0)) % 2 === 0) {
              const wz = segCenterZ + lz;
              const wx = getCanyonWallInnerX(side, wz) + side * 12;
              createWaterfall(g, wx, 130 + (k % 2) * 32, lz, 20 + (k % 2) * 8, side > 0 ? -Math.PI / 2 : Math.PI / 2);
            }
          });

          g.position.z = segCenterZ;
          canyonGroup.add(g);
          canyonWallSegments.push({ mesh: g, side });
        }

        // 3 seamless segments on each side (total span 3600m)
        for (const side of [-1, 1]) {
          buildCanyonWallSegment(side, 0);
          buildCanyonWallSegment(side, -1200);
          buildCanyonWallSegment(side, -2400);
        }

        // Rear canyon headwall closing behind player in FINISH mode
        const rearWallGeo = new THREE.PlaneGeometry(420, 260, 18, 8);
        const rwPos = rearWallGeo.attributes.position;
        for (let i = 0; i < rwPos.count; i++) {
          const x = rwPos.getX(i), y = rwPos.getY(i);
          rwPos.setZ(i, Math.cos(x * 0.03) * 18 + Math.sin(y * 0.05) * 12);
        }
        rearWallGeo.computeVertexNormals();
        colorMountainGeometry(rearWallGeo, 250);
        const rearWall = new THREE.Mesh(rearWallGeo, mountainMat);
        rearWall.position.set(0, 118, FINISH_REAR_Z + 12);
        canyonGroup.add(rearWall);

        // Stone Arch River Bridges (fly underneath for +750 Bridge Thread or crash into deck!)
        function createBridge(zPos) {
          const g = new THREE.Group();
          const deckY = 82;
          const deck = new THREE.Mesh(new THREE.BoxGeometry(310, 6.5, 18), stoneMat);
          deck.position.y = deckY;
          g.add(deck);
          const arch = new THREE.Mesh(
            new THREE.TorusGeometry(92, 7.5, 8, 28, Math.PI),
            stoneMat
          );
          arch.position.y = deckY - 92;
          g.add(arch);
          // Teal glowing under-arch beacon
          const beacon = new THREE.Mesh(
            new THREE.BoxGeometry(44, 1.4, 2.2),
            new THREE.MeshBasicMaterial({ color: 0x2dd4bf, blending: THREE.AdditiveBlending })
          );
          beacon.position.set(0, deckY - 4, 9.2);
          g.add(beacon);
          g.position.set(0, 0, zPos);
          canyonGroup.add(g);
          bridges.push({ mesh: g, z: zPos, deckY, threaded: false });
        }
        createBridge(-880);
        createBridge(-1820);

        // Extraction Finish Arch (behind the Hydro-Dam)
        const finishArch = new THREE.Group();
        const archRing = new THREE.Mesh(
          new THREE.TorusGeometry(74, 4.8, 12, 36, Math.PI),
          new THREE.MeshBasicMaterial({ color: 0x34d399 })
        );
        archRing.position.y = 4;
        finishArch.add(archRing);
        finishArch.position.set(0, 0, -FINISH_DISTANCE);
        canyonGroup.add(finishArch);

        // ============================================================
        // 4B. BRAND-NEW 5v5 CIRCULAR MOUNTAIN-RING BATTLEGROUND
        // ============================================================
        const arenaGroup = new THREE.Group();
        arenaGroup.visible = false;
        scene.add(arenaGroup);
        const arenaMonoliths = [];
        const arenaFountains = [];
        const fountainPlumes = [];

        function buildCircularArena() {
          const segs = 72;
          const rSteps = [0, 32, 85, 165, 250];
          const positions = [];
          const indices = [];
          for (let i = 0; i <= segs; i++) {
            const ang = (i / segs) * Math.PI * 2;
            const innerR = getArenaWallInnerR(ang);
            const ridgeWave = Math.sin(ang * 13) * 28 + Math.cos(ang * 19) * 18;
            const hProf = [-10, 118 + ridgeWave * 0.5, 198 + ridgeWave * 0.8, 272 + ridgeWave, -15];
            const ca = Math.cos(ang), sa = Math.sin(ang);
            for (let k = 0; k < rSteps.length; k++) {
              const rr = innerR + rSteps[k];
              positions.push(ca * rr, hProf[k], sa * rr);
            }
          }
          const cols = rSteps.length;
          for (let i = 0; i < segs; i++) {
            for (let k = 0; k < cols - 1; k++) {
              const a = i * cols + k;
              const b = a + 1;
              const c = a + cols;
              const d = c + 1;
              indices.push(a, c, b, b, c, d);
            }
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
          geo.setIndex(indices);
          geo.computeVertexNormals();
          colorMountainGeometry(geo, 285);
          arenaGroup.add(new THREE.Mesh(geo, mountainMat));

          // 8 Animated Waterfalls cascading down the mountain ring
          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2 + 0.2;
            const r = getArenaWallInnerR(ang) + 8;
            const wx = Math.cos(ang) * r;
            const wz = Math.sin(ang) * r;
            const rotY = Math.atan2(-wx, -wz);
            createWaterfall(arenaGroup, wx, 148 + (i % 2) * 24, wz, 26, rotY);
          }

          // 5 Tiered Animated Water Fountains (1 Grand Central + 4 Cardinal)
          const fCoords = [
            { x: 0, z: 0, scale: 1.45 },
            { x: 185, z: 0, scale: 1.0 },
            { x: -185, z: 0, scale: 1.0 },
            { x: 0, z: 185, scale: 1.0 },
            { x: 0, z: -185, scale: 1.0 }
          ];
          const jetMat = new THREE.MeshBasicMaterial({
            color: 0xa5f3fc, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false
          });
          fCoords.forEach((fc) => {
            const fg = new THREE.Group();
            const baseR = 24 * fc.scale;
            const baseH = 12 * fc.scale;
            const basin = new THREE.Mesh(new THREE.CylinderGeometry(baseR, baseR * 1.15, baseH, 16), stoneMat);
            basin.position.y = baseH * 0.5 - 1;
            const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 0.45, baseR * 0.6, baseH * 2.2, 12), stoneMat);
            tier2.position.y = baseH * 1.5;
            const plume = new THREE.Mesh(new THREE.ConeGeometry(baseR * 0.55, 68 * fc.scale, 14, 1, true), jetMat);
            plume.position.y = baseH * 2.2 + 34 * fc.scale;
            plume.rotation.x = Math.PI;
            const crown = new THREE.Mesh(new THREE.SphereGeometry(baseR * 0.48, 12, 8), jetMat);
            crown.position.y = baseH * 2.2 + 62 * fc.scale;
            const ring = new THREE.Mesh(new THREE.RingGeometry(baseR * 0.9, baseR * 1.35, 24), splashRingMat);
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = 1.0;
            fg.add(basin, tier2, plume, crown, ring);
            fg.position.set(fc.x, 0, fc.z);
            arenaGroup.add(fg);
            arenaFountains.push({ x: fc.x, z: fc.z, radius: baseR, height: baseH * 2.6 });
            fountainPlumes.push({ plume, crown, baseScale: fc.scale, phase: Math.random() * Math.PI * 2 });
          });

          // 8 Solid Tactical Stone Barrier Monoliths around the battleground
          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
            const dist = 300;
            const bx = Math.cos(ang) * dist;
            const bz = Math.sin(ang) * dist;
            const h = 95 + (i % 2) * 32;
            const r = 20;
            const m = new THREE.Group();
            const pillar = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 1.08, h, 8), stoneMat);
            pillar.position.y = h * 0.5 - 4;
            const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.85, 0), foliageMat);
            cap.scale.set(1.15, 0.45, 1.15);
            cap.position.y = h - 3;
            m.add(pillar, cap);
            m.position.set(bx, 0, bz);
            arenaGroup.add(m);
            arenaMonoliths.push({ x: bx, z: bz, radius: r * 0.95, height: h - 2 });
          }
        }
        buildCircularArena();

        // ============================================================
        // 5. SHARED RESOURCE REGISTRY & SAFE DISPOSAL
        // ============================================================
        const sharedSphereGeo = new THREE.SphereGeometry(1, 6, 6);
        const sharedBulletGeo = new THREE.BoxGeometry(0.45, 0.45, 6.2); // Punchy visible tracer streak
        const sharedBulletMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, blending: THREE.AdditiveBlending });
        const sharedShockwaveGeo = new THREE.RingGeometry(0.8, 2.3, 24);
        const sharedBarrierGeo = new THREE.TorusGeometry(15, 1.05, 10, 28);
        const sharedBarrierCoreGeo = new THREE.TorusGeometry(11.5, 0.42, 8, 24);
        const sharedBarrierMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
        const sharedBarrierCoreMat = new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.76, blending: THREE.AdditiveBlending });
        const sharedDepotTankGeo = new THREE.CylinderGeometry(4.5, 4.5, 11, 10);
        const sharedDepotMatRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
        const sharedDepotMatWhite = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
        const sharedPlayerMissileGeo = new THREE.CylinderGeometry(0.28, 0.35, 3.8, 8).rotateX(Math.PI / 2);
        const sharedPlayerMissileMatHoming = new THREE.MeshBasicMaterial({ color: 0xf97316 });
        const sharedPlayerMissileMatDumb = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        const sharedAllyMissileGeo = new THREE.CylinderGeometry(0.24, 0.3, 3.2, 8).rotateX(Math.PI / 2);
        const sharedAllyMissileMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
        const sharedFlareMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

        // Enemy Missile sub-parts
        const mslBodyGeo = new THREE.CylinderGeometry(0.28, 0.34, 4.4, 8).rotateX(Math.PI / 2);
        const mslCollarGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.4, 8).rotateX(Math.PI / 2);
        const mslNoseGeo = new THREE.ConeGeometry(0.28, 1.2, 8).rotateX(-Math.PI / 2);
        const mslFinHGeo = new THREE.BoxGeometry(1.45, 0.08, 0.85);
        const mslFinVGeo = new THREE.BoxGeometry(0.08, 1.45, 0.85);
        const mslExhaustGeo = new THREE.ConeGeometry(0.34, 2.8, 8).rotateX(Math.PI / 2);
        const mslBodyMat = new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.78, roughness: 0.25 });
        const mslCollarMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.9, roughness: 0.2 });
        const mslNoseMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
        const mslFinMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.7, roughness: 0.35 });
        const mslExhaustMat = new THREE.MeshBasicMaterial({ color: 0xffa62b, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending });

        // Aerial Mine & Flak Turret shared assets
        const mineBodyGeo = new THREE.IcosahedronGeometry(4.2, 0);
        const mineSpikeGeo = new THREE.ConeGeometry(0.7, 3.2, 5);
        const mineMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.72, roughness: 0.34 });
        const mineLightMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

        const SHARED_GEOS = new Set([
          sharedSphereGeo, sharedBulletGeo, sharedShockwaveGeo, sharedBarrierGeo, sharedBarrierCoreGeo,
          sharedDepotTankGeo, sharedPlayerMissileGeo, sharedAllyMissileGeo,
          mslBodyGeo, mslCollarGeo, mslNoseGeo, mslFinHGeo, mslFinVGeo, mslExhaustGeo,
          mineBodyGeo, mineSpikeGeo, cloudGeo
        ]);
        const SHARED_MATS = new Set([
          mountainMat, stoneMat, foliageMat, splashRingMat, waterfallMat, cloudMat,
          sharedBulletMat, sharedBarrierMat, sharedBarrierCoreMat, sharedDepotMatRed, sharedDepotMatWhite,
          sharedPlayerMissileMatHoming, sharedPlayerMissileMatDumb, sharedAllyMissileMat, sharedFlareMat,
          mslBodyMat, mslCollarMat, mslNoseMat, mslFinMat, mslExhaustMat, mineMat, mineLightMat
        ]);
        const SHARED_TEXTURES = new Set([hullBump]);

        function registerSharedGeo(g) { SHARED_GEOS.add(g); return g; }
        function registerSharedMat(m) { SHARED_MATS.add(m); return m; }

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
                ['map', 'bumpMap', 'normalMap', 'emissiveMap', 'roughnessMap', 'metalnessMap'].forEach((slot) => {
                  const tex = mat[slot];
                  if (tex && !SHARED_TEXTURES.has(tex) && tex.userData && tex.userData.dynamic) tex.dispose();
                });
                disposedMats.add(mat);
                mat.dispose();
              }
            }
          });
        }

        // ============================================================
        // 6. EXTRUDED SWEPT-WING FIGHTER JETS & MISSILE BUILDERS
        // ============================================================
        const sharedCanopyGeo = registerSharedGeo(new THREE.SphereGeometry(0.72, 12, 8));
        const sharedIntakeGeo = registerSharedGeo(new THREE.BoxGeometry(0.55, 0.65, 2.8));
        const sharedPitotGeo = registerSharedGeo(new THREE.CylinderGeometry(0.03, 0.04, 1.2, 6).rotateX(Math.PI / 2));
        const sharedStrobeGeo = registerSharedGeo(new THREE.SphereGeometry(0.16, 6, 6));
        const sharedBurnOuterGeo = registerSharedGeo(new THREE.ConeGeometry(0.38, 3.4, 8).rotateX(Math.PI / 2));
        const sharedBurnInnerGeo = registerSharedGeo(new THREE.ConeGeometry(0.20, 2.0, 8).rotateX(Math.PI / 2));
        const sharedVaporGeo = registerSharedGeo(new THREE.ConeGeometry(4.8, 6.2, 14, 1, true).rotateX(Math.PI / 2));
        const sharedNacelleGeo = registerSharedGeo(new THREE.CylinderGeometry(0.58, 0.52, 3.2, 10).rotateX(Math.PI / 2));
        const sharedSpikeGeo = registerSharedGeo(new THREE.ConeGeometry(0.45, 1.6, 8).rotateX(-Math.PI / 2));

        const sharedStrobeLMat = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0xff2b2b }));
        const sharedStrobeRMat = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0x22c55e }));
        const sharedBurnInnerMat = registerSharedMat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending }));
        const sharedBurnOuterMats = {
          player: registerSharedMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })),
          ally:   registerSharedMat(new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })),
          enemy:  registerSharedMat(new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending }))
        };
        const sharedCanopyMats = {
          friendly: registerSharedMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.92, roughness: 0.08, transparent: true, opacity: 0.78 })),
          enemy:    registerSharedMat(new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.92, roughness: 0.08, transparent: true, opacity: 0.78 }))
        };

        function createExtrudedPlanformGeo(pts, thickness = 0.16) {
          const shape = new THREE.Shape();
          shape.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
          shape.closePath();
          const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.05, bevelSegments: 1 });
          geo.translate(0, 0, -thickness * 0.5);
          geo.rotateX(Math.PI / 2);
          geo.computeVertexNormals();
          return registerSharedGeo(geo);
        }

        function createExtrudedFinGeo(rf, rr, tf, tr, height, thickness = 0.14) {
          const shape = new THREE.Shape();
          shape.moveTo(rf, 0); shape.lineTo(rr, 0); shape.lineTo(tr, height); shape.lineTo(tf, height);
          shape.closePath();
          const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 1 });
          geo.translate(0, 0, -thickness * 0.5);
          geo.rotateY(-Math.PI / 2);
          geo.computeVertexNormals();
          return registerSharedGeo(geo);
        }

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
            aileronX = 3.5; aileronZ = 2.38; aileronW = 2.3; tipOffset = { x: 5.1, y: wingY, z: 1.55 };
          } else if (planeKey === 'blackbird') {
            wingPoints = [[0, -3.9], [1.55, -0.9], [4.4, 2.35], [4.4, 3.45], [1.45, 3.25], [0, 3.0], [-1.45, 3.25], [-4.4, 3.45], [-4.4, 2.35], [-1.55, -0.9]];
            finGeo = createExtrudedFinGeo(-1.35, 0.85, 0.15, 1.45, 1.95);
            finCant = -0.24; finX = 2.35; finY = 0.42; finZ = 2.55;
            aileronX = 2.8; aileronZ = 3.48; aileronW = 2.0; tipOffset = { x: 4.35, y: wingY, z: 2.9 };
          } else if (planeKey === 'warthog') {
            wingY = 0.24;
            wingPoints = [[0, -1.05], [5.85, -0.42], [5.85, 0.82], [1.25, 1.12], [-1.25, 1.12], [-5.85, 0.82], [-5.85, -0.42]];
            stabGeo = createExtrudedPlanformGeo([[0, -0.55], [2.75, -0.35], [2.75, 0.6], [-2.75, 0.6], [-2.75, -0.35]], 0.12);
            finGeo = createExtrudedFinGeo(-0.75, 0.78, -0.35, 0.9, 1.95);
            finCant = 0.0; finX = 2.65; finY = 0.25; finZ = 3.15;
            aileronX = 4.25; aileronZ = 1.02; aileronW = 2.4; tipOffset = { x: 5.8, y: wingY, z: 0.25 };
          } else if (planeKey === 'tomcat') {
            wingPoints = [[0, -1.85], [5.5, 1.45], [5.5, 2.35], [1.55, 1.85], [0, 1.65], [-1.55, 1.85], [-5.5, 2.35], [-5.5, 1.45]];
            stabGeo = createExtrudedPlanformGeo([[0, -0.75], [3.15, 0.75], [3.15, 1.45], [0.85, 1.1], [-0.85, 1.1], [-3.15, 1.45], [-3.15, 0.75]], 0.11);
            finGeo = createExtrudedFinGeo(-1.25, 0.95, 0.15, 1.35, 2.25);
            finCant = 0.14; finX = 1.28; finY = 0.42; finZ = 2.6;
            aileronX = 3.7; aileronZ = 2.25; aileronW = 2.2; tipOffset = { x: 5.4, y: wingY, z: 1.9 };
          } else {
            wingPoints = [[0, -2.05], [1.45, -0.7], [4.8, 1.28], [4.8, 2.15], [1.65, 2.48], [0, 1.8], [-1.65, 2.48], [-4.8, 2.15], [-4.8, 1.28], [-1.45, -0.7]];
            stabGeo = createExtrudedPlanformGeo([[0, -0.68], [2.85, 0.65], [2.85, 1.3], [0.8, 1.02], [-0.8, 1.02], [-2.85, 1.3], [-2.85, 0.65]], 0.11);
            finGeo = createExtrudedFinGeo(-1.15, 0.85, 0.25, 1.28, 2.12);
            finCant = 0.30; finX = 1.18; finY = 0.42; finZ = 2.5;
            aileronX = 3.25; aileronZ = 2.38; aileronW = 2.2; tipOffset = { x: 4.75, y: wingY, z: 1.72 };
          }
          const wingGeo = createExtrudedPlanformGeo(wingPoints, 0.16);
          const aileronGeo = registerSharedGeo(new THREE.BoxGeometry(aileronW, 0.11, 0.56));
          AIRCRAFT_GEO_CACHE[planeKey] = { fuselageLen, noseLen, fuselage, nose, wingGeo, wingY, stabGeo, canardGeo, finGeo, finCant, finX, finY, finZ, aileronGeo, aileronX, aileronZ, tipOffset };
          return AIRCRAFT_GEO_CACHE[planeKey];
        }

        function buildFighterJet(isEnemy = false, isAlly = false, planeKey = 'raptor') {
          const geos = getAircraftGeos(planeKey);
          const g = new THREE.Group();
          const pal = isEnemy ? { hull: 0x1b1e24, accent: 0xef4444 } : isAlly ? { hull: 0x385c47, accent: 0x34d399 } : LIVERIES[currentLiveryKey];

          const hullMat = new THREE.MeshStandardMaterial({ color: pal.hull, bumpMap: hullBump, bumpScale: 0.1, metalness: 0.76, roughness: 0.24 });
          const accentMat = new THREE.MeshStandardMaterial({ color: pal.accent, metalness: 0.58, roughness: 0.22, emissive: pal.accent, emissiveIntensity: 0.34 });

          const fuselage = new THREE.Mesh(geos.fuselage, hullMat);
          g.add(fuselage);

          const nose = new THREE.Mesh(geos.nose, accentMat);
          nose.position.z = -(geos.fuselageLen * 0.5 + geos.noseLen * 0.5 - 0.05);
          g.add(nose);

          const pitot = new THREE.Mesh(sharedPitotGeo, hullMat);
          pitot.position.z = nose.position.z - geos.noseLen * 0.5 - 0.45;
          g.add(pitot);

          [-1.02, 1.02].forEach((x) => {
            const intake = new THREE.Mesh(sharedIntakeGeo, hullMat);
            intake.position.set(x, -0.14, -0.5);
            g.add(intake);
          });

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

          if (geos.canardGeo) {
            const canard = new THREE.Mesh(geos.canardGeo, accentMat);
            canard.position.set(0, 0.05, -2.45);
            g.add(canard);
          }

          const wings = new THREE.Mesh(geos.wingGeo, hullMat);
          wings.position.set(0, geos.wingY, 0);
          g.add(wings);

          const aileronL = new THREE.Mesh(geos.aileronGeo, accentMat);
          aileronL.position.set(-geos.aileronX, geos.wingY, geos.aileronZ);
          const aileronR = new THREE.Mesh(geos.aileronGeo, accentMat);
          aileronR.position.set(geos.aileronX, geos.wingY, geos.aileronZ);
          g.add(aileronL, aileronR);

          if (geos.stabGeo) {
            const stab = new THREE.Mesh(geos.stabGeo, hullMat);
            stab.position.set(0, planeKey === 'warthog' ? 0.25 : 0.0, 3.05);
            g.add(stab);
          }

          const finL = new THREE.Mesh(geos.finGeo, accentMat);
          finL.position.set(-geos.finX, geos.finY, geos.finZ);
          finL.rotation.z = geos.finCant;
          const finR = new THREE.Mesh(geos.finGeo, accentMat);
          finR.position.set(geos.finX, geos.finY, geos.finZ);
          finR.rotation.z = -geos.finCant;
          g.add(finL, finR);

          const canopy = new THREE.Mesh(sharedCanopyGeo, isEnemy ? sharedCanopyMats.enemy : sharedCanopyMats.friendly);
          canopy.scale.set(0.78, 0.62, 2.25);
          canopy.position.set(0, 0.62, -1.3);
          g.add(canopy);

          const strobeL = new THREE.Mesh(sharedStrobeGeo, sharedStrobeLMat);
          strobeL.position.set(-geos.tipOffset.x, geos.tipOffset.y, geos.tipOffset.z);
          const strobeR = new THREE.Mesh(sharedStrobeGeo, sharedStrobeRMat);
          strobeR.position.set(geos.tipOffset.x, geos.tipOffset.y, geos.tipOffset.z);
          g.add(strobeL, strobeR);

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

          const vaporCone = new THREE.Mesh(
            sharedVaporGeo,
            new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
          );
          vaporCone.position.z = 0.6;
          g.add(vaporCone);

          g.userData = { hullMat, accentMat, wings, burnL, burnR, aileronL, aileronR, vaporCone, strobeL, strobeR, tipOffset: geos.tipOffset };
          return g;
        }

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

        function buildAerialMine() {
          const g = new THREE.Group();
          g.add(new THREE.Mesh(mineBodyGeo, mineMat));
          const dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
          dirs.forEach(([x,y,z]) => {
            const sp = new THREE.Mesh(mineSpikeGeo, mineMat);
            sp.position.set(x * 4.8, y * 4.8, z * 4.8);
            sp.lookAt(x * 12, y * 12, z * 12);
            sp.rotateX(Math.PI / 2);
            g.add(sp);
          });
          const lamp = new THREE.Mesh(sharedSphereGeo, mineLightMat);
          lamp.scale.setScalar(1.3);
          lamp.position.y = 4.6;
          g.add(lamp);
          return g;
        }

        // 3D Flight-Path Horizon Chevron
        const flightChevron = new THREE.Group();
        const chevMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.8, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
        const chevLeft = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.42, 0.42), chevMat);
        chevLeft.position.set(-2.0, -0.65, 0); chevLeft.rotation.z = -0.35;
        const chevRight = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.42, 0.42), chevMat);
        chevRight.position.set(2.0, -0.65, 0); chevRight.rotation.z = 0.35;
        flightChevron.add(chevLeft, chevRight);
        scene.add(flightChevron);

        // Orbiting Menu Showcase Formation (visible right behind the title screen!)
        const menuFormation = [];
        [
          { isEnemy: false, isAlly: true,  plane: 'felon',     radius: 56, height: 58, phase: 0.0, dir: 1 },
          { isEnemy: false, isAlly: true,  plane: 'tomcat',    radius: 68, height: 64, phase: 1.9, dir: 1 },
          { isEnemy: true,  isAlly: false, plane: 'blackbird', radius: 62, height: 54, phase: 3.7, dir: -1 },
          { isEnemy: true,  isAlly: false, plane: 'warthog',   radius: 74, height: 60, phase: 5.2, dir: -1 }
        ].forEach((cfg) => {
          const m = buildFighterJet(cfg.isEnemy, cfg.isAlly, cfg.plane);
          scene.add(m);
          menuFormation.push({ ...cfg, mesh: m });
        });

        let player = buildFighterJet(false, false, currentPlaneKey);
        player.position.set(0, 48, 0);
        scene.add(player);

        // Holographic Ghost Replay Jet
        const ghostJet = new THREE.Mesh(
          new THREE.ConeGeometry(1.8, 7.5, 6).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.42 })
        );
        ghostJet.visible = false;
        scene.add(ghostJet);

        function rebuildPlayerJet(planeKey) {
          currentPlaneKey = planeKey;
          const prevPos = player.position.clone();
          const prevRot = player.rotation.clone();
          disposeDynamicObject(player);
          player = buildFighterJet(false, false, currentPlaneKey);
          player.position.copy(prevPos);
          player.rotation.copy(prevRot);
          player.visible = (cameraMode !== 2 || gameState === STATE.MENU);
          scene.add(player);
          const s = AIRCRAFT[currentPlaneKey];
          document.getElementById('plane-stats-bar').innerHTML =
            `<span>SPD <b class="text-sky-300">${s.speed}</b></span>` +
            `<span>AGI <b class="text-emerald-300">${s.turn.toFixed(2)}</b></span>` +
            `<span>HULL <b class="text-amber-300">${s.hull}</b></span>` +
            `<span>MSL <b class="text-orange-300">+${s.missileBonus}</b></span>`;
        }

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
          riverUniforms.uFogColor.value.setHex(w.fog);
          riverUniforms.uFogDensity.value = w.fogDensity;
          riverUniforms.uSunColor.value.setHex(w.sun);
          riverUniforms.uSunDir.value.copy(w.sunDir);
          rainPoints.visible = (key === 'storm');
        }

        function syncEnvironmentVisibility() {
          const isArena = currentMode === '5v5';
          canyonGroup.visible = !isArena;
          river.visible = !isArena;
          arenaGroup.visible = isArena;
          arenaWater.visible = isArena;
          riverUniforms.uIsArena.value = isArena ? 1.0 : 0.0;
          finishArch.visible = (currentMode === 'finish');
          rearWall.visible = (currentMode === 'finish');
        }

        // ============================================================
        // 7. MODULAR EXPANSION SYSTEMS (ALL BUGS FIXED)
        // ============================================================
        function createUpgrades(api) {
          const T = api.THREE;
          const S = {
            dam: null, generators: [], turrets: [],
            carrier: null, drones: [],
            vents: [], slaloms: [], tanker: null,
            flak: [], pulses: [],
            weatherStage: 0, weatherFrom: null, weatherTo: null, weatherTime: 0,
            gustTimer: 0, gustX: 0, windX: 0,
            tankerNext: 24, tankerShown: false,
            damAwarded: false, carrierAwarded: false,
            mode: 'finish', hud: document.getElementById('canyon-boss-hud')
          };
          const v1 = new T.Vector3();
          const v2 = new T.Vector3();

          function basic(color, extra) { return new T.MeshBasicMaterial(Object.assign({ color }, extra || {})); }
          function standard(color, extra) { return new T.MeshStandardMaterial(Object.assign({ color, metalness: 0.58, roughness: 0.36 }, extra || {})); }
          function mesh(parent, geo, mat, x, y, z) {
            const m = new T.Mesh(geo, mat);
            m.position.set(x || 0, y || 0, z || 0);
            parent.add(m);
            return m;
          }
          // Additive glow halo (replaces expensive dynamic PointLights so mobile FPS stays silky!)
          function addGlow(parent, color, x, y, z, scale) {
            const m = mesh(parent, sharedSphereGeo,
              basic(color, { transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false }),
              x, y, z);
            m.scale.setScalar(scale || 4);
            return m;
          }
          function banner(text, ms) { api.showBanner(api.bonusBanner, text, ms || 1900); }
          function bossHud(title, frac, detail, visible) {
            if (!S.hud) return;
            document.getElementById('canyon-boss-title').textContent = title || '';
            document.getElementById('canyon-boss-health').style.width = Math.max(0, Math.min(100, frac * 100)) + '%';
            document.getElementById('canyon-boss-detail').textContent = detail || '';
            S.hud.classList.toggle('hidden', !visible);
          }

          function buildDam() {
            const root = new T.Group();
            root.position.set(0, 78, FINISH_DAM_Z);

            const concrete = standard(0x7c8a91, { roughness: 0.92, metalness: 0.08 });
            const wallGeo = new T.PlaneGeometry(340, 160, 32, 16);
            const a = wallGeo.attributes.position;
            for (let i = 0; i < a.count; i++) {
              const x = a.getX(i), y = a.getY(i);
              a.setZ(i, 19 * Math.pow(Math.abs(x) / 170, 2) - 2.5 * Math.cos(y / 80 * Math.PI));
            }
            wallGeo.computeVertexNormals();
            const wall = mesh(root, wallGeo, concrete, 0, 0, 0);

            const dark = standard(0x35434b, { roughness: 0.75, metalness: 0.28 });
            const seam = standard(0x26343b, { roughness: 0.76, metalness: 0.35 });
            for (let x = -150; x <= 150; x += 30) mesh(root, new T.BoxGeometry(2.4, 156, 5), dark, x, 0, 8);
            for (let y = -62; y <= 62; y += 31) mesh(root, new T.BoxGeometry(330, 1.8, 4), seam, 0, y, 8);
            mesh(root, new T.BoxGeometry(348, 5.5, 12), dark, 0, 79, 10);
            mesh(root, new T.BoxGeometry(348, 8, 15), dark, 0, -78, 10);

            const gxs = [-96, -32, 32, 96];
            const gys = [-40, 40, -40, 40];
            for (let i = 0; i < 4; i++) {
              const g = new T.Group();
              mesh(g, new T.CylinderGeometry(10, 12, 11, 16).rotateX(Math.PI / 2), standard(0x23323b), 0, 0, 0);
              mesh(g, new T.TorusGeometry(9.6, 1.1, 10, 28), basic(0x22d3ee, { transparent: true, opacity: 0.95, blending: T.AdditiveBlending }), 0, 0, 3.5);
              const coreMat = basic(0x67e8f9, { transparent: true, opacity: 0.92, blending: T.AdditiveBlending });
              const core = mesh(g, new T.SphereGeometry(4.2, 14, 10), coreMat, 0, 0, 4.4);
              addGlow(g, 0x22d3ee, 0, 0, 5.2, 14);
              const blades = new T.Group();
              for (let k = 0; k < 4; k++) {
                const blade = mesh(blades, new T.BoxGeometry(1.5, 7.7, 0.7), standard(0xcbd5e1, { metalness: 0.86, roughness: 0.2 }), 0, 5.1, 0);
                blade.rotation.z = k * Math.PI / 2;
              }
              g.add(blades);
              g.position.set(gxs[i], gys[i], 13);
              root.add(g);
              S.generators.push({ mesh: g, core, coreMat, blades, hp: 170, maxHp: 170, alive: true });
            }

            const railMat = standard(0x1f2937, { metalness: 0.82, roughness: 0.28 });
            const barrelMat = standard(0x64748b, { metalness: 0.9, roughness: 0.22 });
            for (let i = 0; i < 2; i++) {
              const y = i === 0 ? -61 : 61;
              mesh(root, new T.BoxGeometry(300, 2.4, 4), railMat, 0, y, 22);
              const turret = new T.Group();
              mesh(turret, new T.BoxGeometry(12, 6.5, 10), standard(0x26343c, { metalness: 0.82 }), 0, 0, 0);
              mesh(turret, new T.CylinderGeometry(1.0, 1.1, 14, 10).rotateX(Math.PI / 2), barrelMat, 0, 0, -9);
              mesh(turret, new T.SphereGeometry(2.2, 10, 8), basic(0xff4d6d), 0, 3.4, -3);
              addGlow(turret, 0xff334f, 0, 3.4, -3, 5.2);
              turret.position.set(i === 0 ? -95 : 95, y, 23);
              root.add(turret);
              S.turrets.push({ mesh: turret, phase: i * Math.PI, fire: 1.4 + i * 0.7 });
            }

            api.scene.add(root);
            S.dam = { mesh: root, wall, z: root.position.z, complete: false };
          }

          function buildCarrier() {
            const root = new T.Group();
            const hullMat = standard(0x53616d, { metalness: 0.82, roughness: 0.28 });
            const hullBody = mesh(root, new T.SphereGeometry(1, 24, 16), hullMat, 0, 0, 0);
            hullBody.scale.set(18, 8.5, 39);
            mesh(root, new T.BoxGeometry(14, 4, 47), standard(0x1e293b, { metalness: 0.92 }), 0, -7, 2);
            // Single clean wide wing deck (fixed duplicate overlapping wing box)
            mesh(root, new T.BoxGeometry(64, 2.0, 12.5), standard(0x364754, { metalness: 0.75 }), 0, -2.1, 7.5);
            mesh(root, new T.BoxGeometry(13, 6.5, 13), standard(0x9ca3af, { metalness: 0.76 }), 0, 9, -9);
            // Fixed shadowed global `window` variable -> `bridgeWin`
            for (let i = -2; i <= 2; i++) {
              mesh(root, new T.BoxGeometry(2.4, 1.2, 0.65), basic(0x7dd3fc), i * 2.5, 9, -15.7);
              addGlow(root, 0x38bdf8, i * 2.5, 9, -16, 1.8);
            }
            mesh(root, new T.BoxGeometry(28, 1.5, 7), standard(0x344653), 0, 0, 35);

            const engines = [];
            for (let i = 0; i < 2; i++) {
              const eng = new T.Group();
              mesh(eng, new T.CylinderGeometry(3.4, 4.1, 15, 14).rotateX(Math.PI / 2), standard(0x202b34, { metalness: 0.9, roughness: 0.22 }), 0, 0, 0);
              const ring = mesh(eng, new T.TorusGeometry(3.6, 0.6, 8, 22), basic(0x38bdf8, { transparent: true, opacity: 0.95, blending: T.AdditiveBlending }), 0, 0, 7);
              const plume = mesh(eng, new T.ConeGeometry(3.2, 11, 12, 1, true).rotateX(Math.PI / 2), basic(0x38bdf8, { transparent: true, opacity: 0.34, blending: T.AdditiveBlending, depthWrite: false }), 0, 0, 13);
              addGlow(eng, 0x38bdf8, 0, 0, 7.5, 9.5);
              eng.position.set(i === 0 ? -20 : 20, -1.6, 9);
              root.add(eng);
              engines.push({ mesh: eng, ring, plume, hp: 240, maxHp: 240, alive: true });
            }
            for (let i = -1; i <= 1; i += 2) {
              const gun = new T.Group();
              mesh(gun, new T.SphereGeometry(2.5, 10, 8), standard(0x17212b, { metalness: 0.9 }), 0, 0, 0);
              mesh(gun, new T.CylinderGeometry(0.65, 0.75, 8, 8).rotateX(Math.PI / 2), standard(0xf59e0b), 0, 0, -4.5);
              gun.position.set(i * 7, -8, -7);
              root.add(gun);
            }
            root.visible = false;
            api.scene.add(root);
            S.carrier = { mesh: root, hull: 720, maxHull: 720, engines, fire: 2.0, spawned: false };

            for (let i = 0; i < 4; i++) {
              const drone = new T.Group();
              mesh(drone, new T.DodecahedronGeometry(2.8, 1), standard(0x263544, { metalness: 0.72, roughness: 0.3 }), 0, 0, 0);
              mesh(drone, new T.BoxGeometry(10, 0.7, 2.5), standard(0x53616d), 0, 0, 0);
              mesh(drone, new T.SphereGeometry(1.1, 10, 8), basic(0xfb7185), 0, 0.1, -2.2);
              addGlow(drone, 0xfb7185, 0, 0.1, -2.2, 3.6);
              drone.visible = false;
              api.scene.add(drone);
              S.drones.push({ mesh: drone, hp: 110, maxHp: 110, phase: i * Math.PI / 2, fireTimer: 2.2 + i * 0.9, alive: true });
            }
          }

          function buildFlak(origin, target, spd, color) {
            const root = new T.Group();
            mesh(root, new T.SphereGeometry(1.3, 10, 8), basic(color || 0xff9f43), 0, 0, 0);
            mesh(root, new T.SphereGeometry(3.0, 8, 6), basic(color || 0xff9f43, { transparent: true, opacity: 0.25, blending: T.AdditiveBlending, depthWrite: false }), 0, 0, 0);
            root.position.copy(origin);
            api.scene.add(root);
            const dir = target.clone().sub(origin).normalize();
            S.flak.push({ mesh: root, vel: dir.multiplyScalar(spd || 122), life: 4.5, phase: 0 });
          }

          function buildVent(x, z) {
            const root = new T.Group();
            const rim = mesh(root, new T.TorusGeometry(7, 1.1, 10, 22), standard(0x64748b, { metalness: 0.68 }), 0, 1.1, 0);
            rim.rotation.x = Math.PI / 2;
            const plumeMat = basic(0xe0f2fe, { transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false });
            const plume = mesh(root, new T.ConeGeometry(10, 62, 14, 1, true), plumeMat, 0, 31, 0);
            const innerMat = basic(0x7dd3fc, { transparent: true, opacity: 0.26, blending: T.AdditiveBlending, depthWrite: false });
            mesh(root, new T.CylinderGeometry(2.5, 5, 48, 12, 1, true), innerMat, 0, 24, 0);
            root.position.set(x, 0, z);
            api.scene.add(root);
            S.vents.push({ mesh: root, plume, plumeMat, innerMat, phase: Math.random() * 7, cooldown: 0 });
          }

          function buildSlalom(z, idx) {
            const root = new T.Group();
            root.position.z = z;
            const island = mesh(root, new T.DodecahedronGeometry(1, 2), standard(0x59636a, { roughness: 0.94, metalness: 0.12 }), 0, 54, -58);
            island.scale.set(28, 62, 35);
            const crown = mesh(root, new T.DodecahedronGeometry(1, 1), standard(0x24563c, { roughness: 0.98 }), 2, 104, -58);
            crown.scale.set(23, 8, 24);
            const rings = [];
            const ringMatLeft = basic(0x2dd4bf, { transparent: true, opacity: 0.95, blending: T.AdditiveBlending });
            for (let i = 0; i < 2; i++) {
              const r = mesh(root, new T.TorusGeometry(9.0, 1.0, 10, 28), ringMatLeft, -62, 50, -24 - i * 65);
              rings.push({ mesh: r, route: 'left', passed: false });
              addGlow(root, 0x2dd4bf, -62, 50, -24 - i * 65, 5.5);
            }
            const safeRing = mesh(root, new T.TorusGeometry(11.0, 0.95, 10, 28), basic(0xfacc15, { transparent: true, opacity: 0.85, blending: T.AdditiveBlending }), 68, 52, -66);
            rings.push({ mesh: safeRing, route: 'right', passed: false });

            // Pulsing lasers (clearly visible timing window instead of always blocking ring height!)
            const laserMat = basic(0xfb4567, { transparent: true, opacity: 0.88, blending: T.AdditiveBlending });
            const lasers = [];
            for (let i = 0; i < 2; i++) {
              const lx = i === 0 ? -90 : -34;
              const l = mesh(root, new T.BoxGeometry(2.4, 56, 2.4), laserMat, lx, 50, -88);
              addGlow(root, 0xfb4567, lx, 50, -88, 4.0);
              lasers.push({ mesh: l, cooldown: 0, beam: false });
            }
            const crossBeam = mesh(root, new T.BoxGeometry(58, 2.4, 2.4), laserMat, -62, 66, -118); // Raised slightly above center + pulses!
            addGlow(root, 0xfb4567, -62, 66, -118, 4.0);
            lasers.push({ mesh: crossBeam, cooldown: 0, beam: true });

            for (const bx of [-102, -22, 42, 92]) {
              mesh(root, new T.CylinderGeometry(0.55, 0.55, 5, 6), basic(0xfde68a), bx, 4, -72);
              addGlow(root, 0xfbbf24, bx, 7, -72, 2.8);
            }
            api.scene.add(root);
            S.slaloms.push({ mesh: root, rings, lasers, laserMat, flakTimer: 1.5 + idx, idx, announced: false });
          }

          function buildTanker() {
            const root = new T.Group();
            mesh(root, new T.CylinderGeometry(3.0, 3.4, 31, 16).rotateX(Math.PI / 2), standard(0x527d60, { metalness: 0.62, roughness: 0.36 }), 0, 0, 0);
            mesh(root, new T.ConeGeometry(3.1, 9, 14).rotateX(-Math.PI / 2), standard(0x94a3b8, { metalness: 0.72 }), 0, 0, -19);
            mesh(root, new T.BoxGeometry(48, 1.3, 8), standard(0x68836e), 0, -0.5, 2);
            mesh(root, new T.BoxGeometry(14, 1, 7), standard(0x68836e), 0, 2.7, 11);
            mesh(root, new T.BoxGeometry(2, 8, 4), standard(0x68836e), 0, 3.4, 11);
            for (const sx of [-1, 1]) {
              mesh(root, new T.CylinderGeometry(1.8, 1.8, 8, 12).rotateX(Math.PI / 2), standard(0x1f2937, { metalness: 0.85 }), sx * 10, -1, 7);
              mesh(root, new T.SphereGeometry(1.4, 10, 8), basic(0x4ade80), sx * 21, 0, 1);
              addGlow(root, 0x4ade80, sx * 21, 0, 1, 5.5);
            }
            addGlow(root, 0x4ade80, 0, 1, -21, 5.8);
            root.visible = false;
            api.scene.add(root);
            S.tanker = { mesh: root, active: false, life: 20, progress: 0, phase: 0, angle: 0 };
          }

          function clear() {
            const roots = [];
            if (S.dam) roots.push(S.dam.mesh);
            if (S.carrier) roots.push(S.carrier.mesh);
            if (S.tanker) roots.push(S.tanker.mesh);
            for (const d of S.drones) roots.push(d.mesh);
            for (const v of S.vents) roots.push(v.mesh);
            for (const q of S.slaloms) roots.push(q.mesh);
            for (const f of S.flak) roots.push(f.mesh);
            for (const p of S.pulses) roots.push(p.mesh);
            for (const r of roots) api.disposeDynamicObject(r);
            S.dam = null; S.generators = []; S.turrets = [];
            S.carrier = null; S.drones = []; S.vents = []; S.slaloms = [];
            S.tanker = null; S.flak = []; S.pulses = [];
            bossHud('', 0, '', false);
          }

          function reset() {
            clear();
            S.mode = api.getMode();
            S.weatherStage = api.getWeatherKey() === 'mist' ? 0 : 3;
            S.weatherFrom = null; S.weatherTo = null; S.weatherTime = 0;
            S.gustTimer = 0; S.gustX = 0; S.windX = 0;
            S.tankerNext = 24; S.tankerShown = false;
            S.damAwarded = false; S.carrierAwarded = false;

            if (S.mode === 'finish') {
              buildDam();
              buildSlalom(-520, 0);
              buildSlalom(-1420, 1);
            } else if (S.mode === 'endless') {
              buildCarrier();
              buildSlalom(-480, 0);
              buildSlalom(-1380, 1);
            } else if (S.mode === '5v5') {
              buildCarrier();
            }

            if (S.mode !== '5v5') {
              for (let i = 0; i < 6; i++) {
                const side = i % 2 === 0 ? -1 : 1;
                buildVent(side * (46 + (i % 3) * 14), -240 - i * 320);
              }
            }
            buildTanker();
            bossHud('', 0, '', false);
          }

          function transitionWeather(key) {
            const target = api.WEATHER[key];
            if (!target) return;
            S.weatherFrom = {
              skyTop: api.skyUniforms.uTopColor.value.clone(),
              skyMid: api.skyUniforms.uMidColor.value.clone(),
              horizon: api.skyUniforms.uHorizonColor.value.clone(),
              fog: api.scene.fog.color.clone(),
              sun: api.sunLight.color.clone(),
              ambient: api.hemiLight.color.clone(),
              deep: api.riverUniforms.uDeepColor.value.clone(),
              shallow: api.riverUniforms.uShallowColor.value.clone(),
              riverSky: api.riverUniforms.uSkyColor.value.clone(),
              density: api.scene.fog.density,
              sunDir: api.skyUniforms.uSunDir.value.clone()
            };
            S.weatherTo = target;
            S.weatherTime = 0;
            api.setWeatherKey(key);
            if (key === 'storm') api.rainPoints.visible = true;
            banner(key === 'dusk' ? 'ATMOSPHERIC FRONT • DUSK' : 'THUNDERHEAD ARRIVING • CROSSWINDS', 2500);
          }

          function updateWeather(dt, elapsed) {
            if (S.weatherStage === 0 && elapsed >= 18) {
              S.weatherStage = 1;
              transitionWeather('dusk');
            } else if (S.weatherStage === 1 && elapsed >= 38) {
              S.weatherStage = 2;
              transitionWeather('storm');
            }
            if (!S.weatherFrom || !S.weatherTo) return;
            S.weatherTime += dt;
            const t = T.MathUtils.smoothstep(S.weatherTime / 8.5, 0, 1);
            const a = S.weatherFrom, b = S.weatherTo;
            api.skyUniforms.uTopColor.value.copy(a.skyTop).lerp(new T.Color(b.skyTop), t);
            api.skyUniforms.uMidColor.value.copy(a.skyMid).lerp(new T.Color(b.skyMid), t);
            api.skyUniforms.uHorizonColor.value.copy(a.horizon).lerp(new T.Color(b.horizon), t);
            api.scene.background.copy(a.skyMid).lerp(new T.Color(b.skyMid), t);
            api.scene.fog.color.copy(a.fog).lerp(new T.Color(b.fog), t);
            const dens = T.MathUtils.lerp(a.density, b.fogDensity, t);
            api.scene.fog.density = dens;
            // Sync river shader fog to match sky/scene fog smoothly!
            api.riverUniforms.uFogColor.value.copy(api.scene.fog.color);
            api.riverUniforms.uFogDensity.value = dens;
            api.sunLight.color.copy(a.sun).lerp(new T.Color(b.sun), t);
            api.hemiLight.color.copy(a.ambient).lerp(new T.Color(b.amb), t);
            api.riverUniforms.uDeepColor.value.copy(a.deep).lerp(new T.Color(b.riverDeep), t);
            api.riverUniforms.uShallowColor.value.copy(a.shallow).lerp(new T.Color(b.riverShallow), t);
            api.riverUniforms.uSkyColor.value.copy(a.riverSky).lerp(new T.Color(b.horizon), t);
            api.skyUniforms.uSunColor.value.copy(a.sun).lerp(new T.Color(b.sun), t);
            api.skyUniforms.uSunDir.value.copy(a.sunDir).lerp(b.sunDir, t).normalize();
            api.skyUniforms.uStars.value = T.MathUtils.lerp(api.skyUniforms.uStars.value, b.stars, t);
            if (t >= 1) {
              S.weatherFrom = null; S.weatherTo = null;
              if (api.getWeatherKey() !== 'storm') api.rainPoints.visible = false;
            }
          }

          function pulseEMP(reason) {
            if (!api.isPlaying()) return;
            const p = api.getPlayer();
            const ring = new T.Mesh(new T.TorusGeometry(1, 0.14, 10, 48),
              basic(0x67e8f9, { transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false }));
            ring.position.copy(p.position);
            ring.quaternion.copy(p.quaternion);
            api.scene.add(ring);
            S.pulses.push({ mesh: ring, life: 1.0, maxLife: 1.0 });
            let cleared = 0;
            for (let i = S.flak.length - 1; i >= 0; i--) {
              if (S.flak[i].mesh.position.distanceTo(p.position) < 155) {
                api.disposeDynamicObject(S.flak[i].mesh);
                S.flak.splice(i, 1);
                cleared++;
              }
            }
            for (const m of api.getEnemyProjectiles()) {
              if (m.shooterIsAlly || m.spoofed) continue;
              if (m.mesh.position.distanceTo(p.position) < 155) {
                m.spoofed = true;
                m.vel.multiplyScalar(0.12);
                m.life = Math.min(m.life, 1.0);
                cleared++;
              }
            }
            banner('EMP SHOCKWAVE • ' + (cleared ? cleared + ' THREATS DISRUPTED' : reason === 'gate' ? 'GATE PULSE RELEASED' : 'SEEKERS STALLED'), 1900);
          }

          function hitGenerator(g, dmg) {
            if (!g.alive) return;
            g.hp -= dmg;
            if (g.hp <= 0) {
              g.hp = 0; g.alive = false; g.mesh.visible = false;
              api.spawnExplosion(g.mesh.getWorldPosition(v1).clone(), true);
              api.bumpCombo(1050);
              banner('TURBINE DISABLED • ' + S.generators.filter(x => !x.alive).length + '/4');
            }
          }
          function hitCarrierEngine(e, dmg) {
            if (!e.alive) return;
            e.hp -= dmg;
            if (e.hp <= 0) {
              e.hp = 0; e.alive = false; e.mesh.visible = false;
              api.spawnExplosion(e.mesh.getWorldPosition(v1).clone(), true);
              api.bumpCombo(800);
              banner('CARRIER ENGINE DESTROYED');
            }
          }

          function processPlayerWeapons() {
            if (S.dam && !S.dam.complete) {
              const bullets = api.getPlayerBullets();
              for (let i = bullets.length - 1; i >= 0; i--) {
                const b = bullets[i];
                let hit = false;
                for (const g of S.generators) {
                  if (g.alive && b.mesh.position.distanceTo(g.mesh.getWorldPosition(v1)) < 14) {
                    hitGenerator(g, 38); api.flashHitMarker(); hit = true; break;
                  }
                }
                if (hit) { api.disposeDynamicObject(b.mesh); bullets.splice(i, 1); }
              }
              const missiles = api.getPlayerMissiles();
              for (let i = missiles.length - 1; i >= 0; i--) {
                const m = missiles[i];
                let hit = false;
                for (const g of S.generators) {
                  if (g.alive && m.mesh.position.distanceTo(g.mesh.getWorldPosition(v1)) < 16) {
                    hitGenerator(g, 110); api.flashHitMarker(); hit = true; break;
                  }
                }
                if (hit) { api.disposeDynamicObject(m.mesh); missiles.splice(i, 1); }
              }
              if (S.generators.every(g => !g.alive)) {
                S.dam.complete = true;
                S.dam.wall.visible = false;
                S.dam.mesh.children.forEach(c => { c.visible = false; });
                S.damAwarded = true;
                api.bumpCombo(5000);
                banner('HYDRO-DAM BREACHED • FLY THROUGH GREEN ARCH!', 3600);
              }
            }

            if (!S.carrier || S.carrierAwarded || !S.carrier.spawned) return;
            const bullets = api.getPlayerBullets();
            for (let i = bullets.length - 1; i >= 0; i--) {
              const b = bullets[i];
              let hit = false;
              for (const e of S.carrier.engines) {
                if (e.alive && b.mesh.position.distanceTo(e.mesh.getWorldPosition(v1)) < 12) {
                  hitCarrierEngine(e, 38); api.flashHitMarker(); hit = true; break;
                }
              }
              if (!hit && b.mesh.position.distanceTo(S.carrier.mesh.position) < 22) {
                S.carrier.hull -= 34; api.flashHitMarker(); hit = true;
              }
              for (const d of S.drones) {
                if (!hit && d.alive && b.mesh.position.distanceTo(d.mesh.position) < 7.5) {
                  d.hp -= 40; api.flashHitMarker(); hit = true;
                  if (d.hp <= 0) {
                    d.alive = false; d.mesh.visible = false;
                    api.spawnExplosion(d.mesh.position.clone(), false);
                    api.bumpCombo(500);
                    banner('ESCORT DRONE DESTROYED');
                  }
                }
              }
              if (hit) { api.disposeDynamicObject(b.mesh); bullets.splice(i, 1); }
            }
            const missiles = api.getPlayerMissiles();
            for (let i = missiles.length - 1; i >= 0; i--) {
              const m = missiles[i];
              let hit = false;
              for (const e of S.carrier.engines) {
                if (e.alive && m.mesh.position.distanceTo(e.mesh.getWorldPosition(v1)) < 15) {
                  hitCarrierEngine(e, 125); api.flashHitMarker(); hit = true; break;
                }
              }
              if (!hit && m.mesh.position.distanceTo(S.carrier.mesh.position) < 26) {
                S.carrier.hull -= 135; api.flashHitMarker(); hit = true;
              }
              for (const d of S.drones) {
                if (!hit && d.alive && m.mesh.position.distanceTo(d.mesh.position) < 9.5) {
                  d.hp -= 120; api.flashHitMarker(); hit = true;
                  if (d.hp <= 0) {
                    d.alive = false; d.mesh.visible = false;
                    api.spawnExplosion(d.mesh.position.clone(), false);
                    api.bumpCombo(500);
                  }
                }
              }
              if (hit) { api.disposeDynamicObject(m.mesh); missiles.splice(i, 1); }
            }
            if (S.carrier.hull <= 0 && !S.carrierAwarded) {
              S.carrierAwarded = true;
              S.carrier.mesh.visible = false;
              S.drones.forEach(d => { d.mesh.visible = false; d.alive = false; });
              api.spawnExplosion(S.carrier.mesh.position.clone(), true);
              api.bumpCombo(6500);
              banner('ARMORED CARRIER DESTROYED • SKY CLEAR', 3200);
            }
          }

          function update(dt) {
            const p = api.getPlayer();
            if (!p || !api.isPlaying()) return;
            const elapsed = api.getElapsed();

            updateWeather(dt, elapsed);

            // Crosswinds only gently nudge inside the center channel so wind never pushes you into mountain walls!
            const wKey = api.getWeatherKey();
            const storm = wKey === 'storm';
            const windStrength = storm ? 14 : wKey === 'dusk' ? 6 : 2;
            S.gustTimer -= dt;
            if (S.gustTimer <= 0) {
              S.gustTimer = storm ? 2.0 + Math.random() * 2.0 : 4 + Math.random() * 3;
              S.gustX = (Math.random() - 0.5) * (storm ? 24 : 10);
            }
            const windTarget = Math.sin(elapsed * (storm ? 1.4 : 0.55)) * windStrength + S.gustX;
            S.windX = T.MathUtils.lerp(S.windX, windTarget, Math.min(1, dt * 1.8));
            if (S.mode !== '5v5') {
              const wallDistL = Math.abs(p.position.x - getCanyonWallInnerX(-1, p.position.z));
              const wallDistR = Math.abs(getCanyonWallInnerX(1, p.position.z) - p.position.x);
              if (wallDistL > 26 && wallDistR > 26) {
                p.position.x += S.windX * dt;
              }
            }

            // Dam update
            if (S.dam && !S.dam.complete) {
              if (p.position.z < S.dam.z + 72) {
                p.position.z = S.dam.z + 72;
                banner('DESTROY ALL 4 TURBINES TO BREACH DAM!', 1200);
              }
              for (let i = 0; i < S.generators.length; i++) {
                const g = S.generators[i];
                if (!g.alive) continue;
                const pulse = 0.84 + Math.sin(elapsed * 5.2 + i * 1.7) * 0.16;
                g.core.scale.setScalar(pulse);
                g.coreMat.opacity = 0.72 + pulse * 0.25;
                g.blades.rotation.z += dt * (i % 2 ? -1.8 : 1.8);
              }
              for (const t of S.turrets) {
                t.mesh.position.x = Math.sin(elapsed * 0.9 + t.phase) * 115;
                t.mesh.lookAt(p.position);
                t.fire -= dt;
                if (t.fire <= 0 && Math.abs(p.position.z - S.dam.z) < 580) {
                  t.fire = 1.5 + Math.random() * 0.8;
                  const orig = t.mesh.getWorldPosition(v1).clone();
                  orig.z -= 8;
                  buildFlak(orig, p.position.clone(), 130, 0xff667f);
                }
              }
            }

            // Carrier update (orbits high over circular arena in 5v5, tracks ahead in Endless)
            if (S.carrier && !S.carrierAwarded && elapsed >= 12) {
              const c = S.carrier;
              if (!c.spawned) {
                c.spawned = true;
                banner('AWACS: ARMORED CARRIER INBOUND • DESTROY THE ENGINES', 3000);
                S.drones.forEach(d => { if (d.alive) d.mesh.visible = true; });
              }
              c.mesh.visible = true;
              if (S.mode === '5v5') {
                const ca = elapsed * 0.16;
                c.mesh.position.set(Math.cos(ca) * 165, 146 + Math.sin(elapsed * 0.65) * 6, Math.sin(ca) * 165);
                c.mesh.rotation.set(0, -ca, 0.06);
              } else {
                c.mesh.position.set(
                  THREE.MathUtils.clamp(p.position.x * 0.4 + Math.sin(elapsed * 0.25) * 35, -75, 75),
                  138 + Math.sin(elapsed * 0.67) * 6,
                  p.position.z - 275
                );
                c.mesh.rotation.set(Math.sin(elapsed * 0.3) * 0.025, Math.sin(elapsed * 0.17) * 0.1, Math.sin(elapsed * 0.22) * 0.04);
              }
              c.mesh.updateMatrixWorld(true);
              c.fire -= dt;
              const enginesLeft = c.engines.filter(e => e.alive).length;
              if (c.fire <= 0 && enginesLeft > 0 && c.mesh.position.distanceTo(p.position) < 620) {
                c.fire = enginesLeft === 1 ? 3.8 : 2.5;
                const from = c.mesh.position.clone().add(new T.Vector3(0, -9, -4));
                for (let i = -1; i <= 1; i++) {
                  buildFlak(from.clone().add(new T.Vector3(i * 6, 0, 0)), p.position.clone().add(new T.Vector3(i * 18, (Math.random() - 0.5) * 14, 0)), 108, 0xffb15a);
                }
              }
              for (const e of c.engines) {
                if (e.alive) {
                  e.plume.scale.setScalar(0.85 + Math.sin(elapsed * 11) * 0.12);
                  e.ring.rotation.z += dt * 1.7;
                }
              }
              for (const d of S.drones) {
                if (!d.alive) continue;
                d.phase += dt * 0.95;
                d.mesh.position.set(
                  c.mesh.position.x + Math.cos(d.phase) * 50,
                  c.mesh.position.y + Math.sin(d.phase * 1.35) * 12,
                  c.mesh.position.z + Math.sin(d.phase) * 54
                );
                d.mesh.rotation.y = -d.phase;
                d.fireTimer -= dt;
                // Fixed: escort drones actively shoot back!
                if (d.fireTimer <= 0 && d.mesh.position.distanceTo(p.position) < 380) {
                  d.fireTimer = 3.2 + Math.random() * 1.8;
                  buildFlak(d.mesh.position.clone(), p.position.clone(), 120, 0xfb7185);
                }
              }
            }

            // Thermal Steam Geysers (screen-wide mist blur works in 3rd-person AND cockpit!)
            for (const v of S.vents) {
              v.phase += dt * 2.8;
              v.plume.scale.set(0.92 + Math.sin(v.phase) * 0.08, 0.85 + Math.sin(v.phase * 0.7) * 0.2, 0.92 + Math.sin(v.phase) * 0.08);
              v.plumeMat.opacity = 0.16 + (Math.sin(v.phase) + 1) * 0.06;
              v.innerMat.opacity = 0.16 + (Math.sin(v.phase * 1.4) + 1) * 0.06;
              v.cooldown = Math.max(0, v.cooldown - dt);
              if (Math.abs(p.position.x - v.mesh.position.x) < 17 &&
                  Math.abs(p.position.z - v.mesh.position.z) < 17 &&
                  p.position.y < 145 && v.cooldown <= 0) {
                p.position.y = Math.min(168, p.position.y + 22);
                v.cooldown = 6;
                api.triggerSteamBlur(0.85);
                banner('THERMAL UPDRAFT • ALTITUDE +22M');
                for (let i = 0; i < 8; i++) {
                  api.spawnParticle(p.position.clone().add(new T.Vector3((Math.random() - 0.5) * 12, Math.random() * 8, (Math.random() - 0.5) * 12)), 0xe0f2fe, 1.3, 0.65);
                }
              }
              if (S.mode === 'endless' && v.mesh.position.z > p.position.z + 140) {
                v.mesh.position.z = p.position.z - 1600 - Math.random() * 400;
                v.mesh.position.x = (Math.random() < 0.5 ? -1 : 1) * (44 + Math.random() * 28);
                v.cooldown = 0;
              }
            }

            // Slalom Split Monoliths (disabled wrap in FINISH so they never overlap Hydro-Dam!)
            for (const q of S.slaloms) {
              if (S.mode === 'endless' && q.mesh.position.z > p.position.z + 180) {
                q.mesh.position.z = p.position.z - 1650;
                q.rings.forEach(r => { r.passed = false; });
                q.lasers.forEach(l => { l.cooldown = 0; });
                q.flakTimer = 1.4;
                q.announced = false;
              }
              // Pulsing laser window (3s cycle: 1.9s on, 1.1s safe off)
              const laserOn = (elapsed % 3.0) < 1.9;
              q.laserMat.opacity = laserOn ? 0.88 : 0.14;
              const approach = p.position.z - q.mesh.position.z;
              if (!q.announced && approach < 360 && approach > 0) {
                q.announced = true;
                banner('SLALOM AHEAD • LEFT: DOUBLE NITRO / RIGHT: WIDE AA', 2600);
              }
              const islandWorld = q.mesh.localToWorld(v1.set(0, 54, -58));
              if (Math.abs(p.position.z - islandWorld.z) < 25 &&
                  Math.abs(p.position.x - islandWorld.x) < 28 && p.position.y < 118) {
                api.damageAndCheck(18, 'MONOLITH COLLISION');
                p.position.x += p.position.x < 0 ? -24 : 24;
                banner('MONOLITH STRIKE!');
              }
              for (const r of q.rings) {
                if (r.passed) continue;
                const rp = r.mesh.getWorldPosition(v2);
                if (p.position.distanceTo(rp) < 13.5) {
                  r.passed = true;
                  api.setNitro(Math.min(100, api.getNitro() + (r.route === 'left' ? 30 : 15)));
                  api.setDoubleSpeedTimer(Math.max(api.getDoubleSpeedTimer(), r.route === 'left' ? 4.4 : 2.2));
                  api.bumpCombo(r.route === 'left' ? 750 : 350);
                  api.sfx.playBonus();
                  banner(r.route === 'left' ? 'HIGH-RISK SLALOM • DOUBLE NITRO' : 'SAFE ROUTE • SPEED BOOST');
                }
              }
              if (laserOn) {
                for (const l of q.lasers) {
                  l.cooldown = Math.max(0, l.cooldown - dt);
                  const lp = l.mesh.getWorldPosition(v2);
                  const laneW = l.beam ? 30 : 6;
                  const laneH = l.beam ? 5 : 29;
                  if (l.cooldown <= 0 && Math.abs(p.position.z - lp.z) < 8 &&
                      Math.abs(p.position.x - lp.x) < laneW && Math.abs(p.position.y - lp.y) < laneH) {
                    l.cooldown = 1.4;
                    api.damageAndCheck(12, 'SLALOM LASER STRIKE');
                    banner('LASER BARRIER HIT');
                  }
                }
              }
              if (p.position.x > 31 && Math.abs(p.position.z - q.mesh.position.z) < 210) {
                q.flakTimer -= dt;
                if (q.flakTimer <= 0) {
                  q.flakTimer = 2.2 + Math.random() * 1.4;
                  buildFlak(new T.Vector3(92, 75, q.mesh.position.z - 120), p.position.clone(), 102, 0xfbbf24);
                }
              }
            }

            // Mid-Air Rescue Tanker (circles arena in 5v5, runs ahead in Canyon!)
            if (S.tanker) {
              const t = S.tanker;
              if (!t.active && elapsed >= S.tankerNext) {
                t.active = true; t.life = 22; t.progress = 0; t.phase = elapsed * 0.4; t.angle = 0;
                t.mesh.visible = true;
                t.baseX = S.mode === '5v5' ? 0 : THREE.MathUtils.clamp(p.position.x, -50, 50);
                t.baseY = Math.min(130, Math.max(52, p.position.y + 12));
                t.mesh.position.set(t.baseX, t.baseY, S.mode === '5v5' ? -150 : p.position.z - 48);
                S.tankerShown = false;
                banner('RESCUE TANKER INBOUND • FORM UP BEHIND GREEN LIGHTS', 2700);
              }
              if (t.active) {
                t.life -= dt;
                if (S.mode === '5v5') {
                  t.angle += dt * 0.25;
                  t.mesh.position.set(Math.cos(t.angle) * 215, t.baseY, Math.sin(t.angle) * 215);
                  t.mesh.rotation.set(0, -t.angle, 0.08);
                } else {
                  t.mesh.position.z -= api.getSpeed() * dt;
                  t.mesh.position.x = t.baseX + Math.sin(elapsed * 0.6 + t.phase) * 8;
                  t.mesh.position.y = T.MathUtils.clamp(t.baseY + Math.sin(elapsed * 0.9) * 2.0, 26, 150);
                  t.mesh.rotation.set(0, 0, Math.cos(elapsed * 0.6 + t.phase) * 0.035);
                }
                const distToTanker = p.position.distanceTo(t.mesh.position);
                if (distToTanker < 68) {
                  t.progress += dt;
                  if (!S.tankerShown) {
                    S.tankerShown = true;
                    banner('REFUELING... HOLD CLOSE (4s)', 1800);
                  }
                } else {
                  t.progress = Math.max(0, t.progress - dt * 0.6);
                }
                if (t.progress >= 4) {
                  t.active = false; t.mesh.visible = false; S.tankerNext = elapsed + 52;
                  api.setHull(api.getMaxHull());
                  api.setMissiles(api.getMissiles() + 4);
                  api.setFlares(api.getFlares() + 2);
                  api.setNitro(100);
                  api.sfx.playBonus();
                  banner('REFUEL COMPLETE • HULL / MSL / FLARE / NITRO MAX!', 3200);
                } else if (t.life <= 0) {
                  t.active = false; t.mesh.visible = false; S.tankerNext = elapsed + 38;
                  banner('TANKER BREAKING OFF', 2000);
                }
              }
            }

            processPlayerWeapons();

            // Flak shells
            for (let i = S.flak.length - 1; i >= 0; i--) {
              const f = S.flak[i];
              f.life -= dt; f.phase += dt * 11;
              f.mesh.position.addScaledVector(f.vel, dt);
              f.mesh.scale.setScalar(0.9 + Math.sin(f.phase) * 0.14);
              if (f.mesh.position.distanceTo(p.position) < 6.8) {
                api.spawnExplosion(f.mesh.position.clone(), false);
                api.disposeDynamicObject(f.mesh); S.flak.splice(i, 1);
                api.damageAndCheck(api.getDiff().enemyDamage * 0.72, 'ANTI-AIR FLAK');
                banner('ANTI-AIR FLAK IMPACT');
                continue;
              }
              if (f.life <= 0 || f.mesh.position.distanceTo(p.position) > 950) {
                api.disposeDynamicObject(f.mesh); S.flak.splice(i, 1);
              }
            }

            // EMP pulses
            for (let i = S.pulses.length - 1; i >= 0; i--) {
              const pl = S.pulses[i];
              pl.life -= dt;
              const t = 1 - pl.life / pl.maxLife;
              pl.mesh.scale.setScalar(2.5 + t * 130);
              pl.mesh.material.opacity = Math.max(0, 0.92 * (1 - t));
              if (pl.life <= 0) { api.disposeDynamicObject(pl.mesh); S.pulses.splice(i, 1); }
            }

            // Boss HUD
            if (S.dam && !S.dam.complete) {
              const rem = p.position.z - S.dam.z;
              const alive = S.generators.filter(g => g.alive).length;
              bossHud('CANYON HYDRO-DAM', alive / 4, alive + ' / 4 TURBINE GENERATORS ONLINE', rem < 650 && rem > -170);
            } else if (S.carrier && S.carrier.spawned && !S.carrierAwarded) {
              const engines = S.carrier.engines.filter(e => e.alive).length;
              const frac = (S.carrier.hull / S.carrier.maxHull) * 0.68 + (engines / 2) * 0.32;
              bossHud('ARMORED CARRIER', frac, `HULL ${Math.max(0, Math.round(S.carrier.hull))} • ENG ${engines}/2 • DRONES ${S.drones.filter(d => d.alive).length}/4`, true);
            } else {
              bossHud('', 0, '', false);
            }
          }

          function getMissileTarget() {
            const p = api.getPlayer();
            if (S.dam && !S.dam.complete && Math.abs(p.position.z - S.dam.z) < 860) {
              let best = null, bestD = Infinity;
              for (const g of S.generators) {
                if (!g.alive) continue;
                const d = p.position.distanceTo(g.mesh.getWorldPosition(v1));
                if (d < bestD) { bestD = d; best = g; }
              }
              if (best) return best;
            }
            if (S.carrier && S.carrier.spawned && !S.carrierAwarded) {
              for (const e of S.carrier.engines) if (e.alive) return e;
              return S.carrier;
            }
            return null;
          }

          // Fixed: returns exact WORLD coordinates so homing missiles fly straight into boss sub-parts!
          function getTargetWorldPos(target, out) {
            if (!target) return false;
            if (S.generators.includes(target) && target.alive) {
              target.mesh.getWorldPosition(out); return true;
            }
            if (S.carrier && !S.carrierAwarded) {
              if (target === S.carrier) { out.copy(S.carrier.mesh.position); return true; }
              if (S.carrier.engines.includes(target) && target.alive) {
                target.mesh.getWorldPosition(out); return true;
              }
            }
            if (S.drones.includes(target) && target.alive) {
              out.copy(target.mesh.position); return true;
            }
            return false;
          }

          return { reset, update, pulseEMP, stop: () => bossHud('', 0, '', false), getMissileTarget, getTargetWorldPos };
        }

        // ============================================================
        // 8. GAME STATE, ENTITY POOLS & HELPERS
        // ============================================================
        const STATE = { MENU: 'MENU', PLAYING: 'PLAYING', PAUSED: 'PAUSED', GAMEOVER: 'GAMEOVER' };
        let gameState = STATE.MENU;

        const enemies = [];
        const allies = [];
        const playerBullets = [];
        const playerMissiles = [];
        const enemyProjectiles = [];
        const barriers = [];
        const depots = [];
        const aerialMines = [];
        const flares = [];
        const particles = [];
        const shockwaves = [];

        const BOT_CALLSIGNS = ['VIPER-X', 'GHOST-9', 'REAPER', 'SHADOW', 'KESTREL', 'NOMAD'];
        const ENEMY_PLANES = ['felon', 'raptor', 'tomcat'];
        const ALLY_PLANES = ['raptor', 'tomcat', 'warthog'];
        const MAX_PARTICLES = 260;
        let particleCursor = 0;

        for (let i = 0; i < MAX_PARTICLES; i++) {
          const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
          registerSharedMat(mat);
          const mesh = new THREE.Mesh(sharedSphereGeo, mat);
          mesh.visible = false;
          mesh.userData.pooled = true;
          scene.add(mesh);
          particles.push({ mesh, vel: new THREE.Vector3(), life: 0, maxLife: 1, active: false });
        }

        let score = 0, combo = 1, comboTimer = 0;
        let kills = 0, barriersCleared = 0, depotsDestroyed = 0, missilesEvaded = 0;
        let blueKills = 0, redKills = 0, botKillCounts = {};
        let hull = 100, missiles = 6, flareCount = 4, nitro = 40;
        let nitroTimer = 0, doubleSpeedTimer = 0;
        let speed = 122, pitch = 0, yaw = 0, roll = 0, runElapsed = 0;
        let reverseThrust = false, flipAnimTimer = 0, cameraShake = 0, gunCooldown = 0;
        let rwrTimer = 0, lightningTimer = 4, steamBlurTimer = 0;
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
        const steamMist = document.getElementById('steam-mist');
        const cockpitOverlay = document.getElementById('cockpit-overlay');
        const hitMarker = document.getElementById('hit-marker');
        const radarCanvas = document.getElementById('radar-canvas');
        const radarCtx = radarCanvas.getContext('2d');
        const telemetryCanvas = document.getElementById('telemetry-canvas');
        const telemetryCtx = telemetryCanvas.getContext('2d');

        let lastScorecardHtml = '';
        let radioTimer = 8;
        let hitMarkerTimer = 0;
        const RADIO_LINES = [
          'AWACS: BANDITS IN SECTOR — WATCH YOUR 6.',
          'AWACS: POP FLARES [Q/E] WHEN RWR LOCK SOUNDS.',
          'AWACS: STRIKE FUEL DEPOTS & AERIAL MINES.',
          'AWACS: PRESS [U] TO SNAP 180° AND HOLD COURSE.',
          'AWACS: FLY THROUGH TEAL GATES FOR RESUPPLY.'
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
            const d = JSON.parse(localStorage.getItem(`canyon_strike_ghost_${currentDiffKey}`) || '[]');
            return Array.isArray(d) ? d : [];
          } catch { return []; }
        }
        function saveGhost(frames) {
          try { localStorage.setItem(`canyon_strike_ghost_${currentDiffKey}`, JSON.stringify(frames.slice(0, 450))); } catch {}
        }
        function refreshBestTimeLabel() {
          const t = getBestTimes()[currentDiffKey];
          document.getElementById('best-time-badge').textContent = t ? `BEST: ${formatTime(t)}` : 'BEST: --:--';
          document.getElementById('menu-status-chip').textContent = `${currentMode === '5v5' ? '5v5 ARENA' : currentMode.toUpperCase()} • ${currentDiff.label}`;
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
        function damageAndCheck(amount, reason) {
          hull -= amount;
          cameraShake = 1.05;
          flashDamage();
          sfx.playExplosion(false);
          if (hull <= 0) {
            triggerGameOver(false, reason);
            return true;
          }
          return false;
        }
        function bumpCombo(basePoints) {
          score += Math.round(basePoints * combo * currentDiff.rewardMult);
          combo = Math.min(8, combo + 1);
          comboTimer = 5.5;
          document.getElementById('hud-combo').textContent = `x${combo}`;
          document.getElementById('hud-combo').classList.remove('hidden');
          document.getElementById('combo-bar-wrap').classList.remove('hidden');
        }
        function spawnParticle(pos, color, size = 0.8, life = 0.4, vel = null) {
          const p = particles[particleCursor];
          particleCursor = (particleCursor + 1) % MAX_PARTICLES;
          p.active = true; p.life = life; p.maxLife = life;
          p.mesh.position.copy(pos);
          p.mesh.scale.setScalar(size);
          p.mesh.material.color.setHex(color);
          p.mesh.material.opacity = 0.9;
          p.mesh.visible = true;
          if (vel) p.vel.copy(vel); else p.vel.set(0, 0, 0);
        }
        const _expVel = new THREE.Vector3();
        function spawnExplosion(pos, big = true) {
          sfx.playExplosion(big);
          const count = big ? 20 : 8;
          for (let i = 0; i < count; i++) {
            _expVel.set((Math.random() - 0.5) * 54, (Math.random() - 0.25) * 40, (Math.random() - 0.5) * 54);
            spawnParticle(pos, i % 3 === 0 ? 0xfef08a : i % 2 === 0 ? 0xff7b1a : 0x4b5563, big ? 1.8 : 0.9, 0.44 + Math.random() * 0.45, _expVel);
          }
          // Expanding 3D Shockwave Ring!
          const mat = new THREE.MeshBasicMaterial({
            color: big ? 0xfbbf24 : 0x38bdf8, transparent: true, opacity: 0.95,
            side: THREE.DoubleSide, blending: THREE.AdditiveBlending
          });
          const ring = new THREE.Mesh(sharedShockwaveGeo, mat);
          ring.position.copy(pos);
          ring.lookAt(camera.position);
          scene.add(ring);
          shockwaves.push({ mesh: ring, age: 0, maxAge: big ? 0.52 : 0.30, maxScale: big ? 16 : 7.5 });
        }

        function createBarrier(x, y, z) {
          const g = new THREE.Group();
          const ring = new THREE.Mesh(sharedBarrierGeo, sharedBarrierMat);
          const core = new THREE.Mesh(sharedBarrierCoreGeo, sharedBarrierCoreMat);
          g.add(ring, core);
          g.position.set(x, y, z);
          scene.add(g);
          barriers.push({ mesh: g, ring, core, passed: false, phase: Math.random() * Math.PI * 2 });
        }
        function createDepot(x, z) {
          const g = new THREE.Group();
          const t1 = new THREE.Mesh(sharedDepotTankGeo, sharedDepotMatRed); t1.position.set(-4.6, 0, 0);
          const t2 = new THREE.Mesh(sharedDepotTankGeo, sharedDepotMatWhite); t2.position.set(4.6, 0, 0);
          g.add(t1, t2);
          g.position.set(x, 6, z);
          scene.add(g);
          depots.push({ mesh: g, hp: 90 });
        }
        function createMine(x, y, z) {
          const m = buildAerialMine();
          m.position.set(x, y, z);
          scene.add(m);
          aerialMines.push({ mesh: m, baseY: y, phase: Math.random() * Math.PI * 2 });
        }

        function spawnEnemy(customCallsign = null) {
          const planeKey = ENEMY_PLANES[Math.floor(Math.random() * ENEMY_PLANES.length)];
          const mesh = buildFighterJet(true, false, planeKey);
          if (currentMode === '5v5') {
            const ang = Math.random() * Math.PI * 2;
            const r = 180 + Math.random() * 190;
            mesh.position.set(Math.cos(ang) * r, 48 + Math.random() * 58, Math.sin(ang) * r);
          } else {
            mesh.position.set((Math.random() - 0.5) * 165, 36 + Math.random() * 64, player.position.z - 260 - Math.random() * 210);
          }
          scene.add(mesh);
          enemies.push({
            mesh,
            callsign: customCallsign || BOT_CALLSIGNS[Math.floor(Math.random() * BOT_CALLSIGNS.length)],
            hp: 100,
            speed: currentDiff.enemySpeed + Math.random() * 18,
            phase: Math.random() * Math.PI * 2,
            heading: Math.random() * Math.PI * 2,
            fireTimer: currentDiff.enemyFireInterval * (0.55 + Math.random() * 0.65)
          });
        }
        function spawnAlly(callsign) {
          const planeKey = ALLY_PLANES[Math.floor(Math.random() * ALLY_PLANES.length)];
          const mesh = buildFighterJet(false, true, planeKey);
          const ang = Math.random() * Math.PI * 2;
          mesh.position.set(player.position.x + Math.cos(ang) * 45, player.position.y + 4, player.position.z + Math.sin(ang) * 45);
          scene.add(mesh);
          allies.push({ mesh, callsign, phase: Math.random() * Math.PI * 2, fireTimer: 1.4 + Math.random() * 1.1 });
        }

        function fireGun() {
          if (gunCooldown > 0) return;
          gunCooldown = 0.085;
          sfx.playGun();
          const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(player.quaternion).normalize();
          const m = new THREE.Mesh(sharedBulletGeo, sharedBulletMat);
          m.position.copy(player.position).addScaledVector(fwd, 5.4);
          m.quaternion.copy(player.quaternion);
          scene.add(m);
          playerBullets.push({ mesh: m, vel: fwd.multiplyScalar(450), life: 1.6 });
        }

        function fireMissile() {
          if (missiles <= 0) {
            showBanner(bonusBanner, 'NO MISSILES — FLY THROUGH GATES');
            return;
          }
          missiles--;
          const bossTarget = upgradeSystems.getMissileTarget();
          const enemyTarget = lockTarget !== null && enemies.includes(lockTarget) ? lockTarget : null;
          const mTarget = bossTarget ? { type: 'boss', ref: bossTarget } : (enemyTarget ? { type: 'enemy', ref: enemyTarget } : null);
          document.getElementById('hud-missiles').textContent = missiles;
          document.getElementById('hud-missile-type').textContent = mTarget ? 'LOCK-ON' : 'UNGUIDED';
          sfx.playMissile();
          const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(player.quaternion).normalize();
          const m = new THREE.Mesh(sharedPlayerMissileGeo, mTarget ? sharedPlayerMissileMatHoming : sharedPlayerMissileMatDumb);
          m.position.copy(player.position).addScaledVector(fwd, 4.8);
          m.quaternion.copy(player.quaternion);
          scene.add(m);
          playerMissiles.push({ mesh: m, vel: fwd.multiplyScalar(290), life: 4.2, target: mTarget });
        }

        function fireAllyMissile(ally, target) {
          if (!target) return;
          const toT = target.mesh.position.clone().sub(ally.mesh.position);
          const m = new THREE.Mesh(sharedAllyMissileGeo, sharedAllyMissileMat);
          m.position.copy(ally.mesh.position);
          m.lookAt(target.mesh.position);
          scene.add(m);
          enemyProjectiles.push({ mesh: m, vel: toT.normalize().multiplyScalar(215), life: 3.4, smokeTimer: 0, shooter: ally.callsign, shooterIsAlly: true, targetEnemy: target, spoofed: false });
        }

        function fireEnemyMissile(e, targetEnemy = null) {
          const aimPos = targetEnemy ? targetEnemy.mesh.position : player.position;
          const toT = aimPos.clone().sub(e.mesh.position);
          const dist = toT.length();
          if (dist > 490 || dist < 24) return;
          const m = buildEnemyMissile();
          m.position.copy(e.mesh.position);
          m.lookAt(aimPos);
          scene.add(m);
          enemyProjectiles.push({ mesh: m, vel: toT.normalize().multiplyScalar(currentDiff.missileSpeed), life: 3.8, smokeTimer: 0, shooter: e.callsign, shooterIsAlly: false, targetEnemy, spoofed: false });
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
            const spread = new THREE.Vector3((Math.random() - 0.5) * 44, -8 - Math.random() * 14, 18 + Math.random() * 20).applyQuaternion(player.quaternion);
            flares.push({ mesh: fm, vel: spread, life: 1.5 });
          }
          let spoofedCount = 0;
          for (const ep of enemyProjectiles) {
            if (!ep.shooterIsAlly && !ep.targetEnemy && !ep.spoofed && ep.mesh.position.distanceTo(player.position) < 330) {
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
          upgradeSystems.pulseEMP('nitro');
          nitro = 0;
          nitroTimer = 4.2;
          sfx.playSonicBoom();
          sfx.playBonus();
          showBanner(bonusBanner, 'AFTERBURNER ENGAGED');
        }

        // Fixed U / 180° flip: immediately locks heading 180° opposite & flies straight!
        function executeFlip180() {
          if (gameState !== STATE.PLAYING || flipAnimTimer > 0) return;
          yaw = normalizeAngle(yaw + Math.PI);
          pitch = 0;
          flipAnimTimer = 0.52;
          showBanner(bonusBanner, '180° REVERSAL • COURSE LOCKED');
        }

        function cycleCamera() {
          cameraMode = (cameraMode + 1) % 3;
          document.getElementById('cam-btn').textContent = ['CAM: 3RD', 'CAM: WIDE', 'CAM: COCKPIT'][cameraMode];
          cockpitOverlay.classList.toggle('hidden', cameraMode !== 2 || gameState !== STATE.PLAYING);
          player.visible = (cameraMode !== 2 || gameState === STATE.MENU);
        }

        function drawRadar() {
          const w = radarCanvas.width, h = radarCanvas.height;
          const cx = w * 0.5, cy = h * 0.5, R = w * 0.46;
          radarCtx.clearRect(0, 0, w, h);

          radarCtx.strokeStyle = 'rgba(45, 212, 191, 0.28)';
          radarCtx.lineWidth = 1;
          [0.35, 0.7, 1].forEach((s) => {
            radarCtx.beginPath(); radarCtx.arc(cx, cy, R * s, 0, Math.PI * 2); radarCtx.stroke();
          });
          radarCtx.beginPath();
          radarCtx.moveTo(cx - R, cy); radarCtx.lineTo(cx + R, cy);
          radarCtx.moveTo(cx, cy - R); radarCtx.lineTo(cx, cy + R);
          radarCtx.stroke();

          radarCtx.fillStyle = 'rgba(45, 212, 191, 0.12)';
          radarCtx.beginPath();
          radarCtx.moveTo(cx, cy);
          radarCtx.arc(cx, cy, R, -Math.PI * 0.72, -Math.PI * 0.28);
          radarCtx.closePath();
          radarCtx.fill();

          const range = 540;
          const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
          const plot = (pos, color, r = 2.8, sq = false) => {
            const dx = pos.x - player.position.x, dz = pos.z - player.position.z;
            const rx = dx * cosY - dz * sinY;
            const rz = dx * sinY + dz * cosY;
            const scale = R / range;
            let px = cx + rx * scale, py = cy + rz * scale;
            const dist = Math.hypot(px - cx, py - cy);
            if (dist > R - 3) { px = cx + ((px - cx) / dist) * (R - 3); py = cy + ((py - cy) / dist) * (R - 3); }
            radarCtx.fillStyle = color;
            if (sq) radarCtx.fillRect(px - r, py - r, r * 2, r * 2);
            else { radarCtx.beginPath(); radarCtx.arc(px, py, r, 0, Math.PI * 2); radarCtx.fill(); }
          };

          for (const d of depots) plot(d.mesh.position, '#fb923c', 2.4, true);
          for (const m of aerialMines) plot(m.mesh.position, '#f43f5e', 1.8);
          for (const b of barriers) plot(b.mesh.position, '#2dd4bf', 2.2);
          for (const a of allies) plot(a.mesh.position, '#34d399', 2.8);
          for (const e of enemies) plot(e.mesh.position, '#f87171', 3.1);
          for (const ep of enemyProjectiles) if (!ep.shooterIsAlly) plot(ep.mesh.position, '#fef08a', 1.8);

          radarCtx.fillStyle = '#ffffff';
          radarCtx.beginPath();
          radarCtx.moveTo(cx, cy - 4.5); radarCtx.lineTo(cx - 3.5, cy + 4); radarCtx.lineTo(cx + 3.5, cy + 4);
          radarCtx.closePath();
          radarCtx.fill();
        }

        function drawTelemetry() {
          if (telemetry.length < 2) return;
          const w = telemetryCanvas.width, h = telemetryCanvas.height;
          telemetryCtx.clearRect(0, 0, w, h);
          telemetryCtx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          telemetryCtx.fillRect(0, 0, w, h);
          const drawLine = (key, maxVal, color) => {
            telemetryCtx.strokeStyle = color; telemetryCtx.lineWidth = 2; telemetryCtx.beginPath();
            telemetry.forEach((pt, idx) => {
              const x = (idx / Math.max(1, telemetry.length - 1)) * (w - 8) + 4;
              const y = h - 4 - Math.min(1, pt[key] / maxVal) * (h - 10);
              if (idx === 0) telemetryCtx.moveTo(x, y); else telemetryCtx.lineTo(x, y);
            });
            telemetryCtx.stroke();
          };
          drawLine('alt', 175, '#34d399');
          drawLine('spd', 900, '#38bdf8');
        }

        function hideAllReticles() {
          for (const r of reticlePool) r.box.style.display = 'none';
          for (const d of diamondPool) d.style.display = 'none';
          leadPipEl.style.display = 'none';
        }

        function triggerGameOver(isVictory = false, reason = 'SIGNAL LOST') {
          if (gameState === STATE.GAMEOVER) return;
          gameState = STATE.GAMEOVER;
          upgradeSystems.stop();
          sfx.updateEngine(0, false, false);
          releaseGunPointer();
          resetJoystick();
          cockpitOverlay.classList.add('hidden');
          steamMist.style.opacity = '0';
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
          [enemies, allies, playerBullets, playerMissiles, enemyProjectiles, barriers, depots, aerialMines, flares, shockwaves].forEach((arr) => {
            for (const item of arr) disposeDynamicObject(item.mesh);
            arr.length = 0;
          });
          for (const p of particles) { p.active = false; p.mesh.visible = false; }
          hideAllReticles();
        }

        function resetGame() {
          clearDynamicEntities();
          syncEnvironmentVisibility();
          bridges.forEach(b => { b.threaded = false; });

          currentDiff = DIFFICULTIES[currentDiffKey];
          const planeSpec = AIRCRAFT[currentPlaneKey] || AIRCRAFT.raptor;
          score = 0; combo = 1; comboTimer = 0;
          kills = 0; barriersCleared = 0; depotsDestroyed = 0; missilesEvaded = 0;
          blueKills = 0; redKills = 0; botKillCounts = {};
          lastScorecardHtml = '';
          hull = planeSpec.hull;
          missiles = currentDiff.startMissiles + planeSpec.missileBonus;
          flareCount = 4; nitro = 45;
          nitroTimer = 0; doubleSpeedTimer = 0; steamBlurTimer = 0;
          speed = planeSpec.speed;
          pitch = 0; yaw = 0; roll = 0; runElapsed = 0;
          reverseThrust = false; flipAnimTimer = 0; cameraShake = 0; gunCooldown = 0;
          rwrTimer = 0; radioTimer = 6;
          telemetry = []; telemetryTimer = 0;
          ghostFrames = []; ghostRecTimer = 0;
          activeGhost = (currentMode === 'finish') ? loadSavedGhost() : [];
          ghostJet.visible = activeGhost.length > 0;

          if (currentMode === '5v5') {
            player.position.set(0, 56, 360);
            player.rotation.set(0, 0, 0);
            // 8 Elevated Teal Resupply Gates around the circular arena
            for (let i = 0; i < 8; i++) {
              const a = (i / 8) * Math.PI * 2;
              createBarrier(Math.cos(a) * 235, 52 + (i % 2) * 18, Math.sin(a) * 235);
            }
            // 10 Floating Spiked Aerial Mines around battle lanes
            for (let i = 0; i < 10; i++) {
              const a = (i / 10) * Math.PI * 2 + 0.18;
              const r = 120 + (i % 3) * 110;
              createMine(Math.cos(a) * r, 38 + (i % 4) * 18, Math.sin(a) * r);
            }
            ['VIPER-X', 'GHOST-9', 'REAPER', 'SHADOW', 'KESTREL'].forEach(c => spawnEnemy(c));
            ['ALPHA-1', 'ALPHA-2', 'ALPHA-3', 'ALPHA-4'].forEach(c => spawnAlly(c));
            setWingmanOrder('attack', true);
          } else {
            player.position.set(0, 48, 0);
            player.rotation.set(0, 0, 0);
            for (let i = 0; i < 6; i++) createBarrier((Math.random() - 0.5) * 76, 36 + Math.random() * 44, -240 - i * 330);
            for (let i = 0; i < 5; i++) createDepot((i % 2 === 0 ? -1 : 1) * (34 + Math.random() * 34), -310 - i * 360);
            for (let i = 0; i < 6; i++) createMine((Math.random() - 0.5) * 110, 34 + Math.random() * 52, -410 - i * 320);
            for (let i = 0; i < 4; i++) spawnEnemy();
          }

          player.visible = (cameraMode !== 2);
          document.getElementById('wingman-cmd-bar').classList.toggle('hidden', currentMode !== '5v5');
          document.getElementById('hud-combo').classList.add('hidden');
          document.getElementById('combo-bar-wrap').classList.add('hidden');
          document.getElementById('hud-missiles').textContent = missiles;
          document.getElementById('hud-flares').textContent = flareCount;
          missileWarnBanner.classList.add('hidden');
          warningBanner.classList.add('hidden');

          optionsDrawer.classList.remove('open');
          startScreen.classList.add('hidden');
          gameoverScreen.classList.add('hidden');
          pauseScreen.classList.add('hidden');
          hudEl.classList.remove('hidden');
          cockpitOverlay.classList.toggle('hidden', cameraMode !== 2);
          menuFormation.forEach(m => m.mesh.visible = false);
          gameState = STATE.PLAYING;
          if (selectedWeatherKey !== currentWeatherKey) applyWeather(selectedWeatherKey);
          upgradeSystems.reset();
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

        // ============================================================
        // 9. UI, POINTER JOYSTICK, KEYBOARD & RESIZE LISTENERS
        // ============================================================
        function selectMode(mode) {
          currentMode = mode;
          syncEnvironmentVisibility();
          document.querySelectorAll('.mode-btn').forEach(b => {
            b.className = b.dataset.mode === mode
              ? 'mode-btn interactive-btn py-2.5 rounded-lg mono text-[10px] font-bold bg-teal-500/30 border border-teal-300 text-white'
              : 'mode-btn interactive-btn py-2.5 rounded-lg mono text-[10px] font-bold bg-slate-900/70 border border-slate-700 text-slate-300';
          });
          document.querySelectorAll('.quick-mode-btn').forEach(b => {
            b.className = b.dataset.mode === mode
              ? 'quick-mode-btn interactive-btn px-3 py-1.5 rounded-lg mono text-[10px] font-bold bg-teal-500/35 border border-teal-300 text-white'
              : 'quick-mode-btn interactive-btn px-3 py-1.5 rounded-lg mono text-[10px] font-bold bg-slate-900/60 border border-transparent text-slate-300 hover:text-white';
          });
          refreshBestTimeLabel();
        }

        document.getElementById('open-options-btn').addEventListener('click', () => optionsDrawer.classList.add('open'));
        document.getElementById('close-options-btn').addEventListener('click', () => optionsDrawer.classList.remove('open'));
        document.querySelectorAll('.mode-btn, .quick-mode-btn').forEach(btn => btn.addEventListener('click', () => selectMode(btn.dataset.mode)));
        document.querySelectorAll('.diff-btn').forEach(btn => btn.addEventListener('click', () => {
          currentDiffKey = btn.dataset.diff;
          currentDiff = DIFFICULTIES[currentDiffKey];
          document.querySelectorAll('.diff-btn').forEach(b => {
            b.className = b.dataset.diff === currentDiffKey
              ? 'diff-btn interactive-btn py-2.5 rounded-lg mono text-[10px] font-bold bg-amber-500/30 border border-amber-300 text-white'
              : 'diff-btn interactive-btn py-2.5 rounded-lg mono text-[10px] font-bold bg-slate-900/70 border border-slate-700 text-slate-300';
          });
          refreshBestTimeLabel();
        }));
        document.querySelectorAll('.plane-btn').forEach(btn => btn.addEventListener('click', () => {
          rebuildPlayerJet(btn.dataset.plane);
          document.querySelectorAll('.plane-btn').forEach(b => {
            b.className = b.dataset.plane === currentPlaneKey
              ? 'plane-btn interactive-btn py-2.5 rounded-lg mono text-[9px] font-bold bg-cyan-500/35 border border-cyan-300 text-white'
              : 'plane-btn interactive-btn py-2.5 rounded-lg mono text-[9px] font-bold bg-slate-900/70 border border-slate-700 text-slate-300';
          });
        }));
        document.querySelectorAll('.livery-btn').forEach(btn => btn.addEventListener('click', () => {
          applyLivery(btn.dataset.livery);
          document.querySelectorAll('.livery-btn').forEach(b => {
            b.className = b.dataset.livery === currentLiveryKey
              ? 'livery-btn interactive-btn py-2.5 rounded-lg mono text-[10px] font-bold bg-cyan-500/30 border border-cyan-300 text-white'
              : 'livery-btn interactive-btn py-2.5 rounded-lg mono text-[10px] font-bold bg-slate-900/70 border border-slate-700 text-slate-300';
          });
        }));
        document.querySelectorAll('.weather-btn').forEach(btn => btn.addEventListener('click', () => {
          applyWeather(btn.dataset.weather);
          document.querySelectorAll('.weather-btn').forEach(b => {
            b.className = b.dataset.weather === currentWeatherKey
              ? 'weather-btn interactive-btn py-2.5 rounded-lg mono text-[10px] font-bold bg-emerald-500/30 border border-emerald-300 text-white'
              : 'weather-btn interactive-btn py-2.5 rounded-lg mono text-[10px] font-bold bg-slate-900/70 border border-slate-700 text-slate-300';
          });
        }));

        function returnToMenu() {
          upgradeSystems.stop();
          if (selectedWeatherKey !== currentWeatherKey) applyWeather(selectedWeatherKey);
          pauseScreen.classList.add('hidden');
          gameoverScreen.classList.add('hidden');
          hudEl.classList.add('hidden');
          cockpitOverlay.classList.add('hidden');
          steamMist.style.opacity = '0';
          startScreen.classList.remove('hidden');
          sfx.updateEngine(0, false, false);
          player.visible = true;
          menuFormation.forEach(m => m.mesh.visible = true);
          syncEnvironmentVisibility();
          hideAllReticles();
          gameState = STATE.MENU;
        }

        document.getElementById('launch-btn').addEventListener('click', () => { sfx.init(); resetGame(); });
        document.getElementById('restart-btn').addEventListener('click', () => { sfx.init(); resetGame(); });
        document.getElementById('pause-restart-btn').addEventListener('click', () => { sfx.init(); resetGame(); });
        document.getElementById('pause-btn').addEventListener('click', togglePause);
        document.getElementById('resume-btn').addEventListener('click', togglePause);
        document.getElementById('cam-btn').addEventListener('click', cycleCamera);
        document.getElementById('quit-btn').addEventListener('click', returnToMenu);
        document.getElementById('go-menu-btn').addEventListener('click', returnToMenu);
        document.getElementById('mute-btn').addEventListener('click', () => {
          sfx.init();
          document.getElementById('mute-btn').textContent = sfx.toggleMute() ? 'SFX OFF' : 'SFX ON';
        });

        const btnGunEl = document.getElementById('btn-gun');
        let gunPointerId = null;
        function releaseGunPointer(e) {
          if (e && gunPointerId !== null && e.pointerId !== undefined && e.pointerId !== gunPointerId) return;
          btnGunHeld = false;
          if (gunPointerId !== null && btnGunEl.releasePointerCapture) {
            try { btnGunEl.releasePointerCapture(gunPointerId); } catch {}
          }
          gunPointerId = null;
        }
        btnGunEl.addEventListener('pointerdown', (e) => {
          e.preventDefault(); sfx.init(); btnGunHeld = true; gunPointerId = e.pointerId;
          if (btnGunEl.setPointerCapture) { try { btnGunEl.setPointerCapture(e.pointerId); } catch {} }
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
        document.getElementById('btn-flip').addEventListener('click', executeFlip180);

        // Wingman Orders (5v5)
        function setWingmanOrder(order, silent = false) {
          wingmanOrder = order;
          document.querySelectorAll('.wingman-cmd-btn').forEach(b => {
            const active = b.dataset.cmd === order;
            b.className = active
              ? 'wingman-cmd-btn interactive-btn min-h-[34px] px-2 sm:px-2.5 py-1.5 rounded-lg mono text-[9px] sm:text-[10px] font-bold bg-sky-500/35 border border-sky-300 text-white transition active:scale-95'
              : 'wingman-cmd-btn interactive-btn min-h-[34px] px-2 sm:px-2.5 py-1.5 rounded-lg mono text-[9px] sm:text-[10px] font-bold bg-slate-900/80 border border-slate-600 text-slate-300 hover:border-teal-300 transition active:scale-95';
          });
          if (!silent && gameState === STATE.PLAYING && currentMode === '5v5') {
            const label = order === 'attack' ? 'FREE ENGAGE' : order === 'cover' ? 'DEFENSIVE COVER' : 'TIGHT FORMATION';
            showBanner(radioTicker, `ALPHA SQUAD: ${label} — COPY!`, 1800);
          }
        }
        document.querySelectorAll('.wingman-cmd-btn').forEach(btn => btn.addEventListener('click', () => setWingmanOrder(btn.dataset.cmd)));

        window.addEventListener('keydown', (e) => {
          const code = e.code;
          if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();
          keys[code] = true;
          if (code === 'KeyP' || code === 'Escape') {
            if (optionsDrawer.classList.contains('open')) optionsDrawer.classList.remove('open');
            else togglePause();
          }
          if (gameState !== STATE.PLAYING) return;
          if (code === 'KeyF') fireMissile();
          if (code === 'KeyQ' || code === 'KeyE') deployFlares();
          if (code === 'ShiftLeft' || code === 'ShiftRight') activateNitro();
          if (code === 'KeyX') {
            reverseThrust = !reverseThrust;
            showBanner(bonusBanner, reverseThrust ? 'REVERSE THRUST ON' : 'FORWARD THRUST');
          }
          if (code === 'KeyU') executeFlip180();
          if (code === 'KeyC') cycleCamera();
          if (currentMode === '5v5') {
            if (code === 'Digit1') setWingmanOrder('attack');
            if (code === 'Digit2') setWingmanOrder('cover');
            if (code === 'Digit3') setWingmanOrder('regroup');
          }
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        // Responsive Pointer Joystick
        const joyZone = document.getElementById('joystick-zone');
        const joyKnob = document.getElementById('joystick-knob');
        let joyPointerId = null, joyCx = 0, joyCy = 0;
        const isTouchLike = () => ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;
        function syncJoystickVisibility() { joyZone.classList.toggle('hidden', !isTouchLike()); }
        syncJoystickVisibility();

        function resetJoystick() {
          joyPointerId = null;
          touchSteer.active = false;
          touchSteer.dx = 0;
          touchSteer.dy = 0;
          joyKnob.style.transform = 'translate(0px, 0px)';
          joyZone.classList.remove('joy-active');
        }
        function updateJoystick(clientX, clientY) {
          const maxR = Math.max(26, joyZone.clientWidth * 0.34);
          let dx = clientX - joyCx, dy = clientY - joyCy;
          const dist = Math.hypot(dx, dy);
          if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
          touchSteer.dx = dx / maxR;
          touchSteer.dy = dy / maxR;
          joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        }
        joyZone.addEventListener('pointerdown', (e) => {
          e.preventDefault(); sfx.init();
          if (joyPointerId !== null) return;
          joyPointerId = e.pointerId;
          const rect = joyZone.getBoundingClientRect();
          joyCx = rect.left + rect.width * 0.5;
          joyCy = rect.top + rect.height * 0.5;
          touchSteer.active = true;
          joyZone.classList.add('joy-active');
          if (joyZone.setPointerCapture) { try { joyZone.setPointerCapture(e.pointerId); } catch {} }
          updateJoystick(e.clientX, e.clientY);
        });
        joyZone.addEventListener('pointermove', (e) => {
          if (!touchSteer.active || e.pointerId !== joyPointerId) return;
          e.preventDefault();
          updateJoystick(e.clientX, e.clientY);
        });
        joyZone.addEventListener('pointerup', (e) => { if (e.pointerId === joyPointerId) resetJoystick(); });
        joyZone.addEventListener('pointercancel', resetJoystick);

        // Reticle & Lead-Pip DOM Pool
        const reticlePool = [];
        for (let i = 0; i < 8; i++) {
          const box = document.createElement('div');
          box.className = 'absolute w-10 h-10 sm:w-12 sm:h-12 -translate-x-1/2 -translate-y-1/2 border-2 rounded-sm pointer-events-none';
          box.style.display = 'none';
          const lbl = document.createElement('div');
          lbl.className = 'mono text-[8px] sm:text-[9px] text-center whitespace-nowrap -mt-5 font-bold';
          box.appendChild(lbl);
          targetReticlesEl.appendChild(box);
          reticlePool.push({ box, lbl });
        }
        const diamondPool = [];
        for (let i = 0; i < 12; i++) {
          const dm = document.createElement('div');
          dm.className = 'absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-red-400 bg-red-600/30 pointer-events-none';
          dm.style.display = 'none';
          targetReticlesEl.appendChild(dm);
          diamondPool.push(dm);
        }
        const leadPipEl = document.createElement('div');
        leadPipEl.className = 'absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-cyan-300 pointer-events-none';
        leadPipEl.style.display = 'none';
        targetReticlesEl.appendChild(leadPipEl);

        // Initialize Upgrades Plugin with exact world access
        const upgradeSystems = createUpgrades({
          THREE, scene, sunLight, hemiLight, skyUniforms, riverUniforms, rainPoints, WEATHER,
          sfx, bonusBanner, showBanner, spawnExplosion, spawnParticle, disposeDynamicObject,
          damageAndCheck, bumpCombo, flashHitMarker,
          getMode: () => currentMode,
          getPlayer: () => player,
          getDiff: () => currentDiff,
          getElapsed: () => runElapsed,
          getSpeed: () => speed,
          getWeatherKey: () => currentWeatherKey,
          setWeatherKey: (k) => { currentWeatherKey = k; },
          getNitro: () => nitro,
          setNitro: (v) => { nitro = v; },
          getDoubleSpeedTimer: () => doubleSpeedTimer,
          setDoubleSpeedTimer: (v) => { doubleSpeedTimer = v; },
          getMaxHull: () => (AIRCRAFT[currentPlaneKey] || AIRCRAFT.raptor).hull,
          setHull: (v) => { hull = v; },
          getMissiles: () => missiles,
          setMissiles: (v) => { missiles = v; document.getElementById('hud-missiles').textContent = missiles; },
          getFlares: () => flareCount,
          setFlares: (v) => { flareCount = v; document.getElementById('hud-flares').textContent = flareCount; },
          getPlayerBullets: () => playerBullets,
          getPlayerMissiles: () => playerMissiles,
          getEnemyProjectiles: () => enemyProjectiles,
          isPlaying: () => gameState === STATE.PLAYING,
          triggerSteamBlur: (dur) => { steamBlurTimer = Math.max(steamBlurTimer, dur || 0.85); }
        });

        // Fast smooth boot dismiss
        const loadingScreen = document.getElementById('loading-screen');
        const loadingBar = document.getElementById('loading-bar');
        function hideLoadingScreen() {
          if (!loadingScreen || loadingScreen.classList.contains('hidden')) return;
          loadingBar.style.width = '100%';
          loadingScreen.style.opacity = '0';
          setTimeout(() => loadingScreen.classList.add('hidden'), 240);
        }
        document.getElementById('skip-loading-btn').addEventListener('click', hideLoadingScreen);
        refreshBestTimeLabel();
        applyWeather('mist');
        syncEnvironmentVisibility();

        function handleResize() {
          const w = Math.max(1, window.innerWidth);
          const h = Math.max(1, window.innerHeight);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
          syncJoystickVisibility();
        }
        window.addEventListener('resize', handleResize);
        window.addEventListener('orientationchange', handleResize);

        // ============================================================
        // 10. MAIN 60 FPS SIMULATION LOOP
        // ============================================================
        const _forward = new THREE.Vector3();
        const _toTarget = new THREE.Vector3();
        const _targetWorld = new THREE.Vector3();
        const _tmpV = new THREE.Vector3();
        const _desiredCamPos = new THREE.Vector3();
        const _lookTarget = new THREE.Vector3();
        let lastTime = performance.now();
        let uiTick = 0;

        function animate(now) {
          requestAnimationFrame(animate);
          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
          lastTime = now;
          const timeSec = now * 0.001;

          skyUniforms.uTime.value = timeSec;
          riverUniforms.uTime.value = timeSec;
          waterfallUniforms.uTime.value = timeSec;
          skyDome.position.copy(camera.position);

          // Animate waterfall splash rings & fountain plumes
          for (const sr of splashRings) {
            const p = 0.88 + Math.sin(timeSec * 3.8 + sr.phase) * 0.22;
            sr.mesh.scale.set(p, p, 1);
          }
          if (arenaGroup.visible) {
            for (const fp of fountainPlumes) {
              const s = 0.88 + Math.sin(timeSec * 5.2 + fp.phase) * 0.14;
              fp.plume.scale.set(s, 0.92 + Math.sin(timeSec * 6.5 + fp.phase) * 0.12, s);
              fp.crown.scale.setScalar(s);
            }
          }

          if (hitMarkerTimer > 0) {
            hitMarkerTimer -= dt;
            if (hitMarkerTimer <= 0) hitMarker.style.opacity = '0';
          }
          if (steamBlurTimer > 0) {
            steamBlurTimer -= dt;
            steamMist.style.opacity = String(Math.min(1, steamBlurTimer * 1.4));
          } else {
            steamMist.style.opacity = '0';
          }

          if (gameState === STATE.MENU) {
            const t = now * 0.00055;
            if (currentMode === '5v5') {
              player.position.set(Math.sin(t * 0.9) * 85, 76 + Math.cos(t * 1.3) * 6, 155 + Math.cos(t * 0.9) * 45);
              player.rotation.set(0.04, t * 0.9 + Math.PI * 0.5, -0.25);
              camera.position.set(Math.sin(t * 0.5) * 195, 118, 295);
              camera.lookAt(0, 42, 0);
            } else {
              player.position.set(Math.sin(t) * 16, 52 + Math.cos(t * 1.3) * 4, 0);
              player.rotation.set(Math.cos(t * 1.3) * 0.06, Math.cos(t) * 0.16, -Math.cos(t) * 0.24);
              camera.position.set(Math.sin(t * 0.6) * 22, 62, 34);
              camera.lookAt(0, 48, -95);
            }
            const anchorZ = currentMode === '5v5' ? 0 : -65;
            for (const m of menuFormation) {
              const ang = t * 1.1 * m.dir + m.phase;
              const nx = Math.cos(ang) * m.radius;
              const nz = anchorZ + Math.sin(ang) * m.radius;
              const ny = m.height + Math.sin(t * 2.2 + m.phase) * 5;
              m.mesh.position.set(nx, ny, nz);
              m.mesh.lookAt(nx - Math.sin(ang) * m.dir * 20, ny, nz + Math.cos(ang) * m.dir * 20);
              m.mesh.rotateZ(-0.42 * m.dir);
              m.mesh.userData.burnL.scale.set(1, 1, 1.3);
              m.mesh.userData.burnR.scale.set(1, 1, 1.3);
            }
            flightChevron.visible = false;
            player.userData.burnL.scale.set(1.1, 1.1, 1.45 + Math.sin(now * 0.03) * 0.2);
            player.userData.burnR.scale.set(1.1, 1.1, 1.45 + Math.sin(now * 0.03) * 0.2);
            riverUniforms.uPlayerPos.value.copy(camera.position);
            renderer.render(scene, camera);
            return;
          }

          if (gameState === STATE.PLAYING) {
            runElapsed += dt;
            const planeSpec = AIRCRAFT[currentPlaneKey] || AIRCRAFT.raptor;

            if (currentWeatherKey === 'storm') {
              lightningTimer -= dt;
              if (lightningTimer <= 0) {
                lightningTimer = 4.5 + Math.random() * 6.5;
                skyUniforms.uLightning.value = 1.0;
                sfx.playThunder();
              }
              skyUniforms.uLightning.value = Math.max(0, skyUniforms.uLightning.value - dt * 2.6);
              rainPoints.position.set(player.position.x, player.position.y - 35, player.position.z);
              const rp = rainGeo.attributes.position.array;
              for (let i = 1; i < rp.length; i += 3) {
                rp[i] -= 185 * dt;
                if (rp[i] < -45) rp[i] = 105;
              }
              rainGeo.attributes.position.needsUpdate = true;
            } else {
              skyUniforms.uLightning.value = 0;
            }

            if (combo > 1) {
              comboTimer -= dt;
              document.getElementById('combo-bar').style.width = `${Math.max(0, (comboTimer / 5.5) * 100)}%`;
              if (comboTimer <= 0) {
                combo = 1;
                document.getElementById('hud-combo').classList.add('hidden');
                document.getElementById('combo-bar-wrap').classList.add('hidden');
              }
            }

            // Persistent Directional Steering (holds angle, NEVER snaps back to 0°!)
            let turnInput = 0, pitchInput = 0;
            if (keys['KeyA'] || keys['ArrowLeft']) turnInput += 1;
            if (keys['KeyD'] || keys['ArrowRight']) turnInput -= 1;
            if (keys['KeyW'] || keys['ArrowUp']) pitchInput += 1;
            if (keys['KeyS'] || keys['ArrowDown']) pitchInput -= 1;
            if (touchSteer.active) {
              turnInput -= touchSteer.dx * 1.15;
              pitchInput -= touchSteer.dy * 1.15;
            }
            turnInput = THREE.MathUtils.clamp(turnInput, -1.15, 1.15);
            pitchInput = THREE.MathUtils.clamp(pitchInput, -1.15, 1.15);

            const ag = planeSpec.turn;
            yaw = normalizeAngle(yaw + turnInput * 1.48 * ag * dt);
            pitch = THREE.MathUtils.clamp(pitch + pitchInput * 1.18 * ag * dt, -0.78, 0.78);
            // Only level roll & very gentle pitch trim when neutral — heading ALWAYS holds!
            if (Math.abs(pitchInput) < 0.04) pitch *= Math.pow(0.28, dt);
            roll = THREE.MathUtils.lerp(roll, turnInput * 0.74, Math.min(1, dt * 6.5));

            // Visual barrel-roll flourish during U / 180° flip
            let visualRoll = 0;
            if (flipAnimTimer > 0) {
              flipAnimTimer = Math.max(0, flipAnimTimer - dt);
              visualRoll = (flipAnimTimer / 0.52) * Math.PI * 2;
            }

            // Speed & afterburner
            if (nitroTimer > 0) nitroTimer -= dt;
            if (doubleSpeedTimer > 0) doubleSpeedTimer -= dt;
            const speedMult = (nitroTimer > 0 ? 1.85 : 1.0) * (doubleSpeedTimer > 0 ? 1.38 : 1.0);
            const targetSpeed = (reverseThrust ? -planeSpec.speed * 0.45 : planeSpec.speed) * speedMult;
            speed = THREE.MathUtils.lerp(speed, targetSpeed, Math.min(1, dt * 3.8));
            sfx.updateEngine(speed, nitroTimer > 0, true);

            // Apply flight vector along exact heading `yaw` and `pitch`
            player.rotation.order = 'YXZ';
            player.rotation.set(pitch, yaw, roll + visualRoll);
            _forward.set(0, 0, -1).applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).normalize();
            player.position.addScaledVector(_forward, speed * dt);

            // Update 3D Horizon Chevron ahead of nose
            flightChevron.visible = (cameraMode !== 2);
            flightChevron.position.copy(player.position).addScaledVector(_forward, 56);
            flightChevron.quaternion.copy(player.quaternion);
            chevMat.opacity = 0.65 + Math.sin(now * 0.008) * 0.2;

            // Drifting speed clouds
            for (const c of speedClouds) {
              if (currentMode === '5v5') {
                c.mesh.position.x += c.speed * 0.5 * dt;
                if (c.mesh.position.x > 460) c.mesh.position.x = -460;
              } else {
                c.mesh.position.z += (Math.max(40, speed * 0.35) + c.speed) * dt;
                if (c.mesh.position.z > player.position.z + 180) {
                  c.mesh.position.z = player.position.z - 2200;
                  c.mesh.position.x = (Math.random() - 0.5) * 210;
                  c.mesh.position.y = 46 + Math.random() * 115;
                }
              }
            }

            // Control surfaces, strobes, afterburners & Mach vapor cone
            const { aileronL, aileronR, strobeL, strobeR, vaporCone, burnL, burnR, wings } = player.userData;
            aileronL.rotation.x = THREE.MathUtils.lerp(aileronL.rotation.x, pitchInput * 0.45 + turnInput * 0.52, dt * 10);
            aileronR.rotation.x = THREE.MathUtils.lerp(aileronR.rotation.x, pitchInput * 0.45 - turnInput * 0.52, dt * 10);
            const strobeOn = (Math.floor(now / 520) % 2 === 0);
            strobeL.visible = strobeOn; strobeR.visible = strobeOn;
            const flameScale = nitroTimer > 0 ? 2.55 : reverseThrust ? 0.35 : 1.15 + Math.sin(now * 0.04) * 0.2;
            burnL.scale.set(1, 1, flameScale); burnR.scale.set(1, 1, flameScale);
            vaporCone.material.opacity = nitroTimer > 0 ? Math.min(0.45, vaporCone.material.opacity + dt * 2.2) : Math.max(0, vaporCone.material.opacity - dt * 2.5);
            if (planeSpec.sweepNitro && wings) wings.scale.x = THREE.MathUtils.lerp(wings.scale.x, nitroTimer > 0 ? 0.8 : 1.0, dt * 3);

            // Water, Altitude & Exact World Boundary Collisions (Instant Crash Blasts!)
            if (player.position.y > 195) player.position.y = 195;
            if (player.position.y < 14) warningBanner.classList.remove('hidden');
            else warningBanner.classList.add('hidden');
            if (player.position.y <= 3.0) { triggerGameOver(false, 'WATER IMPACT'); return; }

            if (currentMode === '5v5') {
              const pr = Math.hypot(player.position.x, player.position.z);
              const ang = Math.atan2(player.position.z, player.position.x);
              const wallR = getArenaWallInnerR(ang);
              if (pr >= wallR - 4.5 && player.position.y < 250) {
                triggerGameOver(false, 'MOUNTAIN IMPACT'); return;
              }
              for (const f of arenaFountains) {
                if (Math.hypot(player.position.x - f.x, player.position.z - f.z) < f.radius + 2.5 && player.position.y < f.height) {
                  triggerGameOver(false, 'FOUNTAIN COLLISION'); return;
                }
              }
              for (const m of arenaMonoliths) {
                if (Math.hypot(player.position.x - m.x, player.position.z - m.z) < m.radius + 3.0 && player.position.y < m.height) {
                  triggerGameOver(false, 'BARRIER IMPACT'); return;
                }
              }
            } else {
              // Twin continuous mountain walls
              const lx = getCanyonWallInnerX(-1, player.position.z);
              const rx = getCanyonWallInnerX(1, player.position.z);
              if ((player.position.x <= lx + 4.5 || player.position.x >= rx - 4.5) && player.position.y < 245) {
                triggerGameOver(false, 'MOUNTAIN IMPACT'); return;
              }
              if (currentMode === 'finish' && player.position.z >= FINISH_REAR_Z - 4) {
                triggerGameOver(false, 'REAR CANYON WALL'); return;
              }
              // Stone arch bridges: fly cleanly underneath for +750, hit deck = boom!
              for (const b of bridges) {
                if (Math.abs(player.position.z - b.z) < 9) {
                  if (player.position.y >= b.deckY - 4.5 && player.position.y <= b.deckY + 6.5) {
                    triggerGameOver(false, 'BRIDGE IMPACT'); return;
                  } else if (!b.threaded && player.position.y < b.deckY - 6 && Math.abs(player.position.x) < 75) {
                    b.threaded = true;
                    bumpCombo(750);
                    sfx.playBonus();
                    showBanner(bonusBanner, 'BRIDGE THREAD +750!');
                  }
                }
              }
              // Seamless canyon wall segment wrapping in Endless mode
              if (currentMode === 'endless') {
                for (const seg of canyonWallSegments) {
                  if (seg.mesh.position.z > player.position.z + CANYON_SEG_LEN * 1.4) {
                    seg.mesh.position.z -= CANYON_SEG_LEN * 3;
                  } else if (seg.mesh.position.z < player.position.z - CANYON_SEG_LEN * 2.4) {
                    seg.mesh.position.z += CANYON_SEG_LEN * 3;
                  }
                }
                river.position.z = player.position.z - 1200;
              }
              if (currentMode === 'finish' && player.position.z <= -FINISH_DISTANCE) {
                triggerGameOver(true); return;
              }
            }

            // Active Upgrade Systems (Hydro-Dam, Carrier + firing Drones, Slaloms, Vents, Tanker, Weather, EMP)
            upgradeSystems.update(dt);
            if (gameState !== STATE.PLAYING) return;

            // Ghost Recording & Playback
            if (currentMode === 'finish') {
              ghostRecTimer += dt;
              if (ghostRecTimer >= 0.14) {
                ghostRecTimer = 0;
                ghostFrames.push([Math.round(player.position.x * 10) / 10, Math.round(player.position.y * 10) / 10, Math.round(player.position.z * 10) / 10, Math.round(yaw * 100) / 100]);
              }
              if (activeGhost.length > 1) {
                const idx = Math.min(activeGhost.length - 1, Math.floor(runElapsed / 0.14));
                const g = activeGhost[idx];
                ghostJet.position.set(g[0], g[1], g[2]);
                ghostJet.rotation.set(0, g[3], 0);
              }
            }

            // Guns
            if (gunCooldown > 0) gunCooldown -= dt;
            if (keys['Space'] || btnGunHeld) fireGun();

            // Telemetry
            telemetryTimer += dt;
            if (telemetryTimer >= 0.5) {
              telemetryTimer = 0;
              telemetry.push({ alt: player.position.y, spd: Math.abs(speed) * 3.6 });
              if (telemetry.length > 90) telemetry.shift();
            }

            // Radio ticker
            radioTimer -= dt;
            if (radioTimer <= 0) {
              radioTimer = 14 + Math.random() * 8;
              showBanner(radioTicker, RADIO_LINES[Math.floor(Math.random() * RADIO_LINES.length)], 3200);
            }

            // Barriers / Teal Gates (with EMP pulse!)
            for (let i = barriers.length - 1; i >= 0; i--) {
              const b = barriers[i];
              b.ring.rotation.z += dt * 0.85;
              b.phase += dt * 4.2;
              const pulse = 0.88 + Math.sin(b.phase) * 0.2;
              b.core.scale.set(pulse, pulse, 1);
              b.core.material.opacity = 0.52 + Math.sin(b.phase) * 0.3;
              if (!b.passed && b.mesh.position.distanceTo(player.position) < 16.5) {
                b.passed = true;
                barriersCleared++;
                nitro = Math.min(100, nitro + 28);
                missiles += 2;
                flareCount = Math.min(8, flareCount + 1);
                hull = Math.min(planeSpec.hull, hull + 12);
                document.getElementById('hud-missiles').textContent = missiles;
                document.getElementById('hud-flares').textContent = flareCount;
                bumpCombo(320);
                sfx.playBonus();
                upgradeSystems.pulseEMP('gate');
                showBanner(bonusBanner, 'RESUPPLY +2 MSL • +1 FLARE • EMP');
              }
              if (currentMode === 'endless' && b.mesh.position.z > player.position.z + 160) {
                b.mesh.position.set((Math.random() - 0.5) * 90, 36 + Math.random() * 48, player.position.z - 1650 - Math.random() * 250);
                b.passed = false;
              }
            }

            // Fuel Depots
            for (let i = depots.length - 1; i >= 0; i--) {
              const d = depots[i];
              if (currentMode === 'endless' && d.mesh.position.z > player.position.z + 160) {
                d.mesh.position.set((Math.random() < 0.5 ? -1 : 1) * (34 + Math.random() * 34), 6, player.position.z - 1700 - Math.random() * 350);
                d.hp = 90;
              }
            }

            // Aerial Mines
            for (let i = aerialMines.length - 1; i >= 0; i--) {
              const m = aerialMines[i];
              m.phase += dt * 2.2;
              m.mesh.rotation.y += dt * 0.8;
              m.mesh.position.y = m.baseY + Math.sin(m.phase) * 3.8;
              if (m.mesh.position.distanceTo(player.position) < 9.5) {
                spawnExplosion(m.mesh.position.clone(), true);
                disposeDynamicObject(m.mesh);
                aerialMines.splice(i, 1);
                if (damageAndCheck(28, 'AERIAL MINE DETONATION')) return;
              } else if (currentMode === 'endless' && m.mesh.position.z > player.position.z + 160) {
                m.mesh.position.set((Math.random() - 0.5) * 115, 36 + Math.random() * 54, player.position.z - 1650 - Math.random() * 300);
                m.baseY = m.mesh.position.y;
              }
            }

            // Enemy Fighter AI
            let sixClockThreat = false;
            for (let i = enemies.length - 1; i >= 0; i--) {
              const e = enemies[i];
              e.phase += dt * 1.4;
              if (currentMode === '5v5') {
                // True circular-arena dogfight AI: chase nearest blue target & turn inward from mountain ring!
                let tgtPos = player.position;
                let tgtObj = null;
                let minD = e.mesh.position.distanceTo(player.position);
                for (const a of allies) {
                  const ad = e.mesh.position.distanceTo(a.mesh.position);
                  if (ad < minD) { minD = ad; tgtPos = a.mesh.position; tgtObj = a; }
                }
                const er = Math.hypot(e.mesh.position.x, e.mesh.position.z);
                if (er > 410) {
                  e.heading = Math.atan2(-e.mesh.position.x, -e.mesh.position.z);
                } else {
                  const desired = Math.atan2(tgtPos.x - e.mesh.position.x, tgtPos.z - e.mesh.position.z);
                  const diffH = normalizeAngle(desired - e.heading);
                  e.heading = normalizeAngle(e.heading + THREE.MathUtils.clamp(diffH, -1.6 * dt, 1.6 * dt));
                }
                e.mesh.position.x += Math.sin(e.heading) * e.speed * dt;
                e.mesh.position.z += Math.cos(e.heading) * e.speed * dt;
                e.mesh.position.y = THREE.MathUtils.lerp(e.mesh.position.y, Math.max(38, tgtPos.y + Math.sin(e.phase) * 16), dt * 0.9);
                e.mesh.lookAt(e.mesh.position.x + Math.sin(e.heading) * 20, e.mesh.position.y, e.mesh.position.z + Math.cos(e.heading) * 20);
                e.mesh.rotateY(Math.PI);
                e.fireTimer -= dt;
                if (e.fireTimer <= 0 && minD < 470) {
                  e.fireTimer = currentDiff.enemyFireInterval * (0.8 + Math.random() * 0.6);
                  fireEnemyMissile(e, tgtObj);
                }
              } else {
                const targetX = player.position.x * 0.45 + Math.sin(e.phase) * 65;
                const targetY = Math.max(30, player.position.y + Math.cos(e.phase * 0.8) * 20);
                e.mesh.position.x = THREE.MathUtils.lerp(e.mesh.position.x, targetX, dt * 1.15);
                e.mesh.position.y = THREE.MathUtils.lerp(e.mesh.position.y, targetY, dt * 0.95);
                e.mesh.position.z -= e.speed * dt;
                e.mesh.lookAt(e.mesh.position.x + (targetX - e.mesh.position.x), e.mesh.position.y, e.mesh.position.z - 25);
                e.fireTimer -= dt;
                if (e.fireTimer <= 0) {
                  e.fireTimer = currentDiff.enemyFireInterval * (0.75 + Math.random() * 0.6);
                  fireEnemyMissile(e);
                }
                if (e.mesh.position.z > player.position.z + 160) {
                  e.mesh.position.z = player.position.z - 400 - Math.random() * 200;
                }
              }
              const eToP = _tmpV.subVectors(e.mesh.position, player.position);
              if (eToP.length() < 340 && eToP.dot(_forward) < -0.45 * eToP.length()) sixClockThreat = true;
            }
            document.getElementById('six-clock-alert').classList.toggle('hidden', !sixClockThreat);

            // 5v5 Friendly Wingmen AI (respects [1] ATTACK / [2] COVER / [3] REGROUP!)
            for (let i = 0; i < allies.length; i++) {
              const a = allies[i];
              a.phase += dt * 1.5;
              let desiredPos = null;
              let targetE = null;
              let bestDist = Infinity;
              for (const e of enemies) {
                const d = (wingmanOrder === 'cover' ? player.position : a.mesh.position).distanceTo(e.mesh.position);
                if (d < bestDist) { bestDist = d; targetE = e; }
              }
              if (wingmanOrder === 'regroup') {
                const slot = new THREE.Vector3((i % 2 === 0 ? -1 : 1) * (18 + Math.floor(i / 2) * 14), 4 + (i % 2) * 4, 24 + Math.floor(i / 2) * 16).applyEuler(new THREE.Euler(0, yaw, 0));
                desiredPos = player.position.clone().add(slot);
              } else if (wingmanOrder === 'cover' && targetE) {
                desiredPos = player.position.clone().lerp(targetE.mesh.position, 0.35);
                desiredPos.x += Math.sin(a.phase) * 28;
              } else if (targetE) {
                desiredPos = targetE.mesh.position.clone().add(new THREE.Vector3(Math.cos(a.phase) * 65, 10, Math.sin(a.phase) * 65));
              } else {
                desiredPos = player.position.clone().add(new THREE.Vector3((i - 1.5) * 32, 6, 30));
              }
              a.mesh.position.lerp(desiredPos, Math.min(1, dt * 1.45));
              if (targetE) {
                a.mesh.lookAt(targetE.mesh.position);
                a.mesh.rotateY(Math.PI);
              }
              a.fireTimer -= dt;
              const canFire = wingmanOrder === 'attack' || (wingmanOrder === 'cover' && bestDist < 360) || (wingmanOrder === 'regroup' && bestDist < 220);
              if (canFire && a.fireTimer <= 0 && targetE && a.mesh.position.distanceTo(targetE.mesh.position) < 420) {
                a.fireTimer = wingmanOrder === 'attack' ? 2.4 + Math.random() * 1.2 : 3.2 + Math.random() * 1.5;
                fireAllyMissile(a, targetE);
              }
            }

            // Player Gun Bullets (hits Enemies, Depots & Aerial Mines!)
            for (let i = playerBullets.length - 1; i >= 0; i--) {
              const b = playerBullets[i];
              b.life -= dt;
              b.mesh.position.addScaledVector(b.vel, dt);
              let hit = false;
              for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                if (b.mesh.position.distanceTo(e.mesh.position) < 8.5) {
                  e.hp -= 38; flashHitMarker(); hit = true;
                  if (e.hp <= 0) handleEnemyKilled(j, 'PLAYER', true);
                  break;
                }
              }
              if (!hit) {
                for (let j = depots.length - 1; j >= 0; j--) {
                  if (b.mesh.position.distanceTo(depots[j].mesh.position) < 12) {
                    depots[j].hp -= 45; flashHitMarker(); hit = true;
                    if (depots[j].hp <= 0) {
                      spawnExplosion(depots[j].mesh.position.clone(), true);
                      disposeDynamicObject(depots[j].mesh); depots.splice(j, 1);
                      depotsDestroyed++; bumpCombo(650);
                      showBanner(killFeed, 'FUEL DEPOT DESTROYED +650');
                    }
                    break;
                  }
                }
              }
              if (!hit) {
                for (let j = aerialMines.length - 1; j >= 0; j--) {
                  if (b.mesh.position.distanceTo(aerialMines[j].mesh.position) < 9) {
                    spawnExplosion(aerialMines[j].mesh.position.clone(), false);
                    disposeDynamicObject(aerialMines[j].mesh); aerialMines.splice(j, 1);
                    depotsDestroyed++; bumpCombo(400); flashHitMarker(); hit = true;
                    showBanner(bonusBanner, 'MINE CLEARED +400');
                    break;
                  }
                }
              }
              if (hit || b.life <= 0) {
                disposeDynamicObject(b.mesh);
                playerBullets.splice(i, 1);
              }
            }

            // Player Missiles (FIXED: uses `getTargetWorldPos` so missiles lock onto Boss Turbine/Engine WORLD coordinates!)
            for (let i = playerMissiles.length - 1; i >= 0; i--) {
              const m = playerMissiles[i];
              m.life -= dt;
              if (m.target) {
                let valid = false;
                if (m.target.type === 'boss') {
                  valid = upgradeSystems.getTargetWorldPos(m.target.ref, _targetWorld);
                } else if (m.target.type === 'enemy' && enemies.includes(m.target.ref)) {
                  _targetWorld.copy(m.target.ref.mesh.position);
                  valid = true;
                }
                if (valid) {
                  _toTarget.subVectors(_targetWorld, m.mesh.position).normalize();
                  m.vel.lerp(_toTarget.multiplyScalar(305), dt * 6.5);
                  m.mesh.lookAt(m.mesh.position.clone().add(m.vel));
                } else {
                  m.target = null;
                }
              }
              m.mesh.position.addScaledVector(m.vel, dt);
              if (Math.random() < 0.72) spawnParticle(m.mesh.position, 0xfdba74, 0.48, 0.25);

              let hit = false;
              for (let j = enemies.length - 1; j >= 0; j--) {
                if (m.mesh.position.distanceTo(enemies[j].mesh.position) < 13) {
                  handleEnemyKilled(j, 'PLAYER', true); flashHitMarker(); hit = true; break;
                }
              }
              if (!hit) {
                for (let j = depots.length - 1; j >= 0; j--) {
                  if (m.mesh.position.distanceTo(depots[j].mesh.position) < 16) {
                    spawnExplosion(depots[j].mesh.position.clone(), true);
                    disposeDynamicObject(depots[j].mesh); depots.splice(j, 1);
                    depotsDestroyed++; bumpCombo(650); flashHitMarker(); hit = true;
                    showBanner(killFeed, 'FUEL DEPOT DESTROYED +650'); break;
                  }
                }
              }
              if (hit || m.life <= 0) {
                disposeDynamicObject(m.mesh);
                playerMissiles.splice(i, 1);
              }
            }

            // Enemy & Ally Projectiles
            let incomingClosest = Infinity;
            for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
              const ep = enemyProjectiles[i];
              ep.life -= dt;
              ep.smokeTimer -= dt;
              if (!ep.spoofed && !ep.shooterIsAlly && !ep.targetEnemy) {
                _toTarget.subVectors(player.position, ep.mesh.position).normalize();
                const curDir = ep.vel.clone().normalize();
                curDir.lerp(_toTarget, Math.min(1, dt * currentDiff.missileTurn)).normalize();
                ep.vel.copy(curDir.multiplyScalar(currentDiff.missileSpeed));
                ep.mesh.lookAt(ep.mesh.position.clone().add(ep.vel));
                const dToP = ep.mesh.position.distanceTo(player.position);
                if (dToP < incomingClosest) incomingClosest = dToP;
              } else if (ep.targetEnemy && enemies.includes(ep.targetEnemy)) {
                _toTarget.subVectors(ep.targetEnemy.mesh.position, ep.mesh.position).normalize();
                ep.vel.lerp(_toTarget.multiplyScalar(225), dt * 4.5);
                ep.mesh.lookAt(ep.mesh.position.clone().add(ep.vel));
              }
              ep.mesh.position.addScaledVector(ep.vel, dt);
              if (ep.smokeTimer <= 0) {
                ep.smokeTimer = 0.055;
                spawnParticle(ep.mesh.position, ep.shooterIsAlly ? 0x6ee7b7 : 0xe2e8f0, 0.52, 0.36);
              }

              let removed = false;
              if (!ep.shooterIsAlly && !ep.targetEnemy && ep.mesh.position.distanceTo(player.position) < 6.4) {
                spawnExplosion(ep.mesh.position.clone(), false);
                disposeDynamicObject(ep.mesh); enemyProjectiles.splice(i, 1); removed = true;
                if (damageAndCheck(currentDiff.enemyDamage, 'MISSILE IMPACT')) return;
              }
              if (!removed && ep.targetEnemy) {
                const idx = enemies.indexOf(ep.targetEnemy);
                if (idx !== -1 && ep.mesh.position.distanceTo(ep.targetEnemy.mesh.position) < 11) {
                  handleEnemyKilled(idx, ep.shooter, ep.shooterIsAlly);
                  disposeDynamicObject(ep.mesh); enemyProjectiles.splice(i, 1); removed = true;
                }
              }
              if (!removed && ep.life <= 0) {
                disposeDynamicObject(ep.mesh); enemyProjectiles.splice(i, 1);
              }
            }

            // RWR Missile Warning
            if (incomingClosest < 340) {
              missileWarnBanner.classList.remove('hidden');
              rwrTimer -= dt;
              if (rwrTimer <= 0) {
                rwrTimer = Math.max(0.11, incomingClosest / 850);
                sfx.playRWRBeep(incomingClosest < 130 ? 1680 : 1220);
              }
            } else {
              missileWarnBanner.classList.add('hidden');
            }

            // Flares
            for (let i = flares.length - 1; i >= 0; i--) {
              const f = flares[i];
              f.life -= dt;
              f.mesh.position.addScaledVector(f.vel, dt);
              if (f.life <= 0) { disposeDynamicObject(f.mesh); flares.splice(i, 1); }
            }

            // Pooled Particles & Shockwave Rings
            for (const p of particles) {
              if (!p.active) continue;
              p.life -= dt;
              p.mesh.position.addScaledVector(p.vel, dt);
              p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
              if (p.life <= 0) { p.active = false; p.mesh.visible = false; }
            }
            for (let i = shockwaves.length - 1; i >= 0; i--) {
              const sw = shockwaves[i];
              sw.age += dt;
              const t = Math.min(1, sw.age / sw.maxAge);
              const s = 1 + t * sw.maxScale;
              sw.mesh.scale.set(s, s, 1);
              sw.mesh.lookAt(camera.position);
              sw.mesh.material.opacity = (1 - t) * 0.9;
              if (sw.age >= sw.maxAge) {
                disposeDynamicObject(sw.mesh);
                shockwaves.splice(i, 1);
              }
            }

            // Smooth Dynamic Chase / Wide / Cockpit Camera (snaps fast on 180° flip!)
            const baseFov = cameraMode === 1 ? 74 : 64;
            camera.fov = THREE.MathUtils.lerp(camera.fov, baseFov + (nitroTimer > 0 ? 16 : 0), dt * 4.5);
            camera.updateProjectionMatrix();
            speedLines.style.opacity = nitroTimer > 0 ? '0.95' : '0';

            if (cameraMode === 2) {
              _desiredCamPos.copy(player.position).add(new THREE.Vector3(0, 1.35, -1.6).applyQuaternion(player.quaternion));
              camera.position.copy(_desiredCamPos);
              _lookTarget.copy(player.position).addScaledVector(_forward, 120);
              camera.lookAt(_lookTarget);
            } else {
              const backDist = cameraMode === 1 ? 30 : 19;
              const upDist = cameraMode === 1 ? 10 : 6.4;
              const yawOnly = new THREE.Euler(0, yaw, 0);
              _desiredCamPos.copy(player.position).add(new THREE.Vector3(0, upDist, reverseThrust ? -backDist : backDist).applyEuler(yawOnly));
              if (cameraShake > 0) {
                _desiredCamPos.x += (Math.random() - 0.5) * cameraShake * 2.4;
                _desiredCamPos.y += (Math.random() - 0.5) * cameraShake * 2.4;
                cameraShake = Math.max(0, cameraShake - dt * 4);
              }
              camera.position.lerp(_desiredCamPos, Math.min(1, dt * (flipAnimTimer > 0 ? 14 : 7.5)));
              _lookTarget.copy(player.position).addScaledVector(_forward, reverseThrust ? -45 : 45);
              camera.lookAt(_lookTarget);
            }

            // HUD Telemetry & Reticles
            const hdgDeg = Math.round(((-yaw * 180 / Math.PI) % 360 + 360) % 360).toString().padStart(3, '0');
            document.getElementById('hud-score').textContent = score.toLocaleString();
            document.getElementById('hud-speed').textContent = Math.round(Math.abs(speed) * 3.6);
            document.getElementById('hud-alt').textContent = Math.round(player.position.y);
            document.getElementById('hud-hdg').textContent = `${hdgDeg}°`;
            document.getElementById('cockpit-heading').textContent = `HDG ${hdgDeg}°`;
            document.getElementById('hud-mach').textContent = `M${((Math.abs(speed) * 3.6) / 1235).toFixed(2)}`;
            document.getElementById('hud-gforce').textContent = `${(1 + Math.abs(turnInput) * 3.8 + Math.abs(pitchInput) * 2.4).toFixed(1)}G`;
            document.getElementById('hud-flight-tag').textContent = reverseThrust ? 'REV' : (flipAnimTimer > 0 ? '180°' : 'FWD');
            document.getElementById('hud-dist').textContent = currentMode === 'finish'
              ? `${Math.min(100, Math.max(0, Math.round((-player.position.z / FINISH_DISTANCE) * 100)))}%`
              : currentMode === '5v5' ? `${blueKills}-${redKills}` : 'ENDLESS';
            const hullPct = Math.max(0, (hull / planeSpec.hull) * 100);
            const hullBar = document.getElementById('hud-hull-bar');
            hullBar.style.width = `${hullPct}%`;
            hullBar.className = `h-full transition-all ${hullPct < 35 ? 'bg-red-500' : 'bg-emerald-400'}`;
            document.getElementById('hud-nitro-pct').textContent = `${Math.round(nitro)}%`;
            document.getElementById('hud-nitro-bar').style.width = `${nitro}%`;
            document.getElementById('btn-nitro').classList.toggle('nitro-ready', nitro >= 100);

            updateReticles();
            uiTick++;
            if (uiTick % 3 === 0) { drawRadar(); updateLiveScorecard(); }
          }

          riverUniforms.uPlayerPos.value.copy(camera.position);
          renderer.render(scene, camera);
        }

        function handleEnemyKilled(idx, killerName, isBlue) {
          const e = enemies[idx];
          spawnExplosion(e.mesh.position.clone(), true);
          disposeDynamicObject(e.mesh);
          enemies.splice(idx, 1);
          if (isBlue) {
            blueKills++;
            if (killerName === 'PLAYER') {
              kills++; bumpCombo(1500);
              showBanner(killFeed, `${e.callsign} DOWN +${Math.round(1500 * Math.max(1, combo - 1) * currentDiff.rewardMult)}`);
            } else {
              botKillCounts[killerName] = (botKillCounts[killerName] || 0) + 1;
              showBanner(killFeed, `${killerName} SPLASHED ${e.callsign}`);
            }
          } else {
            redKills++;
            botKillCounts[killerName] = (botKillCounts[killerName] || 0) + 1;
          }
          if (currentMode === '5v5' && blueKills >= 20) {
            triggerGameOver(true); return;
          }
          setTimeout(() => { if (gameState === STATE.PLAYING && enemies.length < 5) spawnEnemy(); }, 1800);
        }

        function updateLiveScorecard() {
          const rows = [{ name: 'YOU', k: kills, cls: 'text-teal-300 font-bold' }];
          if (currentMode === '5v5') {
            allies.forEach(a => rows.push({ name: a.callsign, k: botKillCounts[a.callsign] || 0, cls: 'text-emerald-300' }));
          }
          rows.sort((a, b) => b.k - a.k);
          let html = currentMode === '5v5'
            ? `<div class="flex justify-between border-b border-slate-700/70 pb-1 mb-1"><span class="text-emerald-300 font-bold">BLU ${blueKills}</span><span class="text-rose-400 font-bold">RED ${redKills}</span></div>`
            : `<div class="text-slate-400 border-b border-slate-700/70 pb-0.5 mb-1">TOP ACES</div>`;
          rows.slice(0, 4).forEach(r => {
            html += `<div class="flex justify-between"><span class="${r.cls}">${r.name}</span><span class="text-white">${r.k}</span></div>`;
          });
          if (html !== lastScorecardHtml) {
            lastScorecardHtml = html;
            document.getElementById('live-scorecard').innerHTML = html;
          }
        }

        function updateReticles() {
          hideAllReticles();
          lockTarget = null;
          let bestScreenDist = 0.25;
          const bossTgt = upgradeSystems.getMissileTarget();

          enemies.forEach((e, idx) => {
            if (idx >= reticlePool.length) return;
            const proj = e.mesh.position.clone().project(camera);
            if (proj.z >= 1) return;
            const sx = (proj.x * 0.5 + 0.5) * window.innerWidth;
            const sy = (-proj.y * 0.5 + 0.5) * window.innerHeight;
            const screenDist = Math.hypot(proj.x, proj.y);
            const isLocked = !bossTgt && screenDist < bestScreenDist && e.mesh.position.distanceTo(player.position) < 650;
            if (isLocked) { bestScreenDist = screenDist; lockTarget = e; }

            const slot = reticlePool[idx];
            slot.box.style.display = 'block';
            slot.box.style.left = `${sx}px`;
            slot.box.style.top = `${sy}px`;
            slot.box.className = `absolute w-10 h-10 sm:w-12 sm:h-12 -translate-x-1/2 -translate-y-1/2 border-2 rounded-sm pointer-events-none ${isLocked ? 'border-red-400 lock-active' : 'border-orange-400/75'}`;
            slot.lbl.className = `mono text-[8px] sm:text-[9px] text-center whitespace-nowrap -mt-5 font-bold ${isLocked ? 'text-red-300' : 'text-orange-200'}`;
            slot.lbl.textContent = `${e.callsign} ${Math.round(e.mesh.position.distanceTo(player.position))}m`;
          });

          // Show lock reticle directly on active boss target (Dam turbine or Carrier engine)
          if (bossTgt && upgradeSystems.getTargetWorldPos(bossTgt, _targetWorld)) {
            const proj = _targetWorld.clone().project(camera);
            if (proj.z < 1) {
              const slot = reticlePool[reticlePool.length - 1];
              slot.box.style.display = 'block';
              slot.box.style.left = `${(proj.x * 0.5 + 0.5) * window.innerWidth}px`;
              slot.box.style.top = `${(-proj.y * 0.5 + 0.5) * window.innerHeight}px`;
              slot.box.className = 'absolute w-12 h-12 -translate-x-1/2 -translate-y-1/2 border-2 rounded-sm pointer-events-none border-amber-300 lock-active';
              slot.lbl.className = 'mono text-[9px] text-center whitespace-nowrap -mt-5 font-bold text-amber-200';
              slot.lbl.textContent = `LOCK ${Math.round(_targetWorld.distanceTo(player.position))}m`;
            }
          }

          if (lockTarget) {
            const d = lockTarget.mesh.position.distanceTo(player.position);
            const leadPos = lockTarget.mesh.position.clone().add(new THREE.Vector3(0, 0, -lockTarget.speed * (d / 450)));
            const lp = leadPos.project(camera);
            if (lp.z < 1) {
              leadPipEl.style.display = 'block';
              leadPipEl.style.left = `${(lp.x * 0.5 + 0.5) * window.innerWidth}px`;
              leadPipEl.style.top = `${(-lp.y * 0.5 + 0.5) * window.innerHeight}px`;
            }
          }
          document.getElementById('hud-missile-type').textContent = (bossTgt || lockTarget) ? 'LOCK-ON' : 'AUTO';

          let dIdx = 0;
          for (const ep of enemyProjectiles) {
            if (ep.shooterIsAlly || ep.targetEnemy || dIdx >= diamondPool.length) continue;
            const proj = ep.mesh.position.clone().project(camera);
            if (proj.z >= 1) continue;
            const dm = diamondPool[dIdx++];
            dm.style.display = 'block';
            dm.style.left = `${(proj.x * 0.5 + 0.5) * window.innerWidth}px`;
            dm.style.top = `${(-proj.y * 0.5 + 0.5) * window.innerHeight}px`;
          }
        }

        // Start loop immediately & dismiss boot overlay smoothly
        requestAnimationFrame(animate);
        setTimeout(hideLoadingScreen, 260);
      }
    });
  