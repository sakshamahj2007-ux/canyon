# Canyon Strike

A no-build-step Three.js browser game. Open `index.html` through a static host (for example Vercel) so its relative assets load correctly.

## Source files

- `index.html` — page structure and script/style references.
- `styles.css` — HUD, menus, and screen styling.
- `game.js` — original flight simulation, weapons, controls, modes, and game loop.
- `canyon-upgrades.js` — expansion systems, loaded before `game.js`.

## New gameplay systems

1. **Hydro-dam finale (Finish):** curved concrete dam, four destructible glowing turbine generators, twin rail turrets, and extraction gate beyond the dam.
2. **Dynamic weather:** mist transitions to dusk and then thunderstorm during a run, with lateral gusts and turbulence.
3. **Armored carrier (Endless / 5v5):** carrier gunship with destructible engines, escort drones, anti-air flak, and automatic boss missile lock-on when in range.
4. **EMP shockwave:** emitted by full Nitro and energy-gate passes; destroys nearby flak and stalls incoming enemy missiles.
5. **Steam geysers:** thermal updrafts lift the jet and briefly obscure the canopy.
6. **Slalom routes:** narrow high-risk left route with laser barriers and double-Nitro rings; wider right route with anti-air pressure.
7. **Rescue tanker:** hold close formation behind the green-lit tanker for four seconds to restore hull and replenish missiles, flares, and Nitro.

## Graphics

The game now starts on the Ultra preset with 2x device-pixel-ratio cap, 2048px shadow maps, soft shadow tuning, sRGB output, and a larger pooled particle budget. Actual frame rate depends on the player's GPU and browser.

## Controls

- WASD / Arrow keys — steer
- Space — gun
- F — missile
- Q / E — flares
- Shift — Nitro (full gauge)
- X — reverse thrust
- U — 180° flip
- C — camera
- P / Escape — pause

No build step is required. Keep all four source files in the same directory.
