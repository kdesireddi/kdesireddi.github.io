// The clubhouse as a blueprint: white lines on blue paper, drawn from the ground up. js/clubhouse.js shows it as the building's drawing.
// An invented building, so the drawing carries no dimensions or names.
// Same plan as js/clubhouse.js, in metres: x along the front, y out toward the fairway, z up from the floor.
window.createBlueprint = ({ gl, CAMERA }) => {
  const list = [], TAU = Math.PI * 2;
  let ink = 1, wide = 1.3;
  const pen = (strength, width) => { ink = strength; wide = width; };
  const luck = (i) => { const v = Math.sin(i * 91.7) * 4375.5; return v - Math.floor(v); };

  // ======== Drawing tools ========
  function line(a, b) {                                   // each line starts being drawn at `when`: low ones first
    const low = Math.min(a[2], b[2]), when = 0.68 * Math.min(1, Math.max(0, (low + 3) / 11)) + 0.32 * luck(list.length);
    list.push(...a, ...b, wide, ink, when);
  }
  const path = (points, closed = false) => { for (let i = 1; i < points.length; i++) line(points[i - 1], points[i]); if (closed) line(points[points.length - 1], points[0]); };
  // A flat outline pulled along an axis: its two ends and the edges between
  const LAY = { x: (u, v, w) => [w, u, v], y: (u, v, w) => [u, w, v], z: (u, v, w) => [u, v, w] };
  function solid(axis, outline, w0, w1) { const at = LAY[axis]; for (const w of [w0, w1]) path(outline.map(([u, v]) => at(u, v, w)), true); for (const [u, v] of outline) line(at(u, v, w0), at(u, v, w1)); }
  const box = (x0, x1, y0, y1, z0, z1) => solid("z", [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1);
  const ring = (x, y, z, r, n = 20, from = 0, to = TAU) => path(Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [x + r * Math.cos(a), y + r * Math.sin(a), z]; }));
  const over = (a, b, by) => { const l = Math.hypot(...a.map((v, i) => b[i] - v)), d = a.map((v, i) => ((b[i] - v) / l) * by); line(a.map((v, i) => v - d[i]), b.map((v, i) => v + d[i])); };      // runs on past both ends
  // A round pipe or duct along x or y: two edges and its joints
  function duct(a, b, r) {
    const alongX = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), up = Math.abs(b[2] - a[2]) > 1, side = up || !alongX ? [r, 0, 0] : [0, r, 0], n = Math.max(1, Math.round(Math.hypot(...a.map((v, i) => b[i] - v)) / 2.4));
    for (const s of [-1, 1]) { line(a.map((v, i) => v + s * side[i]), b.map((v, i) => v + s * side[i])); if (!up) line([a[0], a[1], a[2] + s * r], [b[0], b[1], b[2] + s * r]); }
    for (let k = 0; k <= n; k++) { const c = a.map((v, i) => v + ((b[i] - v) * k) / n); path(Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * TAU, u = r * Math.cos(t), v = r * Math.sin(t); return up ? [c[0] + u, c[1] + v, c[2]] : alongX ? [c[0], c[1] + u, c[2] + v] : [c[0] + u, c[1], c[2] + v]; })); }
  }

  // ======== The building ========
  const PITCH = 0.62, TOP = 4.2 + 8 * PITCH, roof = (x) => TOP - Math.abs(x) * PITCH, sides = [-1, 1];
  const gable = (half, eave, peak, thick) => [[-half, eave], [0, peak], [half, eave], [half, eave + thick], [0, peak + thick * 1.17], [-half, eave + thick]];

  // Setting-out lines that run past the corners, each front one ending in a bubble
  pen(0.5, 1);
  for (const y of [-6, 6]) over([-19, y, 0], [19, y, 0], 4.5);
  for (const x of [-18.5, -8, 8, 18.5]) { line([x, -10.5, 0], [x, 19.5, 0]); ring(x, 20.3, 0, 0.8); }
  line([-18.5, 17.6, 0], [18.5, 17.6, 0]); for (const x of [-18.5, -8, 8, 18.5]) line([x - 0.35, 17.25, 0], [x + 0.35, 17.95, 0]);

  // Main hall: walls (inside and outside faces), then the roof
  pen(1, 1.5);
  const hall = (e) => [[-8 + e, 0], [8 - e, 0], [8 - e, 4.2], [0, TOP - e], [-8 + e, 4.2]];
  solid("y", hall(0), -6, 6); solid("y", gable(9, 4.2 - PITCH, TOP, 0.26), -6.9, 8.45);
  pen(0.6, 1); solid("y", hall(0.24), -5.76, 5.76);
  // Front: glass wall, doors and the timber truss
  pen(0.85, 1.15);
  for (let i = -3; i <= 3; i++) for (const e of [-0.09, 0.09]) line([i * 2.3 + e, 6.1, 0], [i * 2.3 + e, 6.1, roof(i * 2.3) - 0.42]);
  for (const z of [0.12, 2.62, 2.78, 4.22, 4.38]) line([-6.95, 6.1, z], [6.95, 6.1, z]);
  for (const s of sides) { line([0, 6.1, 0.12], [s * 2.2, 6.1, 2.62]); line([s * 2.2, 6.1, 0.12], [0, 6.1, 2.62]); ring(0, 6.1, 0.02, 2.2, 10, s > 0 ? 0 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI); line([s * 0.02, 6.1, 0.02], [s * 0.02, 8.3, 0.02]); }
  for (const s of sides) {
    for (const e of [-0.13, 0.13]) { line([0, 7.93, 4.3 + e], [s * 3.6, 7.93, roof(3.6) - 0.35 + e]); line([s * 8.2, 7.93, 4.04 + e], [0, 7.93, 4.04 + e]); line([s * 0.14, 7.93, 4.2], [s * 0.14, 7.93, TOP - 0.3]); }
    box(s * 7.7 - 0.2, s * 7.7 + 0.2, 7.73, 8.13, 0.95, 3.9); box(s * 7.7 - 0.38, s * 7.7 + 0.38, 7.55, 8.31, 0, 0.95);
  }
  // Structure: five frames with tie rods, and purlins on one slope
  pen(0.42, 1);
  for (const y of [-5.5, -2.75, 0, 2.75, 5.5]) for (const s of sides) {
    for (const e of [0, 0.26]) { line([s * (7.6 - e), y, 0], [s * (7.6 - e), y, roof(7.6) - 0.3 - e]); line([s * (7.6 - e), y, roof(7.6) - 0.3 - e], [0, y, TOP - 0.3 - e * 1.2]); }
    line([s * 7.4, y, 4.1], [0, y, 4.75]); if (s > 0) line([0, y, 4.75], [0, y, TOP - 0.6]);
  }
  for (let x = 0.8; x < 8.9; x += 0.62) line([-x, -6.9, roof(x) + 0.14], [-x, 8.4, roof(x) + 0.14]);

  // Two wings
  for (const s of sides) {
    const at = (x, y, z) => [s * x, y, z], ridge = 6, mid = -0.5, slope = 0.6, head = (y) => ridge - Math.abs(y - mid) * slope;
    const X = (a, b) => (s > 0 ? [a, b] : [-a, -b]), wall = (e) => [[-5 + e, 0], [4 - e, 0], [4 - e, 3.3], [mid, ridge - e], [-5 + e, 3.3]];
    pen(1, 1.5); solid("x", wall(0), ...X(8, 18.5)); solid("x", [[-5.7, 2.88], [mid, ridge], [4.7, 2.88], [4.7, 3.1], [mid, ridge + 0.26], [-5.7, 3.1]], ...X(8, 19.2));
    pen(0.6, 1); solid("x", wall(0.24), ...X(8.1, 18.26));
    // Porch
    pen(0.85, 1.2); solid("x", [[3.9, 3.12], [7.9, 2.62], [7.9, 2.76], [3.9, 3.28]], ...X(8.95, 19.3));
    for (const p of [9.2, 12.5, 15.8, 18.9]) { box(s * p - 0.13, s * p + 0.13, 7.24, 7.5, 0.5, 2.4); box(s * p - 0.24, s * p + 0.24, 7.13, 7.61, 0, 0.52); }
    // Windows and doors
    const frame = (to, a, b, lo, hi, cut) => { path([to(a, lo), to(b, lo), to(b, hi), to(a, hi)], true); path([to(a + 0.12, lo + 0.12), to(b - 0.12, lo + 0.12), to(b - 0.12, hi - 0.12), to(a + 0.12, hi - 0.12)], true); for (const c of cut) line(to(a + (b - a) * c, lo), to(a + (b - a) * c, hi)); };
    pen(0.9, 1.15);
    for (const w of [9.5, 12.65, 15.8]) { frame((x, z) => at(x, 4.02, z), w, w + 2.3, 0.05, 2.5, [1 / 3, 2 / 3]); line(at(w, 4.02, 1.9), at(w + 2.3, 4.02, 1.9)); }
    for (const [a, b, lo, hi] of [[-3.6, -0.9, 0.7, 2.5], [-0.1, 2.6, 0.7, 2.5], [-1.4, 0.4, 3.5, 4.7]]) { frame((y, z) => at(18.52, y, z), a, b, lo, hi, [0.5]); line(at(18.52, a, (lo + hi) / 2), at(18.52, b, (lo + hi) / 2)); }
    for (const w of [10, 14.6]) frame((x, z) => at(x, -5.02, z), w, w + 1.8, 0.9, 2.4, [0.5]);
    // Rooms: partitions with a doorway each, and the doors' swings on the floor
    pen(0.6, 1);
    for (const e of [-0.07, 0.07]) { path([at(12 + e, -4.8, 0.01), at(12 + e, -1.5, 0.01)]); path([at(12 + e, -0.4, 0.01), at(12 + e, 3.8, 0.01)]); path([at(12 + e, -4.8, 3.2), at(12 + e, 3.8, 3.2)]); path([at(12, -1.3 + e, 0.01), at(14.4, -1.3 + e, 0.01)]); path([at(15.5, -1.3 + e, 0.01), at(18.3, -1.3 + e, 0.01)]); path([at(12, -1.3 + e, 3.2), at(18.3, -1.3 + e, 3.2)]); }
    for (const [x, y] of [[12, -1.5], [12, -0.4], [14.4, -1.3], [15.5, -1.3]]) line(at(x, y, 0), at(x, y, 2.15));
    line(at(12, -1.5, 2.15), at(12, -0.4, 2.15)); line(at(14.4, -1.3, 2.15), at(15.5, -1.3, 2.15));
    path(Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * (TAU / 4); return at(12 + 1.1 * Math.sin(t), -1.5 + 1.1 * Math.cos(t), 0.01); })); line(at(12, -1.5, 0.01), at(13.1, -1.5, 0.01));
    path(Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * (TAU / 4); return at(14.4 + 1.1 * Math.cos(t), -1.3 + 1.1 * Math.sin(t), 0.01); })); line(at(14.4, -1.3, 0.01), at(14.4, -0.2, 0.01));
    // Frame: roof trusses, studs along the back, and cross bracing at the corners
    pen(0.38, 1);
    for (let x = 8.6; x < 18.4; x += 1.22) { path([at(x, -4.9, 3.25), at(x, mid, ridge - 0.12), at(x, 3.9, 3.25)], true); path([at(x, -2.9, head(-2.9) - 0.1), at(x, -1.95, 3.25), at(x, mid, ridge - 0.12), at(x, 0.95, 3.25), at(x, 1.9, head(1.9) - 0.1)]); }
    for (let x = 8.4; x < 18.4; x += 0.61) line(at(x, -4.88, 0), at(x, -4.88, 3.25));
    pen(0.6, 1); for (const [a, b] of [[8.1, 9.4], [15, 15.7]]) { line(at(a, 3.9, 0), at(b, 3.9, 3.25)); line(at(b, 3.9, 0), at(a, 3.9, 3.25)); }
    line(at(18.45, -4.9, 0), at(18.45, -3.7, 3.25)); line(at(18.45, -3.7, 0), at(18.45, -4.9, 3.25));
  }
  // Chimney
  pen(0.9, 1.3); box(8.4, 10.2, -2.4, -0.9, 0, 9.5); box(8.25, 10.35, -2.55, -0.75, 9.45, 9.65); for (const x of [8.95, 9.65]) ring(x, -1.65, 9.75, 0.2, 14);

  // Ductwork, from the unit in the right wing
  pen(0.55, 1);
  box(14.1, 17.1, -4.4, -2.7, 0.12, 1.75); duct([14.95, -3.55, 1.75], [14.95, -3.55, 3.7], 0.32); duct([14.95, -3.55, 3.95], [14.95, -0.5, 3.95], 0.32); duct([17.6, -0.5, 3.95], [-17.2, -0.5, 3.95], 0.33);
  for (const x of [-4.4, 4.4]) { duct([x, -4.7, 3.95], [x, 4.8, 3.95], 0.26); for (const y of [-3.6, 1.4, 4.2]) ring(x, y, 3.2, 0.32, 14); }

  // Terrace, steps, planting and tables
  pen(0.8, 1.2); box(-19.4, 19.4, -6.8, 14.1, -0.6, 0);
  for (const s of sides) box(s * 3.9 - 0.3, s * 3.9 + 0.3, 13.9, 19.2, -2.2, 0.12);
  pen(0.55, 1);
  for (let i = 0; i < 13; i++) { const y = 14.45 + i * 0.36, z = -0.16 * (i + 1); line([-3.6, y, z], [3.6, y, z]); line([-3.6, y, z], [-3.6, y, z + 0.16]); line([3.6, y, z], [3.6, y, z + 0.16]); }
  for (const s of sides) box(s * 11.7 - 7.2, s * 11.7 + 7.2, 12.9, 13.7, 0, 0.85);
  for (const [x, y] of [[-15.6, 10.4], [-10.6, 10.9], [10.6, 10.9], [15.6, 10.4]]) { ring(x, y, 2.3, 1.65, 8); ring(x, y, 0.75, 0.55, 14); line([x, y, 0], [x, y, 3.1]); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; line([x, y, 3.02], [x + 1.65 * Math.cos(a), y + 1.65 * Math.sin(a), 2.3]); } }

  // ======== Showing it ========
  const program = (vertex, fragment) => window.createProgram(gl, "", vertex, fragment, ["a", "b", "ink"]);
  const paper = program("void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }", `
    uniform vec2 size; uniform float show, dots; out vec4 colour;
    float rule(vec2 p, float gap) { vec2 d = abs(fract(p / gap) - .5) * gap; return smoothstep(1.1, .2, gap * .5 - max(d.x, d.y)); }
    void main() {
      vec2 p = gl_FragCoord.xy / dots, u = gl_FragCoord.xy / size - .5;
      vec3 c = mix(vec3(.165, .515, .765), vec3(.115, .420, .665), smoothstep(.05, .85, length(u * vec2(1.1, 1.))));
      c += .050 * rule(p, 96.) + .020 * rule(p, 24.);
      colour = vec4(c * show, show);
    }`);
  const lines = program(`in vec3 a, b, ink; uniform vec3 stand; uniform mat3 basis; uniform vec2 size; uniform float dots, drawn; out float across, half_, strength; ${CAMERA}
    void main() {
      float g = clamp((drawn * 1.55 - ink.z) / .5, 0., 1.); g = g * g * (3. - 2. * g);
      vec4 p = onScreen(stand + basis * a, vec2(0.)), q = onScreen(stand + basis * mix(a, b, g), vec2(0.));
      vec2 way_ = (q.xy / q.w - p.xy / p.w) * size; float far = length(way_); vec2 n = far > 0. ? vec2(-way_.y, way_.x) / far : vec2(0.);
      half_ = ink.x * dots * .5; across = (gl_VertexID & 1) == 0 ? -(half_ + 1.) : half_ + 1.; strength = g > 0. ? ink.y : 0.;
      vec4 at = gl_VertexID < 2 ? p : q; at.xy += n * across * 2. / size * at.w; gl_Position = at;
    }`, `in float across, half_, strength; out vec4 colour;
    void main() { float k = clamp(half_ + .5 - abs(across), 0., 1.) * strength; colour = vec4(vec3(.93, .975, 1.) * k, k); }`);
  const blank = gl.createVertexArray(), sheet = gl.createVertexArray(), count = list.length / 9;
  gl.bindVertexArray(sheet); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
  for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(null); list.length = 0;

  // open: 0 = the finished building, 1 = the drawing. The lines go on first, over the building, then the paper comes up behind them.
  return (cam, lens, stand, basis, W) => {
    const open = cam.open, size = [gl.drawingBufferWidth, gl.drawingBufferHeight], dots = size[0] / W, t = Math.min(1, Math.max(0, (open - 0.2) / 0.5));
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(paper.p); gl.uniform2f(paper.size, ...size); gl.uniform1f(paper.dots, dots); gl.uniform1f(paper.show, t * t * (3 - 2 * t)); gl.bindVertexArray(blank); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(lines.p); gl.uniform2f(lines.size, ...size); gl.uniform1f(lines.dots, dots); gl.uniform1f(lines.drawn, open);
    gl.uniform3f(lines.eye, cam.x, cam.y, cam.z); gl.uniform4fv(lines.lens, lens); gl.uniform2f(lines.way, Math.sin(cam.turn || 0), Math.cos(cam.turn || 0)); gl.uniform3f(lines.stand, ...stand); gl.uniformMatrix3fv(lines.basis, false, basis);
    gl.bindVertexArray(sheet); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
  };
};
