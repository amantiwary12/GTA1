# Trucks, gears, world freight, daily life (user's request of 2026-12-24)
Reference pictures: refs/ (r01-r09 trucks, r10-r12 interiors). No real brands or badges.
Trial page: factory3d.trucks.html in the project root (delete once installed in factory3d.html).
`node tools/trucks/install.mjs <in> <out>` puts everything in; `view.mjs` pictures the trucks.
- A trucks: trucks.js (shell, kit, wheels) + cab.js (interiors, cabs) + bodies.js (bodies, trailers, designs, make) + wrap.js (makeTruck...). DONE, previewed.
- B gears: gears.js + gears-hooks.mjs. Every road vehicle has `v.gb` (gear, rpm); the driver's right hand works `v.lever`; sound and dials read it.
- C freight: freight.js + freight-hooks.mjs. Hauliers are `Vehicle`s on closed routes built from the road graph; lay-bys on the road's flat shoulder (HWY flat 12, world roads flat 8);
  each firm has cash, trips and drivers who sleep in the bunk at night; you can carry a load too.
- D daily: daily.js + daily-hooks.mjs. townFolk with job "walk": home bed -> work -> shop (buys, carries a bag) -> home -> sleep. Shopkeepers stay (robberies and clues need them).
- Then: test/trucks-only.mjs, CLAUDE.md section 43, install, delete the trial page.
