(function () {
  'use strict';

  window.CanyonStrikeUpgrades = {
    create: function (api) {
      const THREE = api.THREE;
      const scene = api.scene;
      const state = {
        mode: 'finish',
        weatherDusk: false,
        weatherStorm: false,
        weatherFrom: null,
        weatherTo: null,
        weatherTime: 0,
        weatherDuration: 7,
        gust: 0,
        gustTimer: 0,
        dam: null,
        generators: [],
        turrets: [],
        airship: null,
        drones: [],
        vents: [],
        slalom: [],
        tanker: null,
        tankerActive: false,
        tankerReadyAt: 28,
        tankerRefuel: 0,
        tankerShown: false,
        flak: [],
        emp: [],
        bossHud: null,
        damAwarded: false,
        airshipAwarded: false
      };

      const vA = new THREE.Vector3();
      const vB = new THREE.Vector3();
      const vC = new THREE.Vector3();

      function mat(color, options) {
        return new THREE.MeshStandardMaterial(Object.assign({
          color: color,
          metalness: 0.45,
          roughness: 0.42
        }, options || {}));
      }
      function basic(color, options) {
        return new THREE.MeshBasicMaterial(Object.assign({ color: color }, options || {}));
      }
      function addMesh(parent, geometry, material, x, y, z) {
        const m = new THREE.Mesh(geometry, material);
        m.position.set(x || 0, y || 0, z || 0);
        parent.add(m);
        return m;
      }
      function removeObject(obj) {
        if (obj) api.disposeDynamicObject(obj);
      }
      function showBossHud(label, fraction, detail, visible) {
        if (!state.bossHud) {
          const el = document.createElement('div');
          el.id = 'canyon-upgrade-boss-hud';
          el.className = 'fixed top-[82px] left-1/2 -translate-x-1/2 z-[18] w-[min(390px,72vw)] px-3 py-2 rounded-xl border border-amber-300/45 bg-slate-950/85 backdrop-blur text-center pointer-events-none hidden';
          el.innerHTML = '<div class="mono text-[9px] tracking-[0.25em] text-amber-200 mb-1" id="canyon-boss-label"></div><div class="h-2 rounded-full bg-slate-800 overflow-hidden"><div id="canyon-boss-bar" class="h-full bg-gradient-to-r from-orange-500 via-amber-300 to-emerald-300" style="width:100%"></div></div><div class="mono text-[9px] text-slate-300 mt-1" id="canyon-boss-detail"></div>';
          document.body.appendChild(el);
          state.bossHud = el;
        }
        const labelEl = state.bossHud.querySelector('#canyon-boss-label');
        const barEl = state.bossHud.querySelector('#canyon-boss-bar');
        const detailEl = state.bossHud.querySelector('#canyon-boss-detail');
        labelEl.textContent = label || '';
        barEl.style.width = Math.max(0, Math.min(100, fraction * 100)) + '%';
        detailEl.textContent = detail || '';
        state.bossHud.classList.toggle('hidden', !visible);
      }
      function setCanopyBlur(enabled) {
        const canopy = document.getElementById('cockpit-overlay');
        if (canopy) canopy.style.filter = enabled ? 'blur(2.5px)' : 'none';
      }

      function startWeatherTransition(key) {
        const target = api.WEATHER[key];
        if (!target) return;
        state.weatherFrom = {
          bg: scene.background.clone(),
          fog: scene.fog.color.clone(),
          top: api.skyUniforms.uTopColor.value.clone(),
          mid: api.skyUniforms.uMidColor.value.clone(),
          horizon: api.skyUniforms.uHorizonColor.value.clone(),
          sun: api.sunLight.color.clone(),
          ambient: api.hemiLight.color.clone(),
          deep: api.riverUniforms.uDeepColor.value.clone(),
          shallow: api.riverUniforms.uShallowColor.value.clone(),
          riverSky: api.riverUniforms.uSkyColor.value.clone(),
          fogDensity: scene.fog.density
        };
        state.weatherTo = target;
        state.weatherTime = 0;
        api.setWeatherKey(key);
        if (key === 'storm') api.rainPoints.visible = true;
        if (api.showBanner) api.showBanner(api.bonusBanner, key === 'dusk' ? 'WEATHER SHIFT • DUSK FRONT' : 'THUNDERSTORM FRONT • CROSSWINDS', 2400);
      }

      function updateWeather(dt, elapsed) {
        if (!state.weatherDusk && elapsed >= 18) {
          state.weatherDusk = true;
          startWeatherTransition('dusk');
        }
        if (!state.weatherStorm && elapsed >= 40) {
          state.weatherStorm = true;
          startWeatherTransition('storm');
        }
        if (!state.weatherFrom || !state.weatherTo) return;
        state.weatherTime += dt;
        const t = THREE.MathUtils.smoothstep(state.weatherTime / state.weatherDuration, 0, 1);
        const a = state.weatherFrom;
        const b = state.weatherTo;
        scene.background.copy(a.bg).lerp(new THREE.Color(b.skyMid), t);
        scene.fog.color.copy(a.fog).lerp(new THREE.Color(b.fog), t);
        scene.fog.density = THREE.MathUtils.lerp(a.fogDensity, b.fogDensity, t);
        api.skyUniforms.uTopColor.value.copy(a.top).lerp(new THREE.Color(b.skyTop), t);
        api.skyUniforms.uMidColor.value.copy(a.mid).lerp(new THREE.Color(b.skyMid), t);
        api.skyUniforms.uHorizonColor.value.copy(a.horizon).lerp(new THREE.Color(b.horizon), t);
        api.skyUniforms.uSunColor.value.copy(a.sun).lerp(new THREE.Color(b.sun), t);
        api.sunLight.color.copy(a.sun).lerp(new THREE.Color(b.sun), t);
        api.hemiLight.color.copy(a.ambient).lerp(new THREE.Color(b.amb), t);
        api.riverUniforms.uDeepColor.value.copy(a.deep).lerp(new THREE.Color(b.riverDeep), t);
        api.riverUniforms.uShallowColor.value.copy(a.shallow).lerp(new THREE.Color(b.riverShallow), t);
        api.riverUniforms.uSkyColor.value.copy(a.riverSky).lerp(new THREE.Color(b.horizon), t);
        api.skyUniforms.uSunDir.value.lerp(b.sunDir, t).normalize();
        api.skyUniforms.uStars.value = THREE.MathUtils.lerp(api.skyUniforms.uStars.value, b.stars, t);
        if (t >= 1) {
          state.weatherFrom = null;
          state.weatherTo = null;
          if (api.getWeatherKey() !== 'storm') api.rainPoints.visible = false;
        }
      }

      function spawnFlak(origin, target, speed, color) {
        const group = new THREE.Group();
        const shell = addMesh(group, new THREE.SphereGeometry(1.1, 9, 7), basic(color || 0xffb347, {
          transparent: true, opacity: 0.95
        }), 0, 0, 0);
        const glow = addMesh(group, new THREE.SphereGeometry(2.6, 8, 6), basic(color || 0xff8c42, {
          transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false
        }), 0, 0, 0);
        group.position.copy(origin);
        scene.add(group);
        const dir = target.clone().sub(origin).normalize();
        state.flak.push({ mesh: group, vel: dir.multiplyScalar(speed || 112), life: 4.2, pulse: Math.random() * Math.PI * 2 });
      }

      function triggerEMP() {
        const player = api.getPlayer();
        if (!player || !api.isPlaying()) return;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1, 0.16, 9, 48),
          basic(0x67e8f9, { transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        ring.position.copy(player.position);
        ring.quaternion.copy(player.quaternion);
        ring.scale.setScalar(2.2);
        scene.add(ring);
        state.emp.push({ mesh: ring, life: 0.95, maxLife: 0.95, radius: 2.2 });
        let cleared = 0;
        for (let i = state.flak.length - 1; i >= 0; i--) {
          if (state.flak[i].mesh.position.distanceTo(player.position) < 105) {
            removeObject(state.flak[i].mesh);
            state.flak.splice(i, 1);
            cleared++;
          }
        }
        const incoming = api.getEnemyProjectiles();
        for (const p of incoming) {
          if (p.shooterIsAlly) continue;
          if (p.mesh.position.distanceTo(player.position) < 110) {
            p.spoofed = true;
            p.vel.multiplyScalar(0.12);
            p.life = Math.min(p.life, 0.85);
            cleared++;
          }
        }
        if (api.showBanner) api.showBanner(api.bonusBanner, cleared ? 'EMP SHOCKWAVE • ' + cleared + ' THREATS DISRUPTED' : 'EMP SHOCKWAVE • PULSE RELEASED', 1900);
      }

      function buildDam() {
        const z = -2490;
        const root = new THREE.Group();
        root.position.set(0, 70, z);
        const wallGeo = new THREE.PlaneGeometry(280, 138, 32, 8);
        const pos = wallGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          pos.setZ(i, Math.pow(x / 140, 2) * 22);
        }
        wallGeo.computeVertexNormals();
        const wall = addMesh(root, wallGeo, mat(0x727e83, { metalness: 0.12, roughness: 0.94, side: THREE.DoubleSide }), 0, 0, 0);
        wall.castShadow = true;
        wall.receiveShadow = true;
        const stripeMat = mat(0x39474f, { metalness: 0.25, roughness: 0.75 });
        for (let x = -126; x <= 126; x += 42) {
          const strut = addMesh(root, new THREE.BoxGeometry(3.5, 140, 8), stripeMat, x, 0, 8);
          strut.castShadow = true;
        }
        const topBeam = addMesh(root, new THREE.BoxGeometry(286, 5, 12), mat(0x26343c), 0, 66, 9);
        topBeam.castShadow = true;

        const genXs = [-86, -29, 29, 86];
        const genYs = [-30, 30, -30, 30];
        for (let i = 0; i < 4; i++) {
          const gen = new THREE.Group();
          const housing = addMesh(gen, new THREE.CylinderGeometry(8, 10, 12, 12).rotateX(Math.PI / 2), mat(0x34434b, { metalness: 0.72, roughness: 0.28 }), 0, 0, 0);
          housing.rotation.z = Math.PI / 2;
          const ring = addMesh(gen, new THREE.TorusGeometry(8.7, 0.9, 10, 28), basic(0x38bdf8, { transparent: true, opacity: 0.95 }), 0, 0, 1.2);
          const coreMat = basic(0x67e8f9, { transparent: true, opacity: 0.95 });
          const core = addMesh(gen, new THREE.SphereGeometry(4.1, 14, 10), coreMat, 0, 0, 1.8);
          const hub = addMesh(gen, new THREE.CylinderGeometry(1.2, 1.2, 11, 8).rotateX(Math.PI / 2), mat(0xe2e8f0, { metalness: 0.86, roughness: 0.2 }), 0, 0, 2.6);
          gen.position.set(genXs[i], genYs[i], 11);
          root.add(gen);
          state.generators.push({ mesh: gen, hp: 150, maxHp: 150, core: core, ring: ring, coreMat: coreMat, alive: true, index: i });
        }

        const railMat = mat(0x202c34, { metalness: 0.78, roughness: 0.38 });
        const turretMat = mat(0x29343b, { metalness: 0.82, roughness: 0.28 });
        for (let i = 0; i < 2; i++) {
          const y = i === 0 ? -50 : 48;
          const rail = addMesh(root, new THREE.BoxGeometry(260, 2.2, 3.2), railMat, 0, y, 24);
          rail.userData.rail = true;
          const turret = new THREE.Group();
          addMesh(turret, new THREE.BoxGeometry(11, 6, 10), turretMat, 0, 0, 0);
          const barrel = addMesh(turret, new THREE.CylinderGeometry(1, 1, 11, 8).rotateX(Math.PI / 2), mat(0x64748b, { metalness: 0.85, roughness: 0.25 }), 0, 0, -7);
          addMesh(turret, new THREE.SphereGeometry(2.0, 8, 7), basic(0xff4d4d), 0, 2.8, -3);
          turret.position.set(i === 0 ? -95 : 95, y, 25);
          root.add(turret);
          state.turrets.push({ mesh: turret, y: y, phase: i * Math.PI, fire: 1.2 + i * 0.85 });
        }
        scene.add(root);
        state.dam = { mesh: root, wall: wall, z: z, hp: 600, maxHp: 600, complete: false };
      }

      function buildAirship() {
        const root = new THREE.Group();
        const hullMat = mat(0x475569, { metalness: 0.76, roughness: 0.3 });
        const body = addMesh(root, new THREE.SphereGeometry(1, 24, 18), hullMat, 0, 0, 0);
        body.scale.set(15, 7, 34);
        const keel = addMesh(root, new THREE.BoxGeometry(11, 3.5, 38), mat(0x1e293b, { metalness: 0.85, roughness: 0.35 }), 0, -6, 2);
        const bridge = addMesh(root, new THREE.BoxGeometry(10, 5, 11), mat(0x94a3b8, { metalness: 0.7, roughness: 0.3 }), 0, 7.5, -7);
        for (let i = -2; i <= 2; i++) {
          addMesh(root, new THREE.BoxGeometry(1.8, 2.2, 3.5), basic(0x67e8f9), i * 3.2, 7.5, -9);
        }
        const wing = addMesh(root, new THREE.BoxGeometry(49, 1.6, 10), mat(0x334155, { metalness: 0.68 }), 0, -1.5, 6);
        wing.rotation.y = 0.04;
        const tail = addMesh(root, new THREE.BoxGeometry(23, 1.4, 8), mat(0x334155), 0, 0, 28);
        const engineParts = [];
        for (let i = 0; i < 2; i++) {
          const engine = new THREE.Group();
          const x = i === 0 ? -14.5 : 14.5;
          addMesh(engine, new THREE.CylinderGeometry(2.8, 3.2, 12, 12).rotateX(Math.PI / 2), mat(0x263746, { metalness: 0.82, roughness: 0.26 }), 0, 0, 0);
          addMesh(engine, new THREE.TorusGeometry(3.0, 0.55, 8, 18), basic(0x38bdf8, { transparent: true, opacity: 0.9 }), 0, 0, 5.5);
          addMesh(engine, new THREE.ConeGeometry(2.8, 7, 12).rotateX(Math.PI / 2), basic(0x0ea5e9, { transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending }), 0, 0, 9);
          engine.position.set(x, -1, 9);
          root.add(engine);
          engineParts.push({ mesh: engine, hp: 220, maxHp: 220, alive: true, side: i === 0 ? 'PORT' : 'STARBOARD' });
        }
        const turretMat = mat(0x17212b, { metalness: 0.9, roughness: 0.24 });
        for (let i = -1; i <= 1; i += 2) {
          const turret = new THREE.Group();
          addMesh(turret, new THREE.SphereGeometry(2.6, 10, 8), turretMat, 0, 0, 0);
          addMesh(turret, new THREE.CylinderGeometry(0.65, 0.65, 6, 8).rotateX(Math.PI / 2), basic(0xffb347), 0, 0, -3.5);
          turret.position.set(i * 5, -7.5, -3);
          root.add(turret);
        }
        scene.add(root);

        const drones = [];
        for (let i = 0; i < 3; i++) {
          const drone = new THREE.Group();
          addMesh(drone, new THREE.DodecahedronGeometry(2.6, 0), mat(0x293746, { metalness: 0.72, roughness: 0.3 }), 0, 0, 0);
          addMesh(drone, new THREE.BoxGeometry(8, 0.55, 2.2), mat(0x475569, { metalness: 0.65 }), 0, 0, 0);
          addMesh(drone, new THREE.SphereGeometry(0.9, 8, 7), basic(0xff4d4d), 0, 0.2, -1.8);
          scene.add(drone);
          drones.push({ mesh: drone, hp: 90, phase: i * (Math.PI * 2 / 3), alive: true });
        }
        state.airship = { mesh: root, hull: 540, maxHull: 540, engines: engineParts, fire: 1.6, vulnerable: false };
        state.drones = drones;
      }

      function buildSteamVent(x, z) {
        const group = new THREE.Group();
        const base = addMesh(group, new THREE.TorusGeometry(6, 1, 8, 20), mat(0x64748b, { metalness: 0.65, roughness: 0.65 }), 0, 1, 0);
        base.rotation.x = Math.PI / 2;
        const plumeMat = basic(0xdffaff, { transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
        const plume = addMesh(group, new THREE.ConeGeometry(9, 50, 14, 1, true), plumeMat, 0, 25, 0);
        const coreMat = basic(0x7dd3fc, { transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false });
        const core = addMesh(group, new THREE.CylinderGeometry(2.5, 5, 39, 10, 1, true), coreMat, 0, 19, 0);
        group.position.set(x, 0, z);
        scene.add(group);
        state.vents.push({ mesh: group, plume: plume, core: core, plumeMat: plumeMat, coreMat: coreMat, x: x, z: z, cooldown: 0, phase: Math.random() * Math.PI * 2 });
      }

      function buildSlalom(z, index) {
        const root = new THREE.Group();
        const monolith = addMesh(root, new THREE.DodecahedronGeometry(1, 1), mat(0x53616a, { metalness: 0.22, roughness: 0.95 }), 0, 36, 0);
        monolith.scale.set(24, 48, 20);
        const moss = addMesh(root, new THREE.DodecahedronGeometry(1, 0), mat(0x24523b, { roughness: 0.95 }), 0, 68, 0);
        moss.scale.set(18, 5, 15);
        const rings = [];
        for (let i = 0; i < 2; i++) {
          const leftRing = addMesh(root, new THREE.TorusGeometry(8, 0.9, 10, 28), basic(0x2dd4bf, { transparent: true, opacity: 0.9 }), -58, 50, -78 - i * 78);
          const rightRing = i === 0 ? addMesh(root, new THREE.TorusGeometry(10, 1.0, 10, 32), basic(0xfacc15, { transparent: true, opacity: 0.9 }), 60, 50, -118) : null;
          rings.push({ mesh: leftRing, route: 'left', passed: false, value: 1 });
          if (rightRing) rings.push({ mesh: rightRing, route: 'right', passed: false, value: 2 });
        }
        const lasers = [];
        for (let i = 0; i < 2; i++) {
          const laser = addMesh(root, new THREE.CylinderGeometry(0.55, 0.55, 92, 8), basic(0xf43f5e, { transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending }), i === 0 ? -77 : -39, 48, -118);
          lasers.push(laser);
        }
        scene.add(root);
        state.slalom.push({ mesh: root, z: z, monolith: monolith, rings: rings, lasers: lasers, rightFlakTimer: 1.1, index: index });
      }

      function buildTanker() {
        const root = new THREE.Group();
        addMesh(root, new THREE.CylinderGeometry(2.4, 2.9, 26, 12).rotateX(Math.PI / 2), mat(0x426c55, { metalness: 0.48, roughness: 0.42 }), 0, 0, 0);
        const nose = addMesh(root, new THREE.ConeGeometry(2.5, 8, 12).rotateX(-Math.PI / 2), mat(0x94a3b8, { metalness: 0.6, roughness: 0.3 }), 0, 0, -16);
        addMesh(root, new THREE.BoxGeometry(42, 1.0, 7), mat(0x647d68, { metalness: 0.48, roughness: 0.45 }), 0, -0.2, 2);
        addMesh(root, new THREE.BoxGeometry(12, 1, 6), mat(0x647d68), 0, 2.8, 11);
        addMesh(root, new THREE.BoxGeometry(2, 8, 3), mat(0x647d68), 0, 3.5, 12);
        for (let i = -1; i <= 1; i += 2) {
          addMesh(root, new THREE.CylinderGeometry(1.5, 1.5, 6, 10).rotateX(Math.PI / 2), mat(0x1f2937, { metalness: 0.7 }), i * 8, -1.2, 6);
          addMesh(root, new THREE.SphereGeometry(1.2, 8, 7), basic(0x4ade80), i * 19, 0, 1);
        }
        addMesh(root, new THREE.SphereGeometry(1.8, 10, 8), basic(0x4ade80, { transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending }), 0, 0.8, -19);
        scene.add(root);
        state.tanker = { mesh: root, active: false, life: 18, progress: 0, phase: Math.random() * 6 };
      }

      function reset() {
        for (const obj of [state.dam && state.dam.mesh, state.airship && state.airship.mesh, state.tanker && state.tanker.mesh]) removeObject(obj);
        for (const d of state.drones) removeObject(d.mesh);
        for (const v of state.vents) removeObject(v.mesh);
        for (const s of state.slalom) removeObject(s.mesh);
        for (const f of state.flak) removeObject(f.mesh);
        for (const e of state.emp) removeObject(e.mesh);
        state.dam = null;
        state.generators = [];
        state.turrets = [];
        state.airship = null;
        state.drones = [];
        state.vents = [];
        state.slalom = [];
        state.tanker = null;
        state.tankerActive = false;
        state.tankerReadyAt = 28;
        state.tankerRefuel = 0;
        state.tankerShown = false;
        state.flak = [];
        state.emp = [];
        state.mode = api.getMode();
        state.weatherDusk = false;
        state.weatherStorm = false;
        state.weatherFrom = null;
        state.weatherTo = null;
        state.weatherTime = 0;
        state.gust = 0;
        state.gustTimer = 0;
        state.damAwarded = false;
        state.airshipAwarded = false;
        if (state.mode === 'finish') buildDam();
        if (state.mode === 'endless' || state.mode === '5v5') buildAirship();
        for (let i = 0; i < 5; i++) buildSteamVent((i % 2 === 0 ? -1 : 1) * (48 + (i % 3) * 11), api.getPlayer().position.z - 280 - i * 300);
        buildSlalom(api.getPlayer().position.z - 430, 0);
        buildSlalom(api.getPlayer().position.z - 1040, 1);
        buildTanker();
        showBossHud('', 0, '', false);
      }

      function hitGenerator(target, damage) {
        if (!target || !target.alive) return false;
        target.hp -= damage;
        if (target.hp <= 0) {
          target.hp = 0;
          target.alive = false;
          const p = target.mesh.getWorldPosition(vA);
          target.mesh.visible = false;
          api.spawnExplosion(p.clone(), true);
          api.bumpCombo(850);
          api.showBanner(api.bonusBanner, 'TURBINE GENERATOR DESTROYED • ' + (4 - state.generators.filter(g => !g.alive).length) + '/4');
        }
        return true;
      }

      function hitAirshipPart(part, damage, label) {
        if (!part || !part.alive) return false;
        part.hp -= damage;
        if (part.hp <= 0) {
          part.hp = 0;
          part.alive = false;
          const p = part.mesh.getWorldPosition(vA);
          part.mesh.visible = false;
          api.spawnExplosion(p.clone(), true);
          api.bumpCombo(700);
          api.showBanner(api.bonusBanner, label + ' ENGINE DISABLED');
        }
        return true;
      }

      function handlePlayerWeapons() {
        if (state.dam && !state.dam.complete) {
          const bullets = api.getPlayerBullets();
          for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            let hit = false;
            for (const g of state.generators) {
              if (!g.alive) continue;
              const p = g.mesh.getWorldPosition(vA);
              if (b.mesh.position.distanceTo(p) < 10) {
                hitGenerator(g, 35);
                hit = true;
                break;
              }
            }
            if (hit) {
              removeObject(b.mesh);
              bullets.splice(i, 1);
            }
          }
          const missiles = api.getPlayerMissiles();
          for (let i = missiles.length - 1; i >= 0; i--) {
            const m = missiles[i];
            let hit = false;
            for (const g of state.generators) {
              if (!g.alive) continue;
              const p = g.mesh.getWorldPosition(vA);
              if (m.mesh.position.distanceTo(p) < 12) {
                hitGenerator(g, 90);
                hit = true;
                break;
              }
            }
            if (hit) {
              removeObject(m.mesh);
              missiles.splice(i, 1);
            }
          }
          const alive = state.generators.filter(g => g.alive).length;
          if (!alive && !state.dam.complete) {
            state.dam.complete = true;
            state.dam.wall.visible = false;
            state.turrets.forEach(t => { t.mesh.visible = false; });
            state.dam.mesh.children.forEach(c => { if (c.userData && c.userData.rail) c.visible = false; });
            api.bumpCombo(5000);
            api.showBanner(api.bonusBanner, 'HYDRO-DAM DISABLED • EXTRACTION CORRIDOR OPEN', 3200);
            state.damAwarded = true;
          }
        }

        if (state.airship) {
          const bullets = api.getPlayerBullets();
          for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            let hit = false;
            for (const e of state.airship.engines) {
              if (!e.alive) continue;
              const p = e.mesh.getWorldPosition(vA);
              if (b.mesh.position.distanceTo(p) < 9) {
                hitAirshipPart(e, 35, e.side);
                hit = true;
                break;
              }
            }
            if (!hit) {
              const bp = state.airship.mesh.position;
              if (b.mesh.position.distanceTo(bp) < 17) {
                state.airship.hull -= 30;
                hit = true;
              }
            }
            for (let j = 0; !hit && j < state.drones.length; j++) {
              const d = state.drones[j];
              if (!d.alive) continue;
              if (b.mesh.position.distanceTo(d.mesh.position) < 6) {
                d.hp -= 35;
                hit = true;
                if (d.hp <= 0) {
                  d.alive = false;
                  const p = d.mesh.position.clone();
                  d.mesh.visible = false;
                  api.spawnExplosion(p, false);
                  api.bumpCombo(450);
                  api.showBanner(api.bonusBanner, 'ESCORT DRONE DESTROYED');
                }
              }
            }
            if (hit) {
              removeObject(b.mesh);
              bullets.splice(i, 1);
            }
          }
          const missiles = api.getPlayerMissiles();
          for (let i = missiles.length - 1; i >= 0; i--) {
            const m = missiles[i];
            let hit = false;
            for (const e of state.airship.engines) {
              if (!e.alive) continue;
              if (m.mesh.position.distanceTo(e.mesh.getWorldPosition(vA)) < 12) {
                hitAirshipPart(e, 100, e.side);
                hit = true;
                break;
              }
            }
            if (!hit && m.mesh.position.distanceTo(state.airship.mesh.position) < 22) {
              state.airship.hull -= 110;
              hit = true;
            }
            for (let j = 0; !hit && j < state.drones.length; j++) {
              const d = state.drones[j];
              if (d.alive && m.mesh.position.distanceTo(d.mesh.position) < 8) {
                d.hp -= 100;
                hit = true;
                if (d.hp <= 0) {
                  d.alive = false;
                  d.mesh.visible = false;
                  api.spawnExplosion(d.mesh.position.clone(), false);
                  api.bumpCombo(450);
                }
              }
            }
            if (hit) {
              removeObject(m.mesh);
              missiles.splice(i, 1);
            }
          }
          if (state.airship.hull <= 0 && !state.airshipAwarded) {
            state.airshipAwarded = true;
            state.airship.mesh.visible = false;
            api.spawnExplosion(state.airship.mesh.position.clone(), true);
            api.bumpCombo(4200);
            api.showBanner(api.bonusBanner, 'ARMORED CARRIER DESTROYED • AIR CORRIDOR CLEAR', 3000);
          }
        }
      }

      function updateDam(dt, elapsed, player) {
        if (!state.dam || state.dam.complete) return;
        const allDead = state.generators.every(g => !g.alive);
        if (allDead) return;
        if (player.position.z < state.dam.z + 58) {
          player.position.z = state.dam.z + 58;
          api.setHull(Math.max(1, api.getHull() - 5 * dt));
          if (Math.random() < dt * 0.7) api.showBanner(api.bonusBanner, 'DAM WALL ACTIVE • DESTROY ALL FOUR TURBINES');
        }
        for (let i = 0; i < state.generators.length; i++) {
          const g = state.generators[i];
          if (!g.alive) continue;
          const pulse = 0.72 + Math.sin(elapsed * 5 + i) * 0.22;
          g.core.scale.setScalar(pulse);
          g.coreMat.opacity = 0.65 + pulse * 0.3;
          g.ring.rotation.z += dt * (i % 2 ? -1.5 : 1.5);
        }
        for (const t of state.turrets) {
          t.mesh.position.x = Math.sin(elapsed * 0.85 + t.phase) * 102;
          t.fire -= dt;
          t.mesh.lookAt(player.position);
          if (t.fire <= 0 && Math.abs(player.position.z - state.dam.z) < 520) {
            t.fire = 1.5 + Math.random() * 0.8;
            const muzzle = t.mesh.getWorldPosition(vA).add(new THREE.Vector3(0, 0, -7));
            spawnFlak(muzzle, player.position.clone(), 118, 0xff6b5e);
          }
        }
      }

      function updateAirship(dt, elapsed, player) {
        if (!state.airship || state.airshipAwarded) return;
        const boss = state.airship;
        const root = boss.mesh;
        root.position.set(player.position.x + Math.sin(elapsed * 0.19) * 32, 128 + Math.sin(elapsed * 0.75) * 5, player.position.z - 235);
        root.rotation.set(Math.sin(elapsed * 0.34) * 0.025, Math.sin(elapsed * 0.16) * 0.1, Math.sin(elapsed * 0.23) * 0.035);
        root.updateMatrixWorld(true);
        boss.fire -= dt;
        const deadEngines = boss.engines.filter(e => !e.alive).length;
        if (boss.fire <= 0) {
          boss.fire = deadEngines === 2 ? 4.0 : 2.3;
          const from = root.position.clone().add(new THREE.Vector3(0, -7, 3));
          const spread = [-1, 0, 1];
          for (const s of spread) {
            const target = player.position.clone().add(new THREE.Vector3(s * 15, (Math.random() - 0.5) * 12, 0));
            spawnFlak(from.clone().add(new THREE.Vector3(s * 5, 0, 0)), target, 105, 0xffa347);
          }
        }
        for (let i = 0; i < state.drones.length; i++) {
          const d = state.drones[i];
          if (!d.alive) continue;
          d.phase += dt * 0.85;
          const angle = d.phase;
          d.mesh.position.set(
            root.position.x + Math.cos(angle) * 34,
            root.position.y + Math.sin(angle * 1.3) * 11,
            root.position.z + Math.sin(angle) * 38
          );
          d.mesh.rotation.y = -angle;
          d.mesh.rotation.z = Math.cos(angle) * 0.12;
        }
      }

      function updateFlak(dt, player) {
        for (let i = state.flak.length - 1; i >= 0; i--) {
          const f = state.flak[i];
          f.life -= dt;
          f.pulse += dt * 9;
          f.mesh.position.addScaledVector(f.vel, dt);
          f.mesh.children[1].scale.setScalar(0.9 + Math.sin(f.pulse) * 0.18);
          if (f.mesh.position.distanceTo(player.position) < 6.4) {
            api.setHull(api.getHull() - api.getDiff().enemyDamage * 0.8);
            api.flashDamage();
            api.showBanner(api.bonusBanner, 'ANTI-AIR FLAK IMPACT');
            api.spawnExplosion(f.mesh.position.clone(), false);
            removeObject(f.mesh);
            state.flak.splice(i, 1);
            if (api.getHull() <= 0) api.triggerGameOver(false, 'ANTI-AIR FLAK');
            continue;
          }
          if (f.life <= 0 || f.mesh.position.distanceTo(player.position) > 900) {
            removeObject(f.mesh);
            state.flak.splice(i, 1);
          }
        }
      }

      function updateEMP(dt) {
        for (let i = state.emp.length - 1; i >= 0; i--) {
          const e = state.emp[i];
          e.life -= dt;
          const t = 1 - e.life / e.maxLife;
          e.radius = 2.2 + t * 88;
          e.mesh.scale.setScalar(e.radius);
          e.mesh.material.opacity = Math.max(0, 0.9 * (1 - t));
          if (e.life <= 0) {
            removeObject(e.mesh);
            state.emp.splice(i, 1);
          }
        }
      }

      function updateVents(dt, elapsed, player) {
        let blurred = false;
        for (const v of state.vents) {
          v.phase += dt * 2.5;
          v.plume.scale.set(0.75 + Math.sin(v.phase) * 0.08, 0.88 + Math.sin(v.phase * 0.7) * 0.18, 0.75 + Math.sin(v.phase) * 0.08);
          v.plumeMat.opacity = 0.16 + (Math.sin(v.phase) + 1) * 0.05;
          v.coreMat.opacity = 0.16 + (Math.sin(v.phase * 1.4) + 1) * 0.07;
          v.cooldown = Math.max(0, v.cooldown - dt);
          if (Math.abs(player.position.x - v.mesh.position.x) < 17 &&
              Math.abs(player.position.z - v.mesh.position.z) < 18 &&
              player.position.y < 118 && v.cooldown <= 0) {
            player.position.y = Math.min(165, player.position.y + 20);
            v.cooldown = 5.5;
            blurred = true;
            api.showBanner(api.bonusBanner, 'THERMAL UPDRAFT • ALTITUDE +20M');
            for (let p = 0; p < 5; p++) api.spawnParticle(player.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 8, 2, (Math.random() - 0.5) * 8)), 0xdffaff, 1.2, 0.55);
          }
          if (v.mesh.position.z > player.position.z + 120) {
            v.mesh.position.z = player.position.z - 1700 - Math.random() * 260;
            v.mesh.position.x = (Math.random() < 0.5 ? -1 : 1) * (48 + Math.random() * 30);
            v.cooldown = 0;
          }
        }
        if (blurred) {
          setCanopyBlur(true);
          state.blurTimer = 0.75;
        }
        if (state.blurTimer > 0) {
          state.blurTimer -= dt;
          if (state.blurTimer <= 0) setCanopyBlur(false);
        }
      }

      function updateSlalom(dt, player) {
        for (const s of state.slalom) {
          if (s.mesh.position.z > player.position.z + 160) {
            s.z = player.position.z - 780 - Math.random() * 120;
            s.mesh.position.z = s.z;
            for (const r of s.rings) r.passed = false;
            s.rightFlakTimer = 1.1;
          }
          const monoWorld = s.monolith.getWorldPosition(vA);
          if (Math.abs(player.position.z - monoWorld.z) < 22 && Math.abs(player.position.x - monoWorld.x) < 27 && player.position.y < 92) {
            player.position.x += player.position.x < 0 ? -24 : 24;
            api.setHull(api.getHull() - 13);
            api.flashDamage();
            api.showBanner(api.bonusBanner, 'ISLAND MONOLITH • SLALOM NOW');
          }
          for (const r of s.rings) {
            if (r.passed) continue;
            const p = r.mesh.getWorldPosition(vB);
            if (player.position.distanceTo(p) < 10) {
              r.passed = true;
              api.setDoubleSpeedTimer(Math.max(api.getDoubleSpeedTimer(), 3.4));
              api.setNitro(Math.min(100, api.getNitro() + 16));
              api.bumpCombo(r.route === 'left' ? 420 : 300);
              api.showBanner(api.bonusBanner, r.route === 'left' ? 'SLALOM • HIGH-RISK SPEED RING' : 'SLALOM • SAFE-LANE SPEED RING');
              api.sfx.playBonus();
            }
          }
          for (const laser of s.lasers) {
            const p = laser.getWorldPosition(vB);
            if (Math.abs(player.position.z - p.z) < 9 && player.position.distanceTo(p) < 9) {
              laser.userData.hitLock = laser.userData.hitLock || 0;
              if (laser.userData.hitLock <= 0) {
                laser.userData.hitLock = 1.5;
                api.setHull(api.getHull() - 12);
                api.flashDamage();
                api.showBanner(api.bonusBanner, 'SLALOM LASER STRIKE');
              }
            }
            laser.userData.hitLock = Math.max(0, (laser.userData.hitLock || 0) - dt);
          }
          if (player.position.x > 28 && Math.abs(player.position.z - s.z) < 180) {
            s.rightFlakTimer -= dt;
            if (s.rightFlakTimer <= 0) {
              s.rightFlakTimer = 2.2 + Math.random() * 1.2;
              spawnFlak(new THREE.Vector3(76, 78, s.z - 105), player.position.clone(), 96, 0xfbbf24);
            }
          }
        }
      }

      function updateTanker(dt, elapsed, player) {
        if (!state.tanker) return;
        const tanker = state.tanker;
        if (!tanker.active && elapsed >= state.tankerReadyAt) {
          tanker.active = true;
          tanker.life = 17;
          tanker.progress = 0;
          state.tankerActive = true;
          api.showBanner(api.bonusBanner, 'RESCUE TANKER INBOUND • FORM UP', 2300);
          state.tankerShown = false;
        }
        if (!tanker.active) return;
        tanker.life -= dt;
        const desiredX = Math.sin(elapsed * 0.28 + tanker.phase) * 42;
        tanker.mesh.position.set(desiredX, Math.min(152, player.position.y + 7), player.position.z - 31);
        tanker.mesh.rotation.z = Math.cos(elapsed * 0.28 + tanker.phase) * 0.025;
        const dx = Math.abs(player.position.x - tanker.mesh.position.x);
        const dy = Math.abs(player.position.y - tanker.mesh.position.y);
        const dz = tanker.mesh.position.z - player.position.z;
        if (dx < 17 && dy < 15 && dz < -12 && dz > -48) {
          tanker.progress += dt;
          if (!state.tankerShown) {
            state.tankerShown = true;
            api.showBanner(api.bonusBanner, 'REFUEL FORMATION • HOLD POSITION 4 SECONDS', 1800);
          }
          if (tanker.progress >= 4) {
            tanker.active = false;
            state.tankerActive = false;
            state.tankerReadyAt = elapsed + 48;
            api.setHull(api.getMaxHull());
            api.setMissiles(api.getMissiles() + 3);
            api.setFlares(api.getFlares() + 2);
            api.setNitro(100);
            api.sfx.playBonus();
            api.showBanner(api.bonusBanner, 'RESCUE REFUEL COMPLETE • HULL / MISSILES / NITRO RESTORED', 3200);
          }
        } else {
          tanker.progress = Math.max(0, tanker.progress - dt * 0.55);
        }
        if (tanker.life <= 0 && tanker.active) {
          tanker.active = false;
          state.tankerActive = false;
          state.tankerReadyAt = elapsed + 36;
          api.showBanner(api.bonusBanner, 'TANKER BREAKING OFF', 1500);
        }
        if (!tanker.active) tanker.mesh.visible = false;
        else tanker.mesh.visible = true;
      }

      function update(dt) {
        const player = api.getPlayer();
        if (!player || !api.isPlaying()) return;
        const elapsed = api.getElapsed();
        updateWeather(dt, elapsed);

        const weatherKey = api.getWeatherKey();
        const windScale = weatherKey === 'storm' ? 18 : weatherKey === 'dusk' ? 7 : 3;
        state.gustTimer -= dt;
        if (state.gustTimer <= 0) {
          state.gustTimer = weatherKey === 'storm' ? 2.1 + Math.random() * 2.2 : 4.2 + Math.random() * 3;
          state.gust = (Math.random() - 0.5) * (weatherKey === 'storm' ? 34 : 12);
        }
        const wind = Math.sin(elapsed * (weatherKey === 'storm' ? 1.4 : 0.55)) * windScale + state.gust;
        player.position.x = THREE.MathUtils.clamp(player.position.x + wind * dt, -126, 126);
        if (weatherKey === 'storm') player.rotation.z += wind * 0.0008;

        updateDam(dt, elapsed, player);
        updateAirship(dt, elapsed, player);
        updateVents(dt, elapsed, player);
        updateSlalom(dt, player);
        updateTanker(dt, elapsed, player);
        handlePlayerWeapons();
        updateFlak(dt, player);
        updateEMP(dt);

        if (state.dam && !state.dam.complete) {
          const alive = state.generators.filter(g => g.alive).length;
          const show = state.dam.z - player.position.z < 560 && state.dam.z - player.position.z > -150;
          showBossHud('CANYON HYDRO-DAM', alive / 4, alive + ' / 4 TURBINE GENERATORS ACTIVE', show);
        } else if (state.airship && !state.airshipAwarded) {
          const eng = state.airship.engines.filter(e => e.alive).length;
          const frac = (state.airship.hull / state.airship.maxHull) * 0.65 + (eng / 2) * 0.35;
          showBossHud('ARMORED CARRIER', frac, 'HULL ' + Math.max(0, Math.round(state.airship.hull)) + ' • ENGINES ' + eng + '/2 • DRONES ' + state.drones.filter(d => d.alive).length + '/3', true);
        } else {
          showBossHud('', 0, '', false);
        }
      }

      return {
        reset: reset,
        update: update,
        triggerEMP: triggerEMP,
        getDamComplete: function () { return !state.dam || state.dam.complete; },
        stop: function () {
          showBossHud('', 0, '', false);
          setCanopyBlur(false);
        }
      };
    }
  };
})();