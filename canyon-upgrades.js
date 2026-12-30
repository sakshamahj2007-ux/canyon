(function () {
  'use strict';

  window.CanyonStrikeUpgrades = {
    create: function (api) {
      const T = api.THREE;
      const scene = api.scene;
      const S = {
        dam: null, generators: [], turrets: [],
        carrier: null, drones: [],
        vents: [], slaloms: [], tanker: null,
        flak: [], pulses: [],
        weatherStage: 0, weatherFrom: null, weatherTo: null, weatherTime: 0,
        gustTimer: 0, gustX: 0, windX: 0,
        tankerNext: 24, tankerProgress: 0, tankerShown: false,
        damAwarded: false, carrierAwarded: false, blurTimer: 0,
        mode: 'finish', hud: null, lastBossMessage: 0
      };
      const v1 = new T.Vector3();
      const v2 = new T.Vector3();
      const v3 = new T.Vector3();

      function basic(color, extra) {
        return new T.MeshBasicMaterial(Object.assign({ color: color }, extra || {}));
      }
      function standard(color, extra) {
        return new T.MeshStandardMaterial(Object.assign({
          color: color, metalness: 0.58, roughness: 0.36
        }, extra || {}));
      }
      function mesh(parent, geometry, material, x, y, z) {
        const m = new T.Mesh(geometry, material);
        m.position.set(x || 0, y || 0, z || 0);
        parent.add(m);
        return m;
      }
      function addGlow(parent, color, x, y, z, scale) {
        const m = mesh(parent, new T.SphereGeometry(1, 12, 10),
          basic(color, { transparent: true, opacity: 0.25, blending: T.AdditiveBlending, depthWrite: false }),
          x, y, z);
        m.scale.setScalar(scale || 4);
        return m;
      }
      function dispose(obj) {
        if (obj) api.disposeDynamicObject(obj);
      }
      function banner(text, ms) {
        api.showBanner(api.bonusBanner, text, ms || 1900);
      }
      function damagePlayer(amount, reason) {
        const nextHull = api.getHull() - amount;
        api.setHull(nextHull);
        api.flashDamage();
        if (nextHull <= 0) {
          api.triggerGameOver(false, reason || 'AIRFRAME DESTROYED');
          return true;
        }
        return false;
      }
      function makeBossHud() {
        if (S.hud) return;
        const el = document.createElement('div');
        el.id = 'canyon-boss-hud';
        el.className = 'fixed top-[82px] left-1/2 -translate-x-1/2 z-[18] w-[min(420px,76vw)] rounded-xl border border-amber-300/50 bg-slate-950/88 px-3 py-2 text-center shadow-[0_0_28px_rgba(14,165,233,0.18)] backdrop-blur-md pointer-events-none hidden';
        el.innerHTML = '<div id="canyon-boss-title" class="mono text-[9px] tracking-[0.28em] text-amber-200 mb-1"></div><div class="h-2 rounded-full bg-slate-800 overflow-hidden"><div id="canyon-boss-health" class="h-full bg-gradient-to-r from-rose-500 via-amber-300 to-emerald-300 transition-[width] duration-150" style="width:100%"></div></div><div id="canyon-boss-detail" class="mono text-[9px] text-slate-300 mt-1"></div>';
        document.body.appendChild(el);
        S.hud = el;
      }
      function bossHud(title, fraction, detail, visible) {
        makeBossHud();
        S.hud.querySelector('#canyon-boss-title').textContent = title || '';
        S.hud.querySelector('#canyon-boss-health').style.width = Math.max(0, Math.min(100, fraction * 100)) + '%';
        S.hud.querySelector('#canyon-boss-detail').textContent = detail || '';
        S.hud.classList.toggle('hidden', !visible);
      }

      function buildDam() {
        const root = new T.Group();
        root.position.set(0, 78, -2570);

        const concrete = standard(0x77838a, { roughness: 0.94, metalness: 0.08 });
        const wallGeo = new T.PlaneGeometry(310, 154, 40, 24);
        const a = wallGeo.attributes.position;
        for (let i = 0; i < a.count; i++) {
          const x = a.getX(i);
          const y = a.getY(i);
          const curve = 19 * Math.pow(x / 155, 2) - 2.5 * Math.cos(y / 77 * Math.PI);
          a.setZ(i, curve);
        }
        wallGeo.computeVertexNormals();
        const wall = mesh(root, wallGeo, concrete, 0, 0, 0);
        wall.receiveShadow = true;
        wall.castShadow = true;

        const dark = standard(0x35434b, { roughness: 0.75, metalness: 0.28 });
        const seam = standard(0x26343b, { roughness: 0.76, metalness: 0.35 });
        for (let x = -145; x <= 145; x += 29) {
          const rib = mesh(root, new T.BoxGeometry(2.2, 150, 5), dark, x, 0, 8);
          rib.castShadow = true;
        }
        for (let y = -62; y <= 62; y += 31) {
          mesh(root, new T.BoxGeometry(300, 1.6, 4), seam, 0, y, 8);
        }
        mesh(root, new T.BoxGeometry(320, 5, 12), dark, 0, 77, 10);
        mesh(root, new T.BoxGeometry(320, 8, 15), dark, 0, -78, 10);

        const generatorXs = [-96, -32, 32, 96];
        const generatorYs = [-40, 40, -40, 40];
        for (let i = 0; i < 4; i++) {
          const g = new T.Group();
          mesh(g, new T.CylinderGeometry(10, 12, 11, 18).rotateX(Math.PI / 2), standard(0x23323b), 0, 0, 0);
          mesh(g, new T.TorusGeometry(9.6, 1.1, 12, 36), basic(0x22d3ee, {
            transparent: true, opacity: 0.95, blending: T.AdditiveBlending
          }), 0, 0, 3.5);
          const coreMat = basic(0x67e8f9, { transparent: true, opacity: 0.92, blending: T.AdditiveBlending });
          const core = mesh(g, new T.SphereGeometry(4.2, 18, 14), coreMat, 0, 0, 4.4);
          const genLight = new T.PointLight(0x22d3ee, 2.25, 92, 2);
          genLight.position.set(0, 0, 6);
          g.add(genLight);
          const blades = new T.Group();
          for (let k = 0; k < 4; k++) {
            const blade = mesh(blades, new T.BoxGeometry(1.5, 7.7, 0.7), standard(0xcbd5e1, { metalness: 0.86, roughness: 0.2 }), 0, 5.1, 0);
            blade.rotation.z = k * Math.PI / 2;
          }
          g.add(blades);
          g.position.set(generatorXs[i], generatorYs[i], 13);
          root.add(g);
          S.generators.push({ mesh: g, core: core, coreMat: coreMat, blades: blades, hp: 190, maxHp: 190, alive: true });
        }

        const turretRail = standard(0x1f2937, { metalness: 0.82, roughness: 0.28 });
        const barrelMat = standard(0x64748b, { metalness: 0.9, roughness: 0.22 });
        for (let i = 0; i < 2; i++) {
          const y = i === 0 ? -61 : 61;
          mesh(root, new T.BoxGeometry(292, 2.4, 4), turretRail, 0, y, 22);
          const turret = new T.Group();
          mesh(turret, new T.BoxGeometry(12, 6.5, 10), standard(0x26343c, { metalness: 0.82 }), 0, 0, 0);
          mesh(turret, new T.CylinderGeometry(1.0, 1.1, 14, 12).rotateX(Math.PI / 2), barrelMat, 0, 0, -9);
          mesh(turret, new T.SphereGeometry(2.2, 12, 10), basic(0xff4d6d), 0, 3.4, -3);
          addGlow(turret, 0xff334f, 0, 3.4, -3, 4);
          turret.position.set(i === 0 ? -95 : 95, y, 23);
          root.add(turret);
          S.turrets.push({ mesh: turret, phase: i * Math.PI, fire: 1.4 + i * 0.7, railY: y });
        }

        scene.add(root);
        S.dam = { mesh: root, wall: wall, z: root.position.z, complete: false };
      }

      function buildCarrier() {
        const root = new T.Group();
        const hull = standard(0x53616d, { metalness: 0.82, roughness: 0.28 });
        const hullBody = mesh(root, new T.SphereGeometry(1, 36, 24), hull, 0, 0, 0);
        hullBody.scale.set(18, 8.5, 39);
        mesh(root, new T.BoxGeometry(14, 4, 47), standard(0x1e293b, { metalness: 0.92 }), 0, -7, 2);
        mesh(root, new T.BoxGeometry(54, 2, 13), standard(0x384653, { metalness: 0.76 }), 0, -2, 7);
        mesh(root, new T.BoxGeometry(13, 6.5, 13), standard(0x9ca3af, { metalness: 0.76 }), 0, 9, -9);
        for (let i = -2; i <= 2; i++) {
          const window = mesh(root, new T.BoxGeometry(2.7, 1.2, 0.65), basic(0x7dd3fc), i * 2.6, 9, -15.7);
          addGlow(root, 0x38bdf8, i * 2.6, 9, -16, 1.4);
        }
        mesh(root, new T.BoxGeometry(66, 1.8, 11), standard(0x344653, { metalness: 0.72 }), 0, -2.2, 8);
        mesh(root, new T.BoxGeometry(28, 1.5, 7), standard(0x344653), 0, 0, 35);
        const engines = [];
        for (let i = 0; i < 2; i++) {
          const eng = new T.Group();
          mesh(eng, new T.CylinderGeometry(3.4, 4.1, 15, 18).rotateX(Math.PI / 2), standard(0x202b34, { metalness: 0.9, roughness: 0.22 }), 0, 0, 0);
          const ring = mesh(eng, new T.TorusGeometry(3.6, 0.6, 10, 28), basic(0x38bdf8, { transparent: true, opacity: 0.95, blending: T.AdditiveBlending }), 0, 0, 7);
          const plume = mesh(eng, new T.ConeGeometry(3.2, 11, 16, 1, true).rotateX(Math.PI / 2), basic(0x38bdf8, { transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false }), 0, 0, 13);
          const engineLight = new T.PointLight(0x38bdf8, 2.2, 88, 2);
          engineLight.position.set(0, 0, 5);
          eng.add(engineLight);
          eng.position.set(i === 0 ? -20 : 20, -1.6, 9);
          root.add(eng);
          engines.push({ mesh: eng, ring: ring, plume: plume, hp: 260, maxHp: 260, alive: true });
        }
        for (let i = -1; i <= 1; i += 2) {
          const gun = new T.Group();
          mesh(gun, new T.SphereGeometry(2.5, 14, 10), standard(0x17212b, { metalness: 0.9 }), 0, 0, 0);
          mesh(gun, new T.CylinderGeometry(0.65, 0.75, 8, 10).rotateX(Math.PI / 2), standard(0xf59e0b), 0, 0, -4.5);
          gun.position.set(i * 7, -8, -7);
          root.add(gun);
        }
        root.visible = false;
        scene.add(root);
        S.carrier = { mesh: root, hull: 760, maxHull: 760, engines: engines, fire: 2, spawned: false };

        for (let i = 0; i < 4; i++) {
          const drone = new T.Group();
          mesh(drone, new T.DodecahedronGeometry(2.8, 1), standard(0x263544, { metalness: 0.72, roughness: 0.3 }), 0, 0, 0);
          mesh(drone, new T.BoxGeometry(10, 0.7, 2.5), standard(0x53616d), 0, 0, 0);
          mesh(drone, new T.SphereGeometry(1.1, 12, 8), basic(0xfb7185), 0, 0.1, -2.2);
          addGlow(drone, 0xfb7185, 0, 0.1, -2.2, 3);
          drone.visible = false;
          scene.add(drone);
          S.drones.push({ mesh: drone, hp: 115, maxHp: 115, phase: i * Math.PI / 2, alive: true });
        }
      }

      function buildFlak(origin, target, speed, color) {
        const root = new T.Group();
        mesh(root, new T.SphereGeometry(1.2, 12, 9), basic(color || 0xff9f43), 0, 0, 0);
        const glow = mesh(root, new T.SphereGeometry(2.8, 10, 8), basic(color || 0xff9f43, {
          transparent: true, opacity: 0.24, blending: T.AdditiveBlending, depthWrite: false
        }), 0, 0, 0);
        root.position.copy(origin);
        scene.add(root);
        const dir = target.clone().sub(origin).normalize();
        S.flak.push({ mesh: root, vel: dir.multiplyScalar(speed || 122), life: 4.5, phase: 0 });
      }

      function buildVent(x, z) {
        const root = new T.Group();
        const rim = mesh(root, new T.TorusGeometry(7, 1.1, 12, 28), standard(0x64748b, { metalness: 0.68 }), 0, 1.1, 0);
        rim.rotation.x = Math.PI / 2;
        const plumeMat = basic(0xe0f2fe, { transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false });
        const plume = mesh(root, new T.ConeGeometry(10, 58, 20, 2, true), plumeMat, 0, 29, 0);
        const innerMat = basic(0x7dd3fc, { transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false });
        const inner = mesh(root, new T.CylinderGeometry(2.5, 5, 44, 14, 2, true), innerMat, 0, 22, 0);
        for (let i = 0; i < 4; i++) {
          const puff = mesh(root, new T.SphereGeometry(3.6, 10, 8), basic(0xe0f2fe, {
            transparent: true, opacity: 0.18, depthWrite: false
          }), Math.cos(i * Math.PI / 2) * 5, 42 + i * 2, Math.sin(i * Math.PI / 2) * 5);
          puff.scale.set(1.2, 2.2, 1.2);
        }
        root.position.set(x, 0, z);
        scene.add(root);
        S.vents.push({ mesh: root, plume: plume, plumeMat: plumeMat, innerMat: innerMat, phase: Math.random() * 7, cooldown: 0 });
      }

      function buildSlalom(z, idx) {
        const root = new T.Group();
        root.position.z = z;
        const island = mesh(root, new T.DodecahedronGeometry(1, 2), standard(0x59636a, { roughness: 0.94, metalness: 0.12 }), 0, 54, -58);
        island.scale.set(28, 61, 35);
        const crown = mesh(root, new T.DodecahedronGeometry(1, 1), standard(0x244b3a, { roughness: 0.98 }), 3, 103, -59);
        crown.scale.set(23, 8, 24);
        const rings = [];
        const ringMatLeft = basic(0x2dd4bf, { transparent: true, opacity: 0.95, blending: T.AdditiveBlending });
        for (let i = 0; i < 2; i++) {
          const r = mesh(root, new T.TorusGeometry(8.5, 1.0, 12, 36), ringMatLeft, -61, 49, -24 - i * 65);
          rings.push({ mesh: r, route: 'left', passed: false });
          addGlow(root, 0x2dd4bf, -61, 49, -24 - i * 65, 5);
        }
        const safeRing = mesh(root, new T.TorusGeometry(10.5, 0.9, 12, 36), basic(0xfacc15, {
          transparent: true, opacity: 0.82, blending: T.AdditiveBlending
        }), 67, 52, -66);
        rings.push({ mesh: safeRing, route: 'right', passed: false });

        const laserMat = basic(0xfb4567, { transparent: true, opacity: 0.84, blending: T.AdditiveBlending });
        const lasers = [];
        for (let i = 0; i < 2; i++) {
          const laser = mesh(root, new T.BoxGeometry(2.4, 54, 2.4), laserMat, i === 0 ? -88 : -35, 50, -88);
          addGlow(root, 0xfb4567, i === 0 ? -88 : -35, 50, -88, 4.2);
          lasers.push({ mesh: laser, cooldown: 0 });
        }
        // A transverse energy beam makes the inside line a genuine high-skill route.
        const crossBeam = mesh(root, new T.BoxGeometry(58, 2.4, 2.4), laserMat, -61, 49, -122);
        addGlow(root, 0xfb4567, -61, 49, -122, 4.8);
        lasers.push({ mesh: crossBeam, cooldown: 0, beam: true });
        // Small warning beacons make the route readable at speed.
        for (const x of [-101, -22, 42, 91]) {
          const beacon = mesh(root, new T.CylinderGeometry(0.55, 0.55, 5, 8), basic(0xfde68a), x, 4, -72);
          addGlow(root, 0xfbbf24, x, 7, -72, 2.4);
        }
        scene.add(root);
        S.slaloms.push({ mesh: root, rings: rings, lasers: lasers, flakTimer: 1.4 + idx, idx: idx, announced: false });
      }

      function buildTanker() {
        const root = new T.Group();
        const bodyMat = standard(0x527d60, { metalness: 0.62, roughness: 0.36 });
        const body = mesh(root, new T.CylinderGeometry(3.0, 3.4, 31, 20).rotateX(Math.PI / 2), bodyMat, 0, 0, 0);
        mesh(root, new T.ConeGeometry(3.1, 9, 18).rotateX(-Math.PI / 2), standard(0x94a3b8, { metalness: 0.72 }), 0, 0, -19);
        mesh(root, new T.BoxGeometry(48, 1.3, 8), standard(0x68836e), 0, -0.5, 2);
        mesh(root, new T.BoxGeometry(14, 1, 7), standard(0x68836e), 0, 2.7, 11);
        mesh(root, new T.BoxGeometry(2, 8, 4), standard(0x68836e), 0, 3.4, 11);
        for (const x of [-1, 1]) {
          mesh(root, new T.CylinderGeometry(1.8, 1.8, 8, 14).rotateX(Math.PI / 2), standard(0x1f2937, { metalness: 0.85 }), x * 10, -1, 7);
          const lamp = mesh(root, new T.SphereGeometry(1.4, 12, 9), basic(0x4ade80), x * 21, 0, 1);
          addGlow(root, 0x4ade80, x * 21, 0, 1, 5);
        }
        addGlow(root, 0x4ade80, 0, 1, -21, 5);
        const tankerBeacon = new T.PointLight(0x4ade80, 2.0, 90, 2);
        tankerBeacon.position.set(0, 1, -12);
        root.add(tankerBeacon);
        scene.add(root);
        root.visible = false;
        S.tanker = { mesh: root, active: false, life: 18, progress: 0, phase: 0, startElapsed: 0 };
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
        for (const root of roots) dispose(root);
        S.dam = null; S.generators = []; S.turrets = [];
        S.carrier = null; S.drones = []; S.vents = []; S.slaloms = [];
        S.tanker = null; S.flak = []; S.pulses = [];
        if (S.hud) S.hud.classList.add('hidden');
      }

      function reset() {
        clear();
        S.mode = api.getMode();
        S.weatherStage = api.getWeatherKey() === 'mist' ? 0 : 3;
        S.weatherFrom = null; S.weatherTo = null; S.weatherTime = 0;
        S.gustTimer = 0; S.gustX = 0; S.windX = 0;
        S.tankerNext = 24; S.tankerProgress = 0; S.tankerShown = false;
        S.damAwarded = false; S.carrierAwarded = false; S.blurTimer = 0;
        if (S.mode === 'finish') buildDam();
        if (S.mode === 'endless' || S.mode === '5v5') buildCarrier();
        const p = api.getPlayer();
        for (let i = 0; i < 6; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          buildVent(side * (48 + (i % 3) * 12), p.position.z - 240 - i * 310);
        }
        buildSlalom(p.position.z - 460, 0);
        buildSlalom(p.position.z - 1320, 1);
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
          fog: scene.fog.color.clone(),
          sun: api.sunLight.color.clone(),
          ambient: api.hemiLight.color.clone(),
          deep: api.riverUniforms.uDeepColor.value.clone(),
          shallow: api.riverUniforms.uShallowColor.value.clone(),
          riverSky: api.riverUniforms.uSkyColor.value.clone(),
          density: scene.fog.density,
          sunDir: api.skyUniforms.uSunDir.value.clone()
        };
        S.weatherTo = target;
        S.weatherTime = 0;
        api.setWeatherKey(key);
        if (key === 'storm') api.rainPoints.visible = true;
        banner(key === 'dusk' ? 'ATMOSPHERIC FRONT • DUSK' : 'THUNDERHEAD ARRIVING • CROSSWINDS', 2500);
      }

      function updateWeather(dt, elapsed) {
        if (S.weatherStage === 0 && elapsed >= 9) {
          S.weatherStage = 1;
          transitionWeather('dusk');
        } else if (S.weatherStage === 1 && elapsed >= 22) {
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
        scene.background.copy(a.skyMid).lerp(new T.Color(b.skyMid), t);
        scene.fog.color.copy(a.fog).lerp(new T.Color(b.fog), t);
        scene.fog.density = T.MathUtils.lerp(a.density, b.fogDensity, t);
        api.sunLight.color.copy(a.sun).lerp(new T.Color(b.sun), t);
        api.hemiLight.color.copy(a.ambient).lerp(new T.Color(b.amb), t);
        api.riverUniforms.uDeepColor.value.copy(a.deep).lerp(new T.Color(b.riverDeep), t);
        api.riverUniforms.uShallowColor.value.copy(a.shallow).lerp(new T.Color(b.riverShallow), t);
        api.riverUniforms.uSkyColor.value.copy(a.riverSky).lerp(new T.Color(b.horizon), t);
        api.skyUniforms.uSunColor.value.copy(a.sun).lerp(new T.Color(b.sun), t);
        api.skyUniforms.uSunDir.value.copy(a.sunDir).lerp(b.sunDir, t).normalize();
        api.skyUniforms.uStars.value = T.MathUtils.lerp(api.skyUniforms.uStars.value, b.stars, t);
        if (t >= 1) {
          S.weatherFrom = null;
          S.weatherTo = null;
          if (api.getWeatherKey() !== 'storm') api.rainPoints.visible = false;
        }
      }

      function pulseEMP(reason) {
        if (!api.isPlaying()) return;
        const player = api.getPlayer();
        const ring = new T.Mesh(new T.TorusGeometry(1, 0.14, 12, 64),
          basic(0x67e8f9, { transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false }));
        ring.position.copy(player.position);
        ring.quaternion.copy(player.quaternion);
        scene.add(ring);
        S.pulses.push({ mesh: ring, life: 1.0, maxLife: 1.0 });
        let cleared = 0;
        for (let i = S.flak.length - 1; i >= 0; i--) {
          if (S.flak[i].mesh.position.distanceTo(player.position) < 145) {
            dispose(S.flak[i].mesh);
            S.flak.splice(i, 1);
            cleared++;
          }
        }
        for (const missile of api.getEnemyProjectiles()) {
          if (missile.shooterIsAlly || missile.spoofed) continue;
          if (missile.mesh.position.distanceTo(player.position) < 145) {
            missile.spoofed = true;
            missile.vel.multiplyScalar(0.12);
            missile.life = Math.min(missile.life, 1.0);
            cleared++;
          }
        }
        banner('EMP SHOCKWAVE • ' + (cleared ? cleared + ' THREATS DISRUPTED' : reason === 'gate' ? 'GATE PULSE RELEASED' : 'MISSILE SEEKERS STALLED'), 2000);
      }

      function hitGenerator(g, damage) {
        if (!g.alive) return;
        g.hp -= damage;
        if (g.hp <= 0) {
          g.hp = 0; g.alive = false; g.mesh.visible = false;
          const p = g.mesh.getWorldPosition(v1).clone();
          api.spawnExplosion(p, true);
          api.bumpCombo(1050);
          banner('TURBINE DISABLED • ' + S.generators.filter(x => !x.alive).length + '/4');
        }
      }
      function hitCarrierEngine(e, damage) {
        if (!e.alive) return;
        e.hp -= damage;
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
              if (!g.alive) continue;
              if (b.mesh.position.distanceTo(g.mesh.getWorldPosition(v1)) < 13) {
                hitGenerator(g, 38); hit = true; break;
              }
            }
            if (hit) { dispose(b.mesh); bullets.splice(i, 1); }
          }
          const missiles = api.getPlayerMissiles();
          for (let i = missiles.length - 1; i >= 0; i--) {
            const m = missiles[i];
            let hit = false;
            for (const g of S.generators) {
              if (g.alive && m.mesh.position.distanceTo(g.mesh.getWorldPosition(v1)) < 15) {
                hitGenerator(g, 105); hit = true; break;
              }
            }
            if (hit) { dispose(m.mesh); missiles.splice(i, 1); }
          }
          if (S.generators.every(g => !g.alive)) {
            S.dam.complete = true;
            S.dam.wall.visible = false;
            S.dam.mesh.children.forEach(c => {
              if (c !== S.dam.wall) c.visible = false;
            });
            S.damAwarded = true;
            api.bumpCombo(5000);
            banner('HYDRO-DAM DESTROYED • EXTRACTION CORRIDOR OPEN', 3400);
          }
        }

        if (!S.carrier || S.carrierAwarded || !S.carrier.spawned) return;
        const bullets = api.getPlayerBullets();
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i];
          let hit = false;
          for (const e of S.carrier.engines) {
            if (e.alive && b.mesh.position.distanceTo(e.mesh.getWorldPosition(v1)) < 11) {
              hitCarrierEngine(e, 38); hit = true; break;
            }
          }
          if (!hit && b.mesh.position.distanceTo(S.carrier.mesh.position) < 20) {
            S.carrier.hull -= 34; hit = true;
          }
          for (const d of S.drones) {
            if (!hit && d.alive && b.mesh.position.distanceTo(d.mesh.position) < 7) {
              d.hp -= 38; hit = true;
              if (d.hp <= 0) {
                d.alive = false; d.mesh.visible = false;
                api.spawnExplosion(d.mesh.position.clone(), false);
                api.bumpCombo(500);
                banner('ESCORT DRONE DESTROYED');
              }
            }
          }
          if (hit) { dispose(b.mesh); bullets.splice(i, 1); }
        }
        const missiles = api.getPlayerMissiles();
        for (let i = missiles.length - 1; i >= 0; i--) {
          const m = missiles[i];
          let hit = false;
          for (const e of S.carrier.engines) {
            if (e.alive && m.mesh.position.distanceTo(e.mesh.getWorldPosition(v1)) < 14) {
              hitCarrierEngine(e, 118); hit = true; break;
            }
          }
          if (!hit && m.mesh.position.distanceTo(S.carrier.mesh.position) < 25) {
            S.carrier.hull -= 135; hit = true;
          }
          for (const d of S.drones) {
            if (!hit && d.alive && m.mesh.position.distanceTo(d.mesh.position) < 9) {
              d.hp -= 120; hit = true;
              if (d.hp <= 0) {
                d.alive = false; d.mesh.visible = false;
                api.spawnExplosion(d.mesh.position.clone(), false);
                api.bumpCombo(500);
              }
            }
          }
          if (hit) { dispose(m.mesh); missiles.splice(i, 1); }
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

      function updateDam(dt, elapsed, player) {
        if (!S.dam || S.dam.complete) return;
        const alive = S.generators.filter(g => g.alive).length;
        // The dam stops the aircraft at a safe firing distance until all four turbines are destroyed.
        if (player.position.z < S.dam.z + 72) {
          player.position.z = S.dam.z + 72;
          if (api.getHull() > 1 && Math.random() < dt * 0.7) {
            api.setHull(Math.max(1, api.getHull() - 0.8));
            api.flashDamage();
          }
        }
        for (let i = 0; i < S.generators.length; i++) {
          const g = S.generators[i];
          if (!g.alive) continue;
          const pulse = 0.82 + Math.sin(elapsed * 5.3 + i * 1.7) * 0.16;
          g.core.scale.setScalar(pulse);
          g.coreMat.opacity = 0.7 + pulse * 0.25;
          g.blades.rotation.z += dt * (i % 2 ? -1.8 : 1.8);
        }
        for (const t of S.turrets) {
          t.mesh.position.x = Math.sin(elapsed * 0.9 + t.phase) * 115;
          t.mesh.lookAt(player.position);
          t.fire -= dt;
          if (t.fire <= 0 && Math.abs(player.position.z - S.dam.z) < 560) {
            t.fire = 1.45 + Math.random() * 0.8;
            const origin = t.mesh.getWorldPosition(v1).clone();
            origin.z -= 8;
            buildFlak(origin, player.position.clone(), 132, 0xff667f);
          }
        }
      }

      function updateCarrier(dt, elapsed, player) {
        if (!S.carrier || S.carrierAwarded) return;
        const c = S.carrier;
        if (elapsed < 12) return;
        if (!c.spawned) {
          c.spawned = true;
          banner('AWACS: ARMORED CARRIER INBOUND • DESTROY THE ENGINES', 3000);
          S.drones.forEach(d => { if (d.alive) d.mesh.visible = true; });
        }
        const root = c.mesh;
        root.visible = true;
        root.position.set(
          player.position.x + Math.sin(elapsed * 0.2) * 27,
          137 + Math.sin(elapsed * 0.67) * 6,
          player.position.z - 275
        );
        root.rotation.set(Math.sin(elapsed * 0.32) * 0.025, Math.sin(elapsed * 0.17) * 0.12, Math.sin(elapsed * 0.23) * 0.045);
        root.updateMatrixWorld(true);
        c.fire -= dt;
        const enginesLeft = c.engines.filter(e => e.alive).length;
        if (c.fire <= 0 && enginesLeft > 0) {
          c.fire = enginesLeft === 1 ? 3.7 : 2.35;
          const from = root.position.clone().add(new T.Vector3(0, -9, -4));
          for (let i = -1; i <= 1; i++) {
            const target = player.position.clone().add(new T.Vector3(i * 19, (Math.random() - 0.5) * 18, 0));
            buildFlak(from.clone().add(new T.Vector3(i * 6, 0, 0)), target, 108, 0xffb15a);
          }
        }
        for (const e of c.engines) {
          if (e.alive) {
            e.plume.scale.setScalar(0.85 + Math.sin(elapsed * 11) * 0.12);
            e.ring.rotation.z += dt * 1.7;
          }
        }
        for (let i = 0; i < S.drones.length; i++) {
          const d = S.drones[i];
          if (!d.alive) continue;
          d.phase += dt * 0.95;
          d.mesh.position.set(
            root.position.x + Math.cos(d.phase) * 49,
            root.position.y + Math.sin(d.phase * 1.35) * 13,
            root.position.z + Math.sin(d.phase) * 53
          );
          d.mesh.rotation.y = -d.phase;
          d.mesh.rotation.z = Math.cos(d.phase) * 0.14;
        }
      }

      function updateFlak(dt, player) {
        for (let i = S.flak.length - 1; i >= 0; i--) {
          const f = S.flak[i];
          f.life -= dt;
          f.phase += dt * 11;
          f.mesh.position.addScaledVector(f.vel, dt);
          f.mesh.rotation.z += dt * 4;
          f.mesh.scale.setScalar(0.9 + Math.sin(f.phase) * 0.12);
          if (f.mesh.position.distanceTo(player.position) < 6.8) {
            damagePlayer(api.getDiff().enemyDamage * 0.75, 'ANTI-AIR FLAK');
            api.spawnExplosion(f.mesh.position.clone(), false);
            banner('ANTI-AIR FLAK IMPACT');
            dispose(f.mesh); S.flak.splice(i, 1);
            if (api.getHull() <= 0) api.triggerGameOver(false, 'ANTI-AIR FLAK');
            continue;
          }
          if (f.life <= 0 || f.mesh.position.distanceTo(player.position) > 950) {
            dispose(f.mesh); S.flak.splice(i, 1);
          }
        }
      }

      function updatePulses(dt) {
        for (let i = S.pulses.length - 1; i >= 0; i--) {
          const p = S.pulses[i];
          p.life -= dt;
          const t = 1 - p.life / p.maxLife;
          p.mesh.scale.setScalar(2.5 + t * 125);
          p.mesh.material.opacity = Math.max(0, 0.92 * (1 - t));
          if (p.life <= 0) {
            dispose(p.mesh);
            S.pulses.splice(i, 1);
          }
        }
      }

      function updateVents(dt, player, elapsed) {
        for (const v of S.vents) {
          v.phase += dt * 2.8;
          v.plume.scale.set(0.92 + Math.sin(v.phase) * 0.08, 0.85 + Math.sin(v.phase * 0.7) * 0.2, 0.92 + Math.sin(v.phase) * 0.08);
          v.plumeMat.opacity = 0.14 + (Math.sin(v.phase) + 1) * 0.055;
          v.innerMat.opacity = 0.14 + (Math.sin(v.phase * 1.4) + 1) * 0.06;
          v.cooldown = Math.max(0, v.cooldown - dt);
          if (Math.abs(player.position.x - v.mesh.position.x) < 17 &&
              Math.abs(player.position.z - v.mesh.position.z) < 17 &&
              player.position.y < 142 && v.cooldown <= 0) {
            player.position.y = Math.min(165, player.position.y + 22);
            v.cooldown = 6;
            S.blurTimer = 0.9;
            const canopy = document.getElementById('cockpit-overlay');
            if (canopy) canopy.style.filter = 'blur(2.5px)';
            banner('THERMAL UPDRAFT • ALTITUDE +22M');
            for (let i = 0; i < 9; i++) {
              const p = player.position.clone().add(new T.Vector3((Math.random() - 0.5) * 12, Math.random() * 8, (Math.random() - 0.5) * 12));
              api.spawnParticle(p, 0xe0f2fe, 1.1 + Math.random(), 0.7);
            }
          }
          if (v.mesh.position.z > player.position.z + 135) {
            v.mesh.position.z = player.position.z - 1600 - Math.random() * 450;
            v.mesh.position.x = (Math.random() < 0.5 ? -1 : 1) * (44 + Math.random() * 28);
            v.cooldown = 0;
          }
        }
        if (S.blurTimer > 0) {
          S.blurTimer -= dt;
          if (S.blurTimer <= 0) {
            const canopy = document.getElementById('cockpit-overlay');
            if (canopy) canopy.style.filter = 'none';
          }
        }
      }

      function updateSlaloms(dt, player) {
        for (const q of S.slaloms) {
          if (q.mesh.position.z > player.position.z + 175) {
            q.mesh.position.z = player.position.z - 1600 - Math.random() * 240;
            q.rings.forEach(r => { r.passed = false; });
            q.lasers.forEach(l => { l.cooldown = 0; });
            q.flakTimer = 1.2;
            q.announced = false;
          }
          const approachDistance = player.position.z - q.mesh.position.z;
          if (!q.announced && approachDistance < 360 && approachDistance > 0) {
            q.announced = true;
            banner('SLALOM AHEAD • LEFT: DOUBLE NITRO / RIGHT: WIDE AA', 2600);
          }
          const islandWorld = q.mesh.localToWorld(v1.set(0, 54, -58));
          if (Math.abs(player.position.z - islandWorld.z) < 27 &&
              Math.abs(player.position.x - islandWorld.x) < 31 && player.position.y < 122) {
            player.position.x += player.position.x < 0 ? -21 : 21;
            damagePlayer(17, 'MONOLITH COLLISION');
            banner('MONOLITH CLOSE PASS • BREAK LEFT OR RIGHT');
          }
          for (const r of q.rings) {
            if (r.passed) continue;
            const p = r.mesh.getWorldPosition(v2);
            if (player.position.distanceTo(p) < 12.5) {
              r.passed = true;
              api.setNitro(Math.min(100, api.getNitro() + (r.route === 'left' ? 28 : 15)));
              api.setDoubleSpeedTimer(Math.max(api.getDoubleSpeedTimer(), r.route === 'left' ? 4.4 : 2.2));
              api.bumpCombo(r.route === 'left' ? 700 : 350);
              api.sfx.playBonus();
              banner(r.route === 'left' ? 'HIGH-RISK SLALOM • DOUBLE NITRO' : 'SAFE ROUTE • SPEED BOOST');
            }
          }
          for (const l of q.lasers) {
            l.cooldown = Math.max(0, l.cooldown - dt);
            const p = l.mesh.getWorldPosition(v2);
            const laneWidth = l.beam ? 31 : 7;
            if (l.cooldown <= 0 && Math.abs(player.position.z - p.z) < 8 &&
                Math.abs(player.position.x - p.x) < laneWidth && Math.abs(player.position.y - p.y) < 30) {
              l.cooldown = 1.5;
              damagePlayer(13, 'SLALOM LASER STRIKE');
              banner('LASER BARRIER HIT');
            }
          }
          // The right-hand path is wide, but exposed to intermittent anti-air bursts.
          if (player.position.x > 31 && Math.abs(player.position.z - q.mesh.position.z) < 210) {
            q.flakTimer -= dt;
            if (q.flakTimer <= 0) {
              q.flakTimer = 2.2 + Math.random() * 1.4;
              buildFlak(new T.Vector3(91, 75, q.mesh.position.z - 120), player.position.clone(), 100, 0xfbbf24);
            }
          }
        }
      }

      function updateTanker(dt, player, elapsed) {
        if (!S.tanker) return;
        const t = S.tanker;
        if (!t.active && elapsed >= S.tankerNext) {
          t.active = true; t.life = 19; t.progress = 0; t.phase = elapsed * 0.42;
          t.startElapsed = elapsed;
          t.mesh.visible = true;
          t.baseX = player.position.x + 18;
          t.baseY = player.position.y + 14;
          t.mesh.position.set(t.baseX, t.baseY, player.position.z - 48);
          S.tankerShown = false;
          banner('RESCUE TANKER INBOUND • FORM UP BEHIND IT', 2600);
        }
        if (!t.active) return;
        t.life -= dt;
        // Match cruise speed while making small independent course corrections.
        t.mesh.position.z -= api.getSpeed() * dt;
        t.mesh.position.x = t.baseX + Math.sin(elapsed * 0.62 + t.phase) * 8;
        t.mesh.position.y = T.MathUtils.clamp(t.baseY + Math.sin(elapsed * 0.9) * 2.2, 25, 154);
        t.mesh.rotation.z = Math.cos(elapsed * 0.62 + t.phase) * 0.035;
        const dx = Math.abs(player.position.x - t.mesh.position.x);
        const dy = Math.abs(player.position.y - t.mesh.position.y);
        const dz = t.mesh.position.z - player.position.z;
        const inFormation = dx < 14 && dy < 12 && dz < -24 && dz > -67;
        if (inFormation) {
          t.progress += dt;
          if (!S.tankerShown) {
            S.tankerShown = true;
            banner('REFUEL FORMATION • HOLD CLOSE FOR 4 SECONDS', 2200);
          }
        } else {
          t.progress = Math.max(0, t.progress - dt * 0.65);
        }
        if (t.progress >= 4) {
          t.active = false;
          t.mesh.visible = false;
          S.tankerNext = elapsed + 52;
          api.setHull(api.getMaxHull());
          api.setMissiles(api.getMissiles() + 4);
          api.setFlares(api.getFlares() + 2);
          api.setNitro(100);
          api.sfx.playBonus();
          banner('RESCUE REFUEL COMPLETE • HULL / MISSILES / NITRO RESTORED', 3400);
        } else if (t.life <= 0) {
          t.active = false;
          t.mesh.visible = false;
          S.tankerNext = elapsed + 38;
          banner('TANKER BREAKING OFF • RE-FORM ON NEXT PASS', 2200);
        }
      }

      function update(dt) {
        const player = api.getPlayer();
        if (!player || !api.isPlaying()) return;
        const elapsed = api.getElapsed();

        updateWeather(dt, elapsed);
        const weather = api.getWeatherKey();
        const storm = weather === 'storm';
        const windStrength = storm ? 18 : weather === 'dusk' ? 8 : 3;
        S.gustTimer -= dt;
        if (S.gustTimer <= 0) {
          S.gustTimer = storm ? 1.8 + Math.random() * 2.2 : 4 + Math.random() * 3;
          S.gustX = (Math.random() - 0.5) * (storm ? 34 : 12);
        }
        const windTarget = Math.sin(elapsed * (storm ? 1.45 : 0.56)) * windStrength + S.gustX;
        S.windX = T.MathUtils.lerp(S.windX, windTarget, Math.min(1, dt * 1.9));
        player.position.x = T.MathUtils.clamp(player.position.x + S.windX * dt, -132, 132);
        if (storm) player.rotation.z += S.windX * 0.00075;

        updateDam(dt, elapsed, player);
        updateCarrier(dt, elapsed, player);
        updateVents(dt, player, elapsed);
        updateSlaloms(dt, player);
        updateTanker(dt, player, elapsed);
        processPlayerWeapons();
        updateFlak(dt, player);
        updatePulses(dt);

        if (S.dam && !S.dam.complete) {
          const remaining = S.dam.z - player.position.z;
          const alive = S.generators.filter(g => g.alive).length;
          bossHud('CANYON HYDRO-DAM', alive / 4, alive + ' / 4 TURBINE GENERATORS ONLINE', remaining < 600 && remaining > -170);
        } else if (S.carrier && S.carrier.spawned && !S.carrierAwarded) {
          const engines = S.carrier.engines.filter(e => e.alive).length;
          const fraction = (S.carrier.hull / S.carrier.maxHull) * 0.68 + (engines / 2) * 0.32;
          bossHud('ARMORED CARRIER', fraction,
            'HULL ' + Math.max(0, Math.round(S.carrier.hull)) + ' • ENGINES ' + engines + '/2 • ESCORTS ' + S.drones.filter(d => d.alive).length + '/4', true);
        } else {
          bossHud('', 0, '', false);
        }
      }

      function getMissileTarget() {
        const player = api.getPlayer();
        if (S.dam && !S.dam.complete && Math.abs(player.position.z - S.dam.z) < 850) {
          let best = null;
          let bestDistance = Infinity;
          for (const g of S.generators) {
            if (!g.alive) continue;
            const d = player.position.distanceTo(g.mesh.getWorldPosition(v1));
            if (d < bestDistance) { bestDistance = d; best = g; }
          }
          if (best) return best;
        }
        if (S.carrier && S.carrier.spawned && !S.carrierAwarded) {
          for (const e of S.carrier.engines) if (e.alive) return e;
          return S.carrier;
        }
        return null;
      }

      function getTargetMesh(target) {
        if (!target) return null;
        if (S.generators.includes(target)) return target.alive ? target.mesh : null;
        if (S.carrier && target === S.carrier) return S.carrierAwarded ? null : S.carrier.mesh;
        if (S.carrier && S.carrier.engines.includes(target)) return target.alive ? target.mesh : null;
        if (S.drones.includes(target)) return target.alive ? target.mesh : null;
        return null;
      }

      function stop() {
        if (S.hud) S.hud.classList.add('hidden');
        const canopy = document.getElementById('cockpit-overlay');
        if (canopy) canopy.style.filter = 'none';
      }

      return {
        reset: reset, update: update, pulseEMP: pulseEMP, stop: stop,
        getMissileTarget: getMissileTarget, getTargetMesh: getTargetMesh
      };
    }
  };
})();