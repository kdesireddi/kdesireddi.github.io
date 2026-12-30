// The golf cart and the air engine beneath its seat, in 3D. Plain WebGL, no libraries, no model files:
// every engine part is built here from the dimensions on its part drawing (images/air-engine/drawings), in inches.
// js/course.js says where the camera is and how far the cart is cut away. This file runs the engine and draws it all.
window.createCutaway = (canvas, ground) => {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return null;

  const { verts, set, quad, lathe, pin, pipe, rod, extrude, circle, arc, block, rounded, cushion, TAU, WAY, X, Y, Z, clamp, mix, dot, unit, cross } = window.createShapes();

  // ======== The parts ========
  const PAINT = 0, SEAT = 1, BLACK = 2, STEEL = 3, TYRE = 4, HUB = 5, BAG = 6, TRIM = 7, LAMP = 8, WOOD = 9, GLASS = 10, ALUMINIUM = 20, SCREW = 21, BRASS = 22, HOLE = 23;
  const cart = [], engine = [], cab = [];
  let open = null;
  const part = (list, name, more, build) => { open = { name, first: verts.length / 7, ...more }; build(); open.count = verts.length / 7 - open.first; list.push(open); };

  // ---- Golf cart, in metres: x forward, y to the driver's side, z up ----
  const FRONT = 0.82, REAR = -0.83, AXLE = 0.23, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const narrow = (q, n) => { const f = 1 - 0.16 * smooth(0.72, 1.2, q[0]), t = clamp((q[0] - 0.72) / 0.48), g = (-0.16 * 6 * t * (1 - t)) / 0.48; n[0] -= (n[1] * q[1] * g) / f; n[1] /= f; q[1] *= f; const l = Math.hypot(...n); for (let i = 0; i < 3; i++) n[i] /= l; };
  const tail = [[-0.24, 0.3], [-0.24, 0.62], [-0.3, 0.68], [-1.04, 0.7], [-1.16, 0.64], [-1.2, 0.52], [-1.18, 0.36]];

  part(cart, "chassis", {}, () => {
    set(PAINT); cushion([0.27, 0, 0.3], [0.5, 0.565, 0.035], 0.03);
    set(BLACK); cushion([0.2, 0, 0.336], [0.41, 0.5, 0.01], 0.005);
    set(TRIM); cushion([0.13, 0, 0.305], [0.36, 0.572, 0.012], 0.01);
    set(BLACK);
    for (const s of [-1, 1]) { rod([-1.14, 0.28 * s, 0.27], [0.95, 0.28 * s, 0.27], 0.028); }
    for (const x of [-0.34, -1.08]) rod([x, -0.28, 0.305], [x, 0.36, 0.305], 0.018);           // two rails that carry the engine
    rod([FRONT, -0.45, AXLE], [FRONT, 0.45, AXLE], 0.03); rod([REAR, -0.45, AXLE], [REAR, 0.45, AXLE], 0.035);
  });
  part(cart, "bags", {}, () => {
    set(BLACK); cushion([-1.32, 0, 0.43], [0.16, 0.46, 0.03], 0.025); rod([-1.36, -0.4, 0.99], [-1.36, 0.4, 0.99], 0.012); for (const s of [-1, 1]) rod([-1.36, 0.4 * s, 0.99], [-1.05, 0.4 * s, 0.7], 0.012);
    for (const [y, kind] of [[0.23, BAG], [-0.23, SEAT]]) {
      const a = [-1.33, y, 0.56], b = [-1.45, y, 1.22], d = unit(b.map((v, i) => v - a[i])), along = (r) => b.map((v, i) => v + d[i] * r);
      set(kind); rod(a, b, 0.105, 0.12, 28); rod(along(0.05), along(0.1), 0.121, 0.121, 28);
      set(TRIM); const U = unit(cross(Y, d)); set(TRIM, [U, cross(d, U), d], along(0.03)); lathe([[0.123, 0], [0.131, 0.01], [0.131, 0.05], [0.123, 0.06]], 32);
      for (const [dx, dy, up] of [[-0.05, 0.04, 0.3], [0.04, 0.05, 0.24], [0.02, -0.05, 0.34], [-0.05, -0.045, 0.26], [0, 0, 0.4]]) {
        const e = along(0.06 + up); e[0] += dx * 1.5; e[1] += dy * 1.5;
        set(STEEL); rod([b[0] + dx, b[1] + dy, b[2]], e, 0.006, 0.006, 8);
        set(up > 0.29 ? BLACK : STEEL); cushion([e[0] + 0.02, e[1] + 0.01, e[2] + 0.01], up > 0.29 ? [0.05, 0.034, 0.028] : [0.034, 0.012, 0.028], up > 0.29 ? 0.026 : 0.011);
      }
    }
  });
  part(cart, "seat", {}, () => {
    set(SEAT); cushion([-0.52, 0, 0.765], [0.27, 0.53, 0.075], 0.055); cushion([-0.86, 0, 1.08], [0.055, 0.52, 0.21], 0.05, 0.2);
    set(BLACK);
    for (const s of [-1, 1]) { rod([-0.93, 0.3 * s, 0.66], [-0.93, 0.3 * s, 1.1], 0.016); rod([-0.3, 0.555 * s, 0.72], [-0.36, 0.555 * s, 0.95], 0.014); rod([-0.36, 0.555 * s, 0.95], [-0.72, 0.555 * s, 0.98], 0.02); rod([-0.72, 0.555 * s, 0.98], [-0.84, 0.555 * s, 0.72], 0.014); }
  });
  part(cart, "steering", {}, () => {
    set(BLACK); rod([0.7, 0.27, 0.84], [0.44, 0.27, 1.02], 0.017);
    const W = [-0.822, 0, 0.569], U = [0.569, 0, 0.822], c = [0.43, 0.27, 1.03], at = (u, v) => [c[0] + U[0] * u, c[1] + v, c[2] + U[2] * u], ring = arc(0, 0, 0.165, 0, 360, 28);
    for (let i = 1; i < ring.length; i++) rod(at(...ring[i - 1]), at(...ring[i]), 0.015, 0.015, 10);
    for (const a of [90, 270, 180]) rod(c, at(0.16 * Math.cos((a * Math.PI) / 180), 0.16 * Math.sin((a * Math.PI) / 180)), 0.012, 0.01, 8);
    set(BLACK, [U, Y, W], c); pin(0.045, -0.02, 0.02, 0.01);
  });
  // Only drawn from the driver's seat: a rounder wheel with a pad for the scorecard, and the dashboard with two balls in its tray
  const WHEEL = { c: [0.43, 0.27, 1.03], U: [0.569, 0, 0.822], W: [-0.822, 0, 0.569] };
  part(cab, "dashboard", {}, () => {
    set(BLACK, [WHEEL.U, Y, WHEEL.W], WHEEL.c); lathe(circle(0.165, 0, 0.0168, 16, 0).concat([[0.1818, 0]]), 96);
    extrude(rounded(-0.104, 0.104, -0.074, 0.074, 0.018), 0.006, 0.034, [], 0.006, 3);
    set(BLACK); cushion([0.6, 0, 0.865], [0.05, 0.5, 0.085], 0.03); cushion([0.655, 0, 0.955], [0.075, 0.5, 0.012], 0.011); cushion([0.585, 0, 0.968], [0.009, 0.48, 0.012], 0.008);
    cushion([0.575, 0, 0.56], [0.03, 0.53, 0.24], 0.02);
    set(BLACK, "z", [0, 0, 0], (q, n) => { q[2] -= 0.035 * (q[0] + 0.1) ** 2 + 0.05 * q[1] ** 2; n[0] += 0.07 * (q[0] + 0.1) * n[2]; n[1] += 0.1 * q[1] * n[2]; });
    cushion([-0.1, 0, 1.79], [0.955, 0.585, 0.012], 0.011, 0, 8);
    for (const y of [-0.12, -0.185]) { set(LAMP, "z", [0.62, y, 0.9885]); lathe(arc(0, 0, 0.0214, -90, 90, 14), 28); }
  });
  part(cart, "roof", { roof: true }, () => {
    set(PAINT, "z", [0, 0, 0], (q, n) => { q[2] -= 0.035 * (q[0] + 0.1) ** 2 + 0.05 * q[1] ** 2; n[0] += 0.07 * (q[0] + 0.1) * n[2]; n[1] += 0.1 * q[1] * n[2]; });
    cushion([-0.1, 0, 1.83], [0.98, 0.61, 0.035], 0.034, 0, 8);
    set(BLACK);
    for (const s of [-1, 1]) { rod([0.7, 0.52 * s, 0.9], [0.5, 0.54 * s, 1.79], 0.016); rod([-1.02, 0.5 * s, 0.68], [-0.86, 0.54 * s, 1.77], 0.016); }
    rod([0.7, -0.52, 0.95], [0.7, 0.52, 0.95], 0.01); rod([0.585, -0.53, 1.4], [0.585, 0.53, 1.4], 0.007);
  });
  for (const x of [FRONT, REAR]) for (const s of [-1, 1]) part(cart, "wheel", { at: [x, 0.49 * s, AXLE], rolls: true }, () => {
    set(TYRE, [X, Z, [0, s, 0]]); lathe([[0.13, -0.085], [0.195, -0.085], [0.219, -0.075], [0.23, -0.05], [0.23, 0.05], [0.219, 0.075], [0.195, 0.085], [0.14, 0.085]], 56);
    set(HUB, [X, Z, [0, s, 0]]); lathe([[0.135, -0.05], [0, -0.05]], 40); lathe([[0.142, 0.07], [0.142, 0.092], [0.132, 0.098], [0.122, 0.09], [0.112, 0.066], [0.056, 0.058], [0.046, 0.082], [0.036, 0.09], [0, 0.092]], 48);
    for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; set(BLACK, [X, Z, [0, s, 0]], [0.085 * Math.cos(a), 0, 0.085 * Math.sin(a)]); pin(0.017, 0.05, 0.0655, 0.001, 16); }
  });
  part(cart, "tail", { shell: 1 }, () => {
    const arch = arc(REAR, AXLE, 0.295, 153.9, 13.7, 26);
    set(PAINT, "y"); extrude(tail.concat([[-1.1, 0.3]]), -0.48, 0.48, [], 0.05, 4);
    for (const s of [-1, 1]) { set(PAINT, [X, Z, [0, s, 0]]); extrude([...tail, ...arch], 0.4, 0.57, [], 0.035, 5); }
  });
  part(cart, "hood", { shell: 0.72 }, () => {
    set(PAINT, "y", [0, 0, 0], narrow);
    extrude([[1.17, 0.33], [1.2, 0.46], [1.17, 0.58], [1.06, 0.69], [0.9, 0.8], [0.78, 0.92], [0.7, 0.95], [0.66, 0.9], [0.62, 0.6], ...arc(FRONT, AXLE, 0.295, 145, 19, 24)], -0.57, 0.57, [], 0.03, 5);
    set(BLACK); cushion([1.19, 0, 0.39], [0.035, 0.46, 0.05], 0.03);
    for (const s of [-1, 1]) { set(LAMP, "z", [0, 0, 0]); cushion([1.115, 0.37 * s, 0.6], [0.045, 0.085, 0.042], 0.04); }
  });
  part(cart, "glass", { glass: true }, () => { set(GLASS); const [a, b, c, d] = [[0.7, -0.52, 0.95], [0.7, 0.52, 0.95], [0.5, 0.54, 1.77], [0.5, -0.54, 1.77]], n = unit([0.82, 0, 0.2]); quad(a, b, c, d, n, n, n, n); });

  // ---- Air engine, in inches: x back from the crank end, y to the steam chest side, z up from the top of the base plate ----
  const MID = 2.825, SHAFT = 1.15, BORE = 1.088, CRANK = 2.099, REAR_AXLE = 9.706, THROW = 0.375, ROD = 2.375, LIFT = 0.188, VALVE_ROD = 2.906, CHEST = 3.7625;
  // at: where it sits (moving parts turn about this point). run: how it moves.
  const E = (name, more, build) => part(engine, name, { inches: true, at: [0, 0, 0], ...more }, build);
  const hex = (axis, at, s = 1, long = 0.42) => {                       // hex head screw, head on the +s side
    const [U, V, W] = WAY[axis]; set(SCREW, [U, V, W.map((v) => v * s)], at);
    extrude(circle(0, 0, 0.15, 6), 0, 0.1, [], 0.014); pin(0.069, -long, 0.002, 0.01, 14);
  };

  E("base plate", {}, () => {
    set(ALUMINIUM);
    const holes = [];
    for (const a of [CRANK, REAR_AXLE]) for (const b of [2.109, 3.328]) for (const d of [-0.604, 0.604]) holes.push(circle(a + d, b, 0.07, 10));
    for (const a of [6.3, 8.4]) for (const b of [1.95, 4.138]) holes.push(circle(a, b, 0.07, 10));
    for (const a of [5.094, 5.794, 8.031, 8.731]) for (const b of [2.575, 3.075]) holes.push(circle(a, b, 0.07, 10));
    for (const [b, a] of [[1.269, 7.642], [0.869, 4.244], [4.569, 4.244]]) holes.push(circle(a, b, 0.15, 18));
    extrude(block(0, 12, 0, 5.438), -0.25, 0, holes, 0.094);
  });
  const bearing = (b) => {
    set(ALUMINIUM, "y", [0, b, 0]);
    const f = -SHAFT, w = 0.375, r = 0.125;
    extrude([[-0.75, f], [0.75, f], [0.75, f + 0.25], ...arc(w + r, f + 0.25 + r, r, 270, 180, 5), [w, 0.062], [w - 0.25, 0.312], [0.25 - w, 0.312], [-w, 0.062], ...arc(-w - r, f + 0.25 + r, r, 0, -90, 5), [-0.75, f + 0.25]], -0.125, 0.125, [circle(0, 0, 0.158, 28)]);
    for (const d of [-0.604, 0.604]) hex("z", [d, b, f + 0.25]);
  };
  const crank = (s) => {                                                // one half of the crank: disc, crank pin and threaded shaft
    set(ALUMINIUM, [X, Z, [0, s, 0]]); pin(0.6875, 0.172, 0.297, 0.014, 72); pin(0.21875, 0.29, 0.36, 0.012, 36);
    pin(0.15625, 0.35, 2.622, 0.02, 32);
    set(SCREW, [X, Z, [0, s, 0]]); lathe(Array.from({ length: 24 }, (_, i) => [i % 2 ? 0.145 : 0.158, 2.297 + i * 0.0141]), 24);
    set(ALUMINIUM, [X, Z, [0, s, 0]], [THROW, 0, 0]); pin(0.1875, 0.125, 0.18, 0.01, 28); pin(0.125, -0.003, 0.14, 0.006, 28);
  };
  const spoke = (r) => 0.075 + 0.16 * clamp((r - 0.5) / 0.47) ** 1.6;
  const flywheel = (s) => {                                             // Kieran's flywheel: five windows, five recessed spokes, domed hub
    const polar = (a, r) => [r * Math.cos(a), r * Math.sin(a)], radii = [0, 1, 2, 3, 4, 5, 6].map((i) => 0.49 + (0.48 * i) / 6), windows = [], pockets = [];
    for (let i = 0; i < 5; i++) {
      const c = TAU / 4 + (i * TAU) / 5, next = c + TAU / 5, wide = (r) => Math.asin(spoke(r) / r);
      windows.push([...radii.map((r) => polar(c + wide(r), r)), ...[1, 2, 3, 4, 5, 6, 7].map((k) => polar(mix(c + wide(0.99), next - wide(0.99), k / 8), 1)), ...radii.slice().reverse().map((r) => polar(next - wide(r), r)), ...[1, 2, 3].map((k) => polar(mix(next - wide(0.49), c + wide(0.49), k / 4), 0.49))]);
      const thin = (r) => Math.asin(mix(0.028, 0.154, (r - 0.49) / 0.435) / r), step = [0, 1, 2, 3, 4].map((k) => 0.49 + (0.435 * k) / 4);
      pockets.push([...step.map((r) => polar(c + thin(r), r)), ...step.slice().reverse().map((r) => polar(c - thin(r), r))]);
    }
    set(ALUMINIUM, [X, Z, [0, s, 0]]);
    extrude(circle(0, 0, 1.1, 96), 0, 0.17, windows, 0.012); extrude(circle(0, 0, 1.1, 96), 0.168, 0.375, [...windows, ...pockets], 0.012);
    lathe([[0.5, 0.2], [0.5, 0.385], ...Array.from({ length: 11 }, (_, i) => { const r = 0.495 - (0.337 * i) / 10; return [r, 0.385 + 0.055 * (1 - ((r - 0.33) / 0.17) ** 2)]; }), [0.158, 0.2]], 64);
    for (let i = 0; i < 5; i++) { const [u, v] = polar(TAU / 4 + (i * TAU) / 5, 0.3); set(HOLE, [X, Z, [0, s, 0]], [u, 0, v]); lathe([[0.05, 0.439], [0, 0.439]], 18); }
  };

  // Front crank: driven by the piston. The back axle has the same parts but nothing drives it.
  for (const s of [-1, 1]) E("main bearing", { at: [CRANK, 0, SHAFT] }, () => bearing(s < 0 ? 2.109 : 3.328));
  E("crankshaft", { at: [CRANK, MID, SHAFT], run: "crank" }, () => crank(-1));
  E("crankshaft", { at: [CRANK, MID, SHAFT], run: "crank" }, () => crank(1));
  E("flywheel", { at: [CRANK, MID - 2.247, SHAFT], run: "crank" }, () => flywheel(-1));
  E("flywheel", { at: [CRANK, MID + 2.247, SHAFT], run: "crank" }, () => flywheel(1));
  for (const s of [-1, 1]) E("main bearing", { at: [REAR_AXLE, 0, SHAFT] }, () => bearing(s < 0 ? 2.109 : 3.328));
  for (const s of [-1, 1]) E("crankshaft", { at: [REAR_AXLE, MID, SHAFT] }, () => crank(s));
  for (const s of [-1, 1]) E("flywheel", { at: [REAR_AXLE, MID + 2.247 * s, SHAFT] }, () => flywheel(s));

  E("connecting rod", { at: [CRANK, MID, SHAFT], run: "rod" }, () => {
    set(ALUMINIUM, "y"); extrude(circle(0, 0, 0.203, 40), -0.125, 0.125, [circle(0, 0, 0.126, 28)]);
    set(ALUMINIUM, "x"); pin(0.1095, 0.18, 2.03, 0.01, 24);
    for (const s of [-1, 1]) { set(ALUMINIUM, [X, Z, [0, s, 0]]); extrude([[1.99, -0.125], ...arc(ROD, 0, 0.156, -65, 65, 10), [1.99, 0.125]], 0.049, 0.125); }
    set(ALUMINIUM, "x"); extrude(rounded(-0.125, 0.125, -0.14, 0.14, 0.03), 1.98, 2.17);
    set(SCREW, "y", [ROD, 0, 0]); pin(0.044, -0.15, 0.15, 0.008, 14);
  });
  E("piston", { at: [CRANK, MID, BORE], run: "piston" }, () => {
    set(ALUMINIUM, "x"); pin(0.3998, 2.5, 2.75, 0.014, 56); pin(0.094, 0.1, 2.51, 0.006, 24);
    set(ALUMINIUM, "y"); extrude([...arc(0, 0, 0.12, 100, 260, 10), [0.2, -0.09], [0.2, 0.09]], -0.046, 0.046);
  });
  E("cylinder", {}, () => {
    set(ALUMINIUM, "x", [0, MID, BORE]);
    extrude(block(-0.75, 0.75, -0.625, 0.625), 5.538, 8.163, [circle(0, 0, 0.4, 48)], 0.016);
    for (const a of [7.07, 7.35, 7.63]) { set(HOLE, "y", [a, MID + 0.75, BORE]); lathe([[0.094, 0.002], [0, 0.002]], 20); }
  });
  const support = (a) => {                                              // holds one end of the cylinder
    set(ALUMINIUM, "x", [0, MID, 0]); extrude(block(-0.5, 0.5, 0, 1.712), a - 0.094, a + 0.094, [circle(0, BORE, 0.125, 24)]);
    set(ALUMINIUM, "z", [0, MID, 0]); extrude(block(a - 0.6, a + 0.6, -0.5, 0.5), 0, 0.25);
    for (const d of [-0.35, 0.35]) for (const b of [-0.25, 0.25]) hex("z", [a + d, MID + b, 0.25], 1, 0.4);
  };
  E("bottom bracket", {}, () => { support(5.444); for (const b of [-0.344, 0.344]) for (const z of [-0.468, 0.468]) hex("x", [5.35, MID + b, BORE + z], -1, 0.3); });
  E("bottom bracket", {}, () => { support(8.381); for (const b of [-0.344, 0.344]) for (const z of [-0.468, 0.468]) hex("x", [8.475, MID + b, BORE + z], 1, 0.35); });
  E("cylinder top cover", {}, () => { set(ALUMINIUM, "x", [0, MID, BORE]); extrude(block(-0.5, 0.5, -0.625, 0.625), 8.163, 8.288); pin(0.4, 8.101, 8.17, 0.008, 40); });
  const bracket = (b, holes) => {
    set(ALUMINIUM, "y", [7.35, b, 0]);
    extrude([[-1.25, 0], [1.25, 0], [1.25, 0.462], ...arc(0.9375, 0.587, 0.125, 270, 180, 5), [0.8125, 1.65], [0.75, 1.712], [-0.75, 1.712], [-0.8125, 1.65], ...arc(-0.9375, 0.587, 0.125, 0, -90, 5), [-1.25, 0.462]], -0.125, 0.125, holes);
    for (const d of [-1.05, 1.05]) hex("z", [7.35 + d, b, 0.462], 1, 0.7);
    for (const d of [-0.625, 0.625]) for (const z of [0.65, 1.525]) hex("y", [7.35 + d, b + (b < MID ? -0.125 : 0.125), z], b < MID ? -1 : 1);
  };
  E("left cylinder bracket", {}, () => bracket(1.95, []));
  E("right cylinder bracket", {}, () => bracket(4.138, [circle(0, 1.056, 0.325, 36)]));
  E("steam chest", {}, () => {
    set(ALUMINIUM, "y", [0, 3.575, BORE]); extrude(block(5.538, 8.163, -0.625, 0.625), 0, 0.375, [rounded(6.663, 8.038, -0.25, 0.25, 0.125)], 0.014);
    set(HOLE, "x", [0, CHEST, BORE]); lathe([[0, 5.536], [0.125, 5.536]], 24);
  });
  E("valve", { at: [7.35, CHEST, BORE], run: "valve" }, () => { set(BRASS, "y"); extrude(rounded(-0.469, 0.469, -0.25, 0.25, 0.125), -0.1875, 0.1875, [rounded(-0.28, 0.28, -0.094, 0.094, 0.09)]); });
  E("valve rod", { at: [7.35, CHEST, BORE], run: "valve" }, () => {
    set(ALUMINIUM, "x"); pin(0.07, -2.06, -0.4, 0.008, 18);
    for (const s of [-1, 1]) { set(ALUMINIUM, [X, Z, [0, s, 0]]); extrude([...arc(-2.345, 0, 0.14, 60, 300, 12), [-2.06, -0.125], [-2.06, 0.125]], 0.0635, 0.125); }
    set(ALUMINIUM, "x"); extrude(rounded(-0.125, 0.125, -0.125, 0.125, 0.03), -2.1, -2.03);
    set(SCREW, "y", [-2.345, 0, 0]); pin(0.046, -0.14, 0.14, 0.008, 14);
  });
  E("steam chest cover", {}, () => {
    set(ALUMINIUM, "y", [7.35, 3.95, BORE]); extrude(block(-0.8125, 0.8125, -0.625, 0.625), 0, 0.062, [circle(0, 0, 0.125, 24), ...[-0.625, 0.625].flatMap((d) => [-0.438, 0.438].map((z) => circle(d, z, 0.07, 12)))], 0.008);
  });
  const fitting = (axis, at) => { set(ALUMINIUM, axis, at); extrude(circle(0, 0, 0.18, 6), 0, 0.125, [circle(0, 0, 0.094, 20)], 0.014); pipe(0.125, 0.094, -0.188, 0.625, 0.01, 28); set(HOLE, axis, at); lathe([[0.094, 0.5], [0, 0.5]], 20); };
  E("intake", {}, () => fitting("y", [7.35, 4.012, BORE]));
  E("exhaust pipe", {}, () => fitting("z", [7.35, MID, BORE + 0.625]));

  E("cam plate", { at: [CRANK, CHEST - 0.0935, SHAFT], run: "cam" }, () => { set(ALUMINIUM, "y"); extrude(circle(LIFT, 0, 0.4375, 48), -0.031, 0.031, [circle(LIFT, 0.266, 0.056, 12), circle(LIFT, -0.266, 0.056, 12)], 0.008); });
  E("valve connecting rod", { at: [CRANK, CHEST, SHAFT], run: "follower" }, () => {
    set(ALUMINIUM, "y"); extrude(circle(0, 0, 0.4375, 56), -0.0615, 0.0615, [circle(0, 0, 0.375, 48)], 0.01);
    extrude([[0.42, -0.105], ...arc(VALVE_ROD, 0, 0.125, -57, 57, 10), [0.42, 0.105]], -0.0615, 0.0615, [], 0.01);
  });
  E("valve cam", { at: [CRANK, CHEST, SHAFT], run: "cam" }, () => {
    set(ALUMINIUM, "y", [LIFT, 0, 0]); pin(0.374, -0.0625, 0.0625, 0.006, 48); pin(0.4375, 0.0625, 0.125, 0.01, 48);
    set(ALUMINIUM, "y"); pin(0.25, 0.12, 0.375, 0.014, 36); hex("x", [0.25, 0.25, 0], 1, 0.1);
  });

  // Where a moving part is for a crank angle: [x, y, z, turn]. One crank angle drives everything.
  const slider = (r, length, a) => { const drop = BORE - SHAFT - r * Math.sin(a), tilt = Math.asin(drop / length); return [CRANK + r * Math.cos(a), SHAFT + r * Math.sin(a), tilt, CRANK + r * Math.cos(a) + length * Math.cos(tilt)]; };
  function pose(p, a) {
    const [x, y, z] = p.at, main = p.run === "rod" || p.run === "piston", lead = a + TAU / 4;                  // the valve runs a quarter turn ahead of the piston
    if (!p.run) return [x, y, z, 0];
    if (p.run === "crank") return [x, y, z, a];
    if (p.run === "cam") return [x, y, z, lead];
    const [px, pz, tilt, end] = main ? slider(THROW, ROD, a) : slider(LIFT, VALVE_ROD, lead);
    if (p.run === "rod" || p.run === "follower") return [px, y, pz, tilt];
    return [p.run === "piston" ? end : end + 2.345, y, z, 0];
  }

  // ======== Drawing ========
  const PLACE = `
    uniform vec4 move, seat; uniform float inches;
    void place(vec3 p, vec3 n, out vec3 at, out vec3 to) {
      float c = cos(move.w), s = sin(move.w);
      p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z); n.xz = vec2(c * n.x - s * n.z, s * n.x + c * n.z);
      p += move.xyz;
      at = p; to = n;
      if (inches > 0.5) { at = vec3(seat.x - (p.x - 6.0) * seat.w, seat.y + (p.y - ${MID}) * seat.w, seat.z + p.z * seat.w); to.x = -n.x; }
    }`;
  const program = (vertex, fragment) => window.createProgram(gl, "precision highp int; precision highp sampler2DShadow;", vertex, fragment);
  const depth = program(`in vec3 spot, facing; uniform mat4 light; ${PLACE} void main() { vec3 a, n; place(spot, facing, a, n); gl_Position = light * vec4(a, 1.0); }`, "void main() {}");
  const SOFT = `
    uniform sampler2DShadow sunMap, skyMap; uniform mat4 sunView, skyView;
    const vec2 DISC[12] = vec2[12](vec2(-.326,-.406), vec2(-.840,-.074), vec2(-.696,.457), vec2(-.203,.621), vec2(.962,-.195), vec2(.473,-.480), vec2(.519,.767), vec2(.185,-.893), vec2(.507,.064), vec2(.896,.412), vec2(-.322,-.933), vec2(-.792,-.598));
    float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    float open(sampler2DShadow map, mat4 view, vec3 p, float wide, float turn) {
      vec4 q = view * vec4(p, 1.0); vec3 s = q.xyz * 0.5 + 0.5; float a = hash(gl_FragCoord.xy) * 6.2832 + turn, sum = 0.0; mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a));
      for (int i = 0; i < 12; i++) sum += texture(map, vec3(s.xy + r * DISC[i] * wide, s.z));
      return sum / 12.0;
    }
    float open(sampler2DShadow map, mat4 view, vec3 p, float wide) { return open(map, view, p, wide, 0.0); }
    float fine(sampler2DShadow map, mat4 view, vec3 p, float wide) { return 0.5 * (open(map, view, p, wide, 0.0) + open(map, view, p, wide * 0.72, 2.6)); }`;
  const look = program(`in vec3 spot, facing; in float kind; uniform vec3 eye, spotAt; uniform mat3 basis; uniform vec4 lens; uniform vec2 way; ${PLACE}
    out vec3 at, to, own; flat out int what;
    void main() {
      place(spot, facing, at, to); own = spot; what = int(kind + 0.5);
      vec3 w = spotAt + basis * at; vec2 o = w.xy - eye.xy; float d = dot(o, way);
      gl_Position = vec4(lens.x * (o.x * way.y - o.y * way.x) + lens.z * d, lens.y * (w.z - eye.z) + lens.w * d, d * 1.0002 - 0.4, d);
    }`, `
    in vec3 at, to, own; flat in int what; out vec4 colour;
    uniform vec3 from, sun, key; uniform float quiet, shell, lamp, inPlate; ${SOFT}
    const vec3 COLOURS[11] = vec3[11](vec3(238,238,231), vec3(178,146,104), vec3(30,32,32), vec3(168,172,174), vec3(32,33,34), vec3(206,208,206), vec3(26,74,50), vec3(206,178,112), vec3(236,240,240), vec3(44,48,50), vec3(226,238,246));
    const float GLOSS[11] = float[11](.55, .10, .25, .9, .06, .6, .15, .5, .9, .7, 1.);
    float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }

    // Studio light for the engine: a large soft panel over the camera's shoulder, a long strip behind, and a dark floor
    vec3 studio(vec3 r, float blur, float lit) {
      float panel = smoothstep(.70 - blur, .93, dot(r, key)), strip = smoothstep(.55 - blur, .95, dot(r, normalize(vec3(-.35, -.75, .55))));
      float side = smoothstep(.72 - blur, .97, dot(r, normalize(vec3(.9, .35, .12))));
      vec3 c = mix(vec3(.055, .065, .066), vec3(.36, .40, .43), smoothstep(-.35, .95, r.z));
      return c + panel * mix(.22, 1., lit) * vec3(1.02, .99, .93) + strip * vec3(.55, .60, .64) + side * vec3(.42, .45, .48);
    }
    void main() {
      vec3 n = normalize(to), v = normalize(from - at); float facing = dot(n, v), turned = abs(facing);
      vec3 c; float alpha = 1.;
      if (what >= 20) {
        if (what == 23) { colour = vec4(vec3(.012, .015, .015), 1.); return; }
        float lit = fine(sunMap, sunView, at + n * .009, .0035), sky = fine(skyMap, skyView, at + n * .012, .03);
        float ao = mix(.42, 1., sky) * mix(.8, 1., n.z * .5 + .5);
        vec3 metal = what == 22 ? vec3(.93, .72, .36) : what == 21 ? vec3(.50, .52, .54) : vec3(.80, .815, .825);
        float brush = grain(own.xz * vec2(9., 160.) + own.y * 31.) - .5;
        vec3 r = reflect(-v, normalize(n + vec3(0., 0., brush * .05)));
        c = metal * (studio(r, .36, lit) * .78 + .46 * max(dot(n, key), 0.) * mix(.12, 1., lit) * vec3(1.1, 1.06, 1.) + .30 * turned * turned + .06) * ao * (1. + brush * .07);
        if (own.z < .01 && inPlate > .5) c *= .62;                              // a darker plate, so the engine stands off it
        c += pow(1. - turned, 4.) * vec3(.30, .34, .37) * ao;
        c = mix(c * .5, c, lamp);
        c = c / (1. + max(c - .78, 0.));                                     // keep highlights from clipping
      } else {
        bool glass = what == 10; vec3 base = COLOURS[what] / 255.; float gloss = GLOSS[what], up = n.z;
        if (what == 0 && abs(at.z - .475) < .012 && abs(n.y) > .8 && abs(at.y) > .4) base = vec3(26, 74, 50) / 255.;             // green coach line
        if (what == 1 && at.x > -1.05 && abs(n.y) < .5 && abs(mod(at.y + .53, .177) - .0885) > .085) base *= .72;                                 // seams
        float ao = mix(.45, 1., fine(skyMap, skyView, at + n * .03, .05)) * mix(.62, 1., smoothstep(.0, .5, at.z)), lit = max(dot(n, sun), 0.) * fine(sunMap, sunView, at + n * .018, .004);
        vec3 amb = mix(vec3(.37, .42, .33), vec3(.62, .68, .76), smoothstep(-.7, .8, up)), r = reflect(-v, n);
        c = base * ((amb + max(dot(n, key), 0.) * vec3(.30, .29, .26)) * ao + lit * vec3(.62, .58, .48));
        vec3 sky = mix(vec3(70, 104, 56), vec3(206, 226, 244), smoothstep(-.06, .10, r.z)) / 255.;
        float k = what == 3 ? .5 : (.04 + .96 * pow(1. - turned, 5.)) * gloss * 1.1 + gloss * .05;
        c = mix(c, sky, clamp(k * ao, 0., 1.)) + gloss * pow(max(dot(r, sun), 0.), 40.) * .55 * step(.02, lit);
        c = mix(c, (dot(c, vec3(.3, .59, .11)) * .8 + c * .2) * vec3(.34, .38, .39), quiet);                                      // the cart steps back
        float rim = pow(1. - turned, 2.2);
        alpha = glass ? .16 * (1. - .6 * quiet) : mix(1., .045 + .42 * rim, shell);
        if (shell > 0. && !glass) c = mix(c, vec3(.62, .70, .72) * (.35 + .8 * rim), shell);
      }
      colour = vec4(c * alpha, alpha);
    }`);
  const turf = program(`in vec3 spot; uniform vec3 eye, spotAt; uniform mat3 basis; uniform vec4 lens; uniform vec2 way; out vec3 at;
    void main() { at = vec3(spot.xy * 3.4, 0.0); vec3 w = spotAt + basis * at; vec2 o = w.xy - eye.xy; float d = dot(o, way); gl_Position = vec4(lens.x * (o.x * way.y - o.y * way.x) + lens.z * d, lens.y * (w.z - eye.z) + lens.w * d, d * 1.0002 - 0.4, d); }`, `
    in vec3 at; out vec4 colour; ${SOFT}
    void main() {
      float s = 1. - open(sunMap, sunView, at + vec3(0., 0., .01), .011), u = 1. - open(skyMap, skyView, at + vec3(0., 0., .02), .05);
      vec2 e = abs(at.xy) / 3.4; float a = (1. - (1. - s * .55) * (1. - u * .5)) * smoothstep(1., .75, max(e.x, e.y));
      colour = vec4(vec3(.055, .118, .04) * a, a);
    }`);

  const shape = gl.createVertexArray(); gl.bindVertexArray(shape);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 1, 24]].forEach(([i, n, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, at); });
  const patch = gl.createVertexArray(); gl.bindVertexArray(patch);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1, 1, 0]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const triangleCount = verts.length / 21; verts.length = 0;

  // The cart faces the camera at a three-quarter angle: heading 214 degrees, driving left and toward the viewer
  const HEADING = (214 * Math.PI) / 180, FWD = [Math.cos(HEADING), Math.sin(HEADING), 0], LEFT = [-FWD[1], FWD[0], 0];
  const facing = (F) => { const L = [-F[1], F[0], 0], toCart = (w) => unit([dot(w, F), dot(w, L), w[2]]); return { F, L, sun: toCart([-0.62, 0.6, 0.5]), key: toCart([-0.8, -0.42, 0.55]), toCart }; };
  const PARKED = facing(FWD), SUN = PARKED.sun, STUDIO = PARKED.toCart([-0.62, -0.72, 0.62]);
  let faces = PARKED;                                // which way it faces now, and the light as seen from it
  const BAY = [-0.73, 0.12, 0.348, 0.086];                                         // where the engine sits in the cart, and metres per inch (enlarged about three times)

  // Shadow pictures: one from the light and one from straight above, for the cart and for the engine
  function shadow(size, toward, centre, half, deep) {
    const map = gl.createTexture(), frame = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return aim({ size, map, frame, view: new Float32Array(16), centre, half, deep }, toward);
  }
  function aim(target, toward) {
    const { view, centre, half, deep } = target, U = unit(cross(Math.abs(toward[2]) > 0.9 ? Y : Z, toward)), V = cross(toward, U), rows = [[U, half], [V, half], [toward.map((v) => -v), deep]];
    rows.forEach(([axis, h], i) => { for (let j = 0; j < 3; j++) view[j * 4 + i] = axis[j] / h; view[12 + i] = -dot(axis, centre) / h; }); view[15] = 1;
    return target;
  }
  const cartSun = shadow(1024, SUN, [-0.1, 0, 0.8], 2.6, 6), cartSky = shadow(512, [0, 0, 1], [-0.1, 0, 0.8], 2.2, 2);
  const engineSun = shadow(1024, STUDIO, [-0.73, 0.12, 0.45], 1.05, 2), engineSky = shadow(512, [0, 0, 1], [-0.73, 0.12, 0.45], 1.05, 1.2);

  let fresh = false, angle = 0.6, speed = 0, paused = false, scene = null, running = false, last = 0;
  function run(u, p, roll) {
    if (p.inches) { gl.uniform4f(u.move, ...pose(p, angle)); gl.uniform4f(u.seat, ...BAY); }
    else gl.uniform4f(u.move, ...(p.at || [0, 0, 0]), p.rolls ? roll : 0);
    gl.uniform1f(u.inches, p.inches ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, p.first, p.count);
  }
  function cast(target, list) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame); gl.viewport(0, 0, target.size, target.size); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(depth.light, false, target.view);
    for (const p of list) run(depth, p, 0);
  }
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(depth.p); gl.bindVertexArray(shape); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
  cast(cartSun, cart.filter((p) => !p.glass)); cast(cartSky, cart.filter((p) => !p.glass && !p.roof));

  // The cart can be parked facing another way: `way` is the camera's turn when it looks straight over the hood
  let parked;
  function park(way) {
    if (way === parked) return;
    parked = way; faces = way === undefined ? PARKED : { ...facing([Math.sin(way), Math.cos(way), 0]), key: unit([-0.42, 0.8, 0.55]) };
    gl.useProgram(depth.p); gl.bindVertexArray(shape); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.POLYGON_OFFSET_FILL);
    cast(aim(cartSun, faces.sun), [...cart, ...(way === undefined ? [] : cab)].filter((p) => !p.glass));
  }

  function draw() {
    if (!scene) return;
    const { cam, W, H, x, y, roll, cut, dim, seat } = scene, { F: FWD, sun: SUN, key: KEY } = faces, seen = cut > 0.001;
    // Sit the cart on the slope of the ground
    const e = 0.6, z = ground(x, y), up = seat ? Z : unit([(ground(x - e, y) - ground(x + e, y)) / (2 * e), (ground(x, y - e) - ground(x, y + e)) / (2 * e), 1]);
    const fwd = unit(FWD.map((v, i) => v - up[i] * dot(FWD, up))), left = cross(up, fwd), spot = [x, y, z], eye = [cam.x, cam.y, cam.z], off = eye.map((v, i) => v - spot[i]);

    gl.bindVertexArray(shape); gl.disable(gl.BLEND); gl.depthMask(true);
    if (seen) { gl.useProgram(depth.p); gl.enable(gl.POLYGON_OFFSET_FILL); cast(engineSun, engine); cast(engineSky, engine); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.016 * dim, 0.036 * dim, 0.03 * dim, dim); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const lens = [(2 * cam.zoom) / W, (2 * cam.zoom) / H, (2 * cam.cx) / W - 1, 1 - (2 * cam.cy) / H];
    const lights = (u, a, b) => { [[a, 0, u.sunMap, u.sunView], [b, 1, u.skyMap, u.skyView]].forEach(([m, i, map, view]) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, m.map); gl.uniform1i(map, i); gl.uniformMatrix4fv(view, false, m.view); }); };
    const camera = (u) => { gl.useProgram(u.p); gl.uniform3fv(u.eye, eye); gl.uniform3fv(u.spotAt, spot); gl.uniform4fv(u.lens, lens); gl.uniform2f(u.way, Math.sin(cam.turn || 0), Math.cos(cam.turn || 0)); gl.uniformMatrix3fv(u.basis, false, [...fwd, ...left, ...up]); };

    camera(turf); lights(turf, cartSun, cartSky); gl.bindVertexArray(patch); gl.enable(gl.BLEND); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.depthMask(true);

    camera(look); gl.bindVertexArray(shape);
    gl.uniform3f(look.from, dot(off, fwd), dot(off, left), dot(off, up)); gl.uniform1f(look.lamp, cut); gl.uniform1f(look.quiet, 0); gl.uniform1f(look.shell, 0);
    if (seen) { gl.uniform3fv(look.sun, SUN); gl.uniform3fv(look.key, STUDIO); lights(look, engineSun, engineSky); gl.disable(gl.BLEND); for (const p of engine) { gl.uniform1f(look.inPlate, p === engine[0] ? 1 : 0); run(look, p, 0); } }

    // The cart in two layers: what stays solid, then the body panels that clear. Only the nearest surface of each layer shows.
    gl.uniform3fv(look.sun, SUN); gl.uniform3fv(look.key, KEY); lights(look, cartSun, cartSky);
    gl.uniform1f(look.quiet, 0.72 * cut);
    for (const layer of [[...cart, ...(seat ? cab : [])].filter((p) => !p.shell && !p.glass), cart.filter((p) => p.shell), cart.filter((p) => p.glass)]) {
      const paint = (p) => { gl.uniform1f(look.shell, (p.shell || 0) * cut); run(look, p, roll); };
      gl.colorMask(false, false, false, false); gl.disable(gl.BLEND); layer.forEach(paint);
      gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); layer.forEach(paint);
    }
  }

  // The engine turns by itself while it is on show. One turn takes about two and a half seconds.
  function tick(time) {
    const dt = Math.min((time - (last || time - 16)) / 1000, 0.05); last = time;
    const pace = scene && scene.cut > 0.5 && !paused ? 2.5 : 0;
    speed += (pace - speed) * (1 - Math.exp(-dt * 4)); if (Math.abs(speed) < 0.01 && !pace) speed = 0;
    angle = (angle + speed * dt) % TAU;
    if (!fresh) draw();
    fresh = false;
    running = Boolean(scene) && (speed > 0 || pace > 0);
    if (running) requestAnimationFrame(tick);
  }
  const wake = () => { if (!running && scene) { running = true; last = 0; requestAnimationFrame(tick); } };
  return {
    triangleCount,
    // state: { cam, W, H, x, y, roll, cut, dim }, or null when the cart is off screen. From the driver's seat, also `seat` and `way`.
    show(state) { scene = state; if (state) { if (state.seat) speed = 0; park(state.way); draw(); fresh = running; if (state.cut > 0.5 || speed) wake(); } else speed = 0; },
    pause(v) { paused = v; wake(); },
    BAY, FWD, LEFT, WHEEL,
  };
};
