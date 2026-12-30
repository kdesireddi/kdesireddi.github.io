// Shared by js/cutaway.js, js/clubhouse.js, js/blueprint.js and js/putter.js. No libraries.

// Prepares a material (a pair of shaders). The graphics card does the work in the background; nothing waits for it until the
// material is first used. Read `.p` for the program and any other name for that setting's place in it.
window.createProgram = (gl, head, vertex, fragment, corners = ["spot", "facing", "kind"]) => {
  const p = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, "#version 300 es\nprecision highp float;" + head + code); gl.compileShader(s); gl.attachShader(p, s); }
  corners.forEach((name, i) => gl.bindAttribLocation(p, i, name)); gl.linkProgram(p);
  let checked = false;
  return new Proxy({}, { get: (known, name) => {
    if (!checked) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join("\n") || "shader"); checked = true; }
    return name === "p" ? p : name in known ? known[name] : (known[name] = gl.getUniformLocation(p, name));
  } });
};

// Builds 3D shapes out of triangles
window.createShapes = () => {
  const TAU = Math.PI * 2, clamp = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // ======== Building shapes ========
  // Triangles go into one list; each part is a stretch of it. `set` picks the material, which way the shape points, and where it sits.
  const verts = [], X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  const WAY = { x: [Y, Z, X], y: [X, Z, Y], z: [X, Y, Z] };
  let mat = 0, way = WAY.z, home = [0, 0, 0], bend = null;
  const set = (material, axis = "z", at = [0, 0, 0], warp = null) => { mat = material; way = WAY[axis] || axis; home = at; bend = warp; };
  function put(p, n) {
    const [U, V, W] = way, a = p[0], b = p[1], c = p[2], d = n[0], e = n[1], f = n[2];      // written out in full: this runs a few hundred thousand times
    const x = home[0] + U[0] * a + V[0] * b + W[0] * c, y = home[1] + U[1] * a + V[1] * b + W[1] * c, z = home[2] + U[2] * a + V[2] * b + W[2] * c;
    const i = U[0] * d + V[0] * e + W[0] * f, j = U[1] * d + V[1] * e + W[1] * f, k = U[2] * d + V[2] * e + W[2] * f;
    if (!bend) { verts.push(x, y, z, i, j, k, mat); return; }
    const q = [x, y, z], m = [i, j, k];
    bend(q, m);
    verts.push(q[0], q[1], q[2], m[0], m[1], m[2], mat);
  }
  const quad = (a, b, c, d, na, nb, nc, nd) => { put(a, na); put(b, nb); put(c, nc); put(a, na); put(c, nc); put(d, nd); };

  // Spin a profile of [radius, height] points around the axis. Listed bottom, outside, top.
  function lathe(profile, sides = 48) {
    const flat = profile.slice(1).map(([r, h], i) => { const dr = r - profile[i][0], dh = h - profile[i][1], l = Math.hypot(dr, dh) || 1; return [dh / l, -dr / l]; });
    const at = (i, j) => { const a = flat[i], b = flat[j]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.75) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    for (let i = 0; i < flat.length; i++) {
      const [r0, h0] = profile[i], [r1, h1] = profile[i + 1], n0 = at(i, i - 1), n1 = at(i, i + 1);
      for (let k = 0; k < sides; k++) {
        const [c, s, d, t] = [Math.cos((TAU * k) / sides), Math.sin((TAU * k) / sides), Math.cos((TAU * (k + 1)) / sides), Math.sin((TAU * (k + 1)) / sides)];
        quad([r0 * c, r0 * s, h0], [r0 * d, r0 * t, h0], [r1 * d, r1 * t, h1], [r1 * c, r1 * s, h1], [n0[0] * c, n0[0] * s, n0[1]], [n0[0] * d, n0[0] * t, n0[1]], [n1[0] * d, n1[0] * t, n1[1]], [n1[0] * c, n1[0] * s, n1[1]]);
      }
    }
  }
  const pin = (r, h0, h1, e = 0.012, sides = 32) => lathe([[0, h0], [r - e, h0], [r, h0 + e], [r, h1 - e], [r - e, h1], [0, h1]], sides);
  const pipe = (r, inner, h0, h1, e = 0.012, sides = 32) => lathe([[inner, h1], [inner, h0], [r - e, h0], [r, h0 + e], [r, h1 - e], [r - e, h1], [inner, h1]], sides);
  function rod(a, b, r, r2 = r, sides = 14) {         // from a to b with rounded ends
    const W = unit([0, 1, 2].map((i) => b[i] - a[i])), U = unit(cross(Math.abs(W[2]) > 0.9 ? X : Z, W)), l = Math.hypot(...[0, 1, 2].map((i) => b[i] - a[i])), keep = way, line = [];
    for (let i = 0; i <= 4; i++) line.push([r * Math.sin((i * TAU) / 16), -r * Math.cos((i * TAU) / 16)]);
    for (let i = 0; i <= 4; i++) line.push([r2 * Math.cos((i * TAU) / 16), l + r2 * Math.sin((i * TAU) / 16)]);
    way = [U, cross(W, U), W]; home = a; lathe(line, sides); way = keep; home = [0, 0, 0];
  }

  // Cut a flat outline (with holes) into triangles
  const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  function triangles(outline, holes) {
    let loop = outline.slice();
    const crosses = (p, q, a, b) => p !== a && p !== b && q !== a && q !== b && turn(p, q, a) * turn(p, q, b) < 0 && turn(a, b, p) * turn(a, b, q) < 0;
    const rest = holes.slice().sort((a, b) => Math.max(...b.map((p) => p[0])) - Math.max(...a.map((p) => p[0])));
    for (const [n, hole] of rest.entries()) {             // join each hole to the outline with a cut
      const s = hole.reduce((m, p, i) => (p[0] > hole[m][0] ? i : m), 0), from = hole[s], walls = [loop, ...rest.slice(n)];
      const near = loop.map((p, i) => [Math.hypot(p[0] - from[0], p[1] - from[1]), i]).sort((a, b) => a[0] - b[0]);
      const inside = (i) => { const b = loop[i], a = loop[(i + loop.length - 1) % loop.length], c = loop[(i + 1) % loop.length], l = turn(a, b, from) > 0, r = turn(b, c, from) > 0; return turn(a, b, c) > 0 ? l && r : l || r; };
      const [, at] = near.find(([, i]) => inside(i) && walls.every((w) => w.every((p, k) => !crosses(from, loop[i], p, w[(k + 1) % w.length])))) || near[0];
      loop = [...loop.slice(0, at + 1), ...hole.slice(s), ...hole.slice(0, s + 1), ...loop.slice(at)];
    }
    const out = [], left = loop.slice();
    const same = (p, q) => p[0] === q[0] && p[1] === q[1];
    for (let guard = 0; left.length > 3 && guard < 4000; guard++) {
      let ear = -1;
      for (let i = 0; i < left.length && ear < 0; i++) {
        const a = left[(i + left.length - 1) % left.length], b = left[i], c = left[(i + 1) % left.length];
        if (turn(a, b, c) <= 1e-12) continue;
        if (!left.some((p) => !same(p, a) && !same(p, b) && !same(p, c) && turn(a, b, p) >= 0 && turn(b, c, p) >= 0 && turn(c, a, p) >= 0)) ear = i;
      }
      if (ear < 0) ear = Math.max(0, left.findIndex((b, i) => Math.abs(turn(left[(i + left.length - 1) % left.length], b, left[(i + 1) % left.length])) <= 1e-12));
      out.push(left[(ear + left.length - 1) % left.length], left[ear], left[(ear + 1) % left.length]);
      left.splice(ear, 1);
    }
    return [...out, ...left];
  }

  // Pull a flat outline from w0 to w1, with eased edges
  function extrude(outline, w0, w1, holes = [], e = 0.012, steps = 1) {
    const loops = [area(outline) < 0 ? outline.slice().reverse() : outline, ...holes.map((l) => (area(l) > 0 ? l.slice().reverse() : l))].map((l) => {
      const edge = l.map((p, i) => { const q = l[(i + 1) % l.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / d, (p[0] - q[0]) / d]; });
      return l.map((p, i) => {
        const a = edge[(i + l.length - 1) % l.length], b = edge[i], c = a[0] * b[0] + a[1] * b[1], k = Math.min(1 / (1 + c), 1.2), s = [a[0] + b[0], a[1] + b[1]], len = Math.hypot(...s) || 1;
        return { p, in: [-s[0] * k, -s[1] * k], before: c > 0.75 ? [s[0] / len, s[1] / len] : a, after: c > 0.75 ? [s[0] / len, s[1] / len] : b };
      });
    });
    const layers = [];
    for (let i = steps; i >= 0; i--) { const a = (i / steps) * (TAU / 4); layers.push([e * (1 - Math.cos(a)), w0 + e * (1 - Math.sin(a)), Math.cos(a), -Math.sin(a)]); }
    for (let i = 0; i <= steps; i++) { const a = (i / steps) * (TAU / 4); layers.push([e * (1 - Math.cos(a)), w1 - e * (1 - Math.sin(a)), Math.cos(a), Math.sin(a)]); }
    const spot = (v, l) => [v.p[0] + v.in[0] * l[0], v.p[1] + v.in[1] * l[0], l[1]], lean = (n, l) => [n[0] * l[2], n[1] * l[2], l[3]];
    for (const l of loops) l.forEach((v, i) => {
      const q = l[(i + 1) % l.length];
      for (let k = 1; k < layers.length; k++) { const a = layers[k - 1], b = layers[k]; quad(spot(v, a), spot(q, a), spot(q, b), spot(v, b), lean(v.after, a), lean(q.before, a), lean(q.before, b), lean(v.after, b)); }
    });
    const [face, ...cuts] = loops.map((l) => l.map((v) => spot(v, layers[0]).slice(0, 2)));
    const flat = triangles(face, cuts);
    for (const p of flat) put([p[0], p[1], w0], [0, 0, -1]);
    for (const p of flat) put([p[0], p[1], w1], [0, 0, 1]);
  }
  const circle = (x, y, r, n = 24, from = 0.11) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(from + (TAU * i) / n), y + r * Math.sin(from + (TAU * i) / n)]);
  const arc = (x, y, r, a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [x + r * Math.cos(t), y + r * Math.sin(t)]; });
  const block = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const rounded = (u0, u1, v0, v1, r) => [...arc(u1 - r, v1 - r, r, 0, 90, 5), ...arc(u0 + r, v1 - r, r, 90, 180, 5), ...arc(u0 + r, v0 + r, r, 180, 270, 5), ...arc(u1 - r, v0 + r, r, 270, 360, 5)];

  // Box with rounded edges, tilted about the side-to-side axis
  function cushion(at, half, r, tilt = 0, middle = 1) {
    const ticks = half.map((h) => { const t = []; for (let i = 0; i <= 4; i++) t.push(-h + r * (1 - Math.cos((i / 4) * (TAU / 4)))); for (let i = 1; i < middle; i++) t.push(mix(-h + r, h - r, i / middle)); for (let i = 4; i >= 0; i--) t.push(h - r * (1 - Math.cos((i / 4) * (TAU / 4)))); return t; });
    const c = Math.cos(tilt), s = Math.sin(tilt), rot = ([x, y, z]) => [x * c - z * s, y, x * s + z * c];
    const spot = (q) => { const inner = q.map((v, i) => Math.max(-half[i] + r, Math.min(half[i] - r, v))), n = unit(q.map((v, i) => v - inner[i])); return [rot(inner.map((v, i) => v + n[i] * r)).map((v, i) => v + at[i]), rot(n)]; };
    for (let k = 0; k < 3; k++) for (const side of [-1, 1]) {
      const a = (k + 1) % 3, b = (k + 2) % 3, make = (i, j) => { const q = [0, 0, 0]; q[k] = side * half[k]; q[a] = ticks[a][i]; q[b] = ticks[b][j]; return spot(q); };
      for (let i = 1; i < ticks[a].length; i++) for (let j = 1; j < ticks[b].length; j++) { const p = [make(i - 1, j - 1), make(i, j - 1), make(i, j), make(i - 1, j)]; quad(...p.map((q) => q[0]), ...p.map((q) => q[1])); }
    }
  }

  // `verts` holds seven numbers a corner: position, facing, material
  return { verts, set, put, quad, lathe, pin, pipe, rod, extrude, circle, arc, block, rounded, cushion, TAU, WAY, X, Y, Z, clamp, mix, dot, unit, cross };
};
