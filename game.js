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
    // 7. MODULAR EXPANSION SYSTEMS (Loaded from canyon-upgrades.js)
    // ============================================================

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
      refreshBestTimeLabel();
    }

    document.getElementById('open-options-btn').addEventListener('click', () => optionsDrawer.classList.add('open'));
    document.getElementById('close-options-btn').addEventListener('click', () => optionsDrawer.classList.remove('open'));
    document.querySelectorAll('.mode-btn').forEach(btn => btn.addEventListener('click', () => selectMode(btn.dataset.mode)));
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
    if (!window.CanyonStrikeUpgrades || typeof window.CanyonStrikeUpgrades.create !== 'function') {
      throw new Error('canyon-upgrades.js failed to load. Check that all 4 files are in the same folder.');
    }
    const upgradeSystems = window.CanyonStrikeUpgrades.create({
      THREE, scene, sunLight, hemiLight, skyUniforms, riverUniforms, rainPoints, WEATHER,
      sharedSphereGeo, FINISH_DAM_Z, getCanyonWallInnerX,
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
