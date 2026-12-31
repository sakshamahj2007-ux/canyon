/* ============================================================
 * Canyon Strike — Modular Expansion & Boss Systems Plugin
 * Exposes: window.CanyonStrikeUpgrades.create(api)
 * ============================================================ */
(function (global) {
  'use strict';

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
      const m = mesh(parent, api.sharedSphereGeo,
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
      root.position.set(0, 78, api.FINISH_DAM_Z);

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
        const wallDistL = Math.abs(p.position.x - api.getCanyonWallInnerX(-1, p.position.z));
        const wallDistR = Math.abs(api.getCanyonWallInnerX(1, p.position.z) - p.position.x);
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
            T.MathUtils.clamp(p.position.x * 0.4 + Math.sin(elapsed * 0.25) * 35, -75, 75),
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
          t.baseX = S.mode === '5v5' ? 0 : T.MathUtils.clamp(p.position.x, -50, 50);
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

  global.CanyonStrikeUpgrades = {
    create: createUpgrades
  };
})(window);
