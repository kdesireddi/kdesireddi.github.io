// The clubhouse beside the last stretch of fairway, in 3D. An invented building, shown for illustration only.
// js/flight.js draws it between the trees behind it and the trees in front of it.
window.createClubhouse = ({ gl, ground, CAMERA, LOOK }) => {
  const { verts, set, quad, lathe, pin, rod, extrude, circle, block, cushion, TAU, Y, Z, dot, unit, cross } = window.createShapes();

  // Where it stands: the middle of the main hall, and the way its front faces. Must match CLUB in tools/bake_course.py.
  const AT = [43, 322], OUT = unit([-0.94, -0.342, 0]), ALONG = [-OUT[1], OUT[0], 0];
  const plan = (x, y) => [AT[0] + ALONG[0] * x + OUT[0] * y, AT[1] + ALONG[1] * x + OUT[1] * y];
  const soil = (x, y) => ground(...plan(x, y));
  let floor = -99;
  for (let x = -19; x <= 19; x += 2) for (let y = -6; y <= 14; y += 2) floor = Math.max(floor, soil(x, y));
  floor += 0.25;

  // ======== Building it, in metres: x along the front (positive toward the tee), y out toward the fairway, z up from the floor ========
  const SIDING = 0, ROOF = 1, TIMBER = 2, STONE = 3, WINDOW = 4, FRAME = 5, HEDGE = 6, CANVAS = 7, GREEN = 8, PAVING = 9, TRIM = 10;
  const box = (material, x0, x1, y0, y1, z0, z1, e = 0.02) => { set(material); extrude(block(x0, x1, y0, y1), z0, z1, [], e); };
  const DEEP = -5;

  // Stone base, paved terrace, and steps down to the lawn
  box(STONE, -19.2, 19.2, -6.6, 13.9, DEEP, -0.06, 0.04);
  box(PAVING, -19.4, 19.4, -6.8, 14.1, -0.08, 0, 0.03);
  const steps = Math.min(16, Math.max(2, Math.ceil((-(soil(0, 17) - floor)) / 0.16)));
  for (let i = 0; i < steps; i++) box(PAVING, -3.6, 3.6, 14.05 + i * 0.36, 14.45 + i * 0.36, DEEP, -0.16 * (i + 1), 0.015);
  for (const s of [-1, 1]) box(STONE, s * 3.9 - 0.3, s * 3.9 + 0.3, 13.9, 14.6 + steps * 0.36, DEEP, 0.12, 0.04);

  // Main hall: a tall gable with a glass front
  const PITCH = 0.62, TOP = 4.2 + 8 * PITCH;
  set(SIDING, "y"); extrude([[-8, 0], [8, 0], [8, 4.2], [0, TOP], [-8, 4.2]], -6, 6, [], 0.02);
  const gable = (half, eave, peak, thick) => [[-half, eave], [0, peak], [half, eave], [half, eave + thick], [0, peak + thick * 1.17], [-half, eave + thick]];
  set(ROOF, "y"); extrude(gable(9, 4.2 - PITCH, TOP, 0.24), -6.9, 8.4, [], 0.02);
  set(TRIM, "y"); extrude(gable(9.04, 4.2 - PITCH - 0.1, TOP - 0.1, 0.3), 8.36, 8.52, [], 0.02);
  const under = (x) => TOP - Math.abs(x) * PITCH - 0.42;
  set(WINDOW, "y"); extrude([[-6.9, 0.12], [6.9, 0.12], [6.9, under(6.9)], [0, under(0)], [-6.9, under(6.9)]], 6.0, 6.06, [], 0.01);
  for (let i = -3; i <= 3; i++) box(TIMBER, i * 2.3 - 0.1, i * 2.3 + 0.1, 5.98, 6.3, 0, under(i * 2.3) + 0.05);
  for (const z of [0.12, 2.7, 4.3]) box(TIMBER, -6.95, 6.95, 5.98, 6.24, z - 0.08, z + 0.08);
  set(TIMBER, "y"); extrude(gable(7.1, under(7.1), under(0), 0.22), 5.98, 6.32, [], 0.02);
  // Timber truss under the front of the roof
  set(TIMBER, "y"); extrude(gable(8.3, 4.2 - 0.3 * PITCH - 0.34, TOP - 0.34, 0.3), 7.75, 8.1, [], 0.03);
  box(TIMBER, -8.2, 8.2, 7.78, 8.08, 3.88, 4.2); box(TIMBER, -0.16, 0.16, 7.8, 8.06, 4.1, TOP - 0.3);
  for (const s of [-1, 1]) {
    set(TIMBER); rod([0, 7.93, 4.3], [s * 3.6, 7.93, TOP - 3.6 * PITCH - 0.35], 0.12, 0.12, 8);
    box(TIMBER, s * 7.7 - 0.2, s * 7.7 + 0.2, 7.73, 8.13, 0.9, 3.9, 0.03); box(STONE, s * 7.7 - 0.38, s * 7.7 + 0.38, 7.55, 8.31, 0, 0.95, 0.04);
  }

  // Two lower wings, each with a porch
  for (const s of [-1, 1]) {
    const x = (a, b) => (s > 0 ? [a, b] : [-b, -a]), ridge = 3.3 + 4.5 * 0.6, mid = -0.5;
    set(SIDING, "x"); extrude([[-5, 0], [4, 0], [4, 3.3], [mid, ridge], [-5, 3.3]], ...x(7.8, 18.5), [], 0.02);
    const roof = (o, t) => [[-5.7 - o, 3.3 - 0.42], [mid, ridge], [4.7 + o, 3.3 - 0.42], [4.7 + o, 3.3 - 0.42 + t], [mid, ridge + t * 1.16], [-5.7 - o, 3.3 - 0.42 + t]];
    set(ROOF, "x"); extrude(roof(0, 0.22), ...x(7.8, 19.2), [], 0.02);
    set(TRIM, "x"); extrude(roof(0.03, 0.26).map(([a, b]) => [a, b - 0.08]), ...x(19.16, 19.3), [], 0.015);
    set(ROOF, "x"); extrude([[3.9, 3.12], [7.9, 2.62], [7.9, 2.76], [3.9, 3.28]], ...x(8.95, 19.3), [], 0.015);
    box(TIMBER, ...x(9, 19.1), 7.25, 7.5, 2.38, 2.64);
    for (const p of [9.2, 12.5, 15.8, 18.9]) { box(TIMBER, ...x(p - 0.13, p + 0.13), 7.24, 7.5, 0.5, 2.4); box(STONE, ...x(p - 0.24, p + 0.24), 7.13, 7.61, 0, 0.55, 0.03); }
    for (const w of [9.5, 12.65, 15.8]) {
      box(WINDOW, ...x(w, w + 2.3), 4, 4.05, 0.12, 2.5, 0.01);
      for (const f of [w, w + 0.767, w + 1.533, w + 2.3]) box(FRAME, ...x(f - 0.04, f + 0.04), 4, 4.11, 0.1, 2.54, 0.01);
      for (const z of [0.12, 1.9, 2.5]) box(FRAME, ...x(w - 0.04, w + 2.34), 4, 4.11, z - 0.04, z + 0.04, 0.01);
      box(TRIM, ...x(w - 0.16, w + 2.46), 3.98, 4.07, 2.54, 2.72, 0.01);
    }
    // End wall
    const e = (a, b) => (s > 0 ? [18.5 + a, 18.5 + b] : [-18.5 - b, -18.5 - a]);
    for (const [a, b, lo, hi] of [[-3.6, -0.9, 0.7, 2.5], [-0.1, 2.6, 0.7, 2.5], [-1.4, 0.4, 3.5, 4.7]]) {
      box(WINDOW, ...e(0, 0.05), a, b, lo, hi, 0.01);
      for (const f of [a, (a + b) / 2, b]) box(FRAME, ...e(0, 0.1), f - 0.04, f + 0.04, lo - 0.04, hi + 0.04, 0.01);
      for (const z of [lo, hi]) box(FRAME, ...e(0, 0.1), a - 0.04, b + 0.04, z - 0.04, z + 0.04, 0.01);
      box(TRIM, ...e(0, 0.14), a - 0.18, b + 0.18, lo - 0.18, lo - 0.05, 0.01); box(TRIM, ...e(0, 0.09), a - 0.16, b + 0.16, hi + 0.04, hi + 0.2, 0.01);
    }
    box(TRIM, ...e(-0.02, 0.05), -5.05, -4.75, 0, 3.2); box(TRIM, ...e(-0.02, 0.05), 3.75, 4.05, 0, 3.2);
  }
  box(STONE, 8.4, 10.2, -2.4, -0.9, 0, 9.5, 0.04); box(PAVING, 8.25, 10.35, -2.55, -0.75, 9.45, 9.65, 0.03);       // chimney
  for (const x of [8.95, 9.65]) { set(FRAME, "z", [x, -1.65, 0]); pin(0.2, 9.6, 10, 0.03, 14); }

  // Terrace: hedges along its edge, tables and umbrellas
  for (const s of [-1, 1]) { set(HEDGE); cushion([s * 11.7, 13.3, 0.42], [7.2, 0.42, 0.44], 0.14, 0, 1); }
  for (const [x, y, shade] of [[-15.6, 10.4, CANVAS], [-10.6, 10.9, GREEN], [10.6, 10.9, CANVAS], [15.6, 10.4, GREEN]]) {
    set(shade, "z", [x, y, 0]); lathe([[1.62, 2.24], [1.65, 2.4], [0.04, 3.02]], 8); set(TIMBER, "z", [x, y, 0]); pin(0.035, 0, 3.12, 0.01, 8);
    set(FRAME, "z", [x, y, 0]); pin(0.55, 0.7, 0.75, 0.01, 20); pin(0.22, 0, 0.05, 0.01, 12);
    for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4 + 0.5, cx = x + 1.05 * Math.cos(a), cy = y + 1.05 * Math.sin(a); set(TIMBER, "z", [0, 0, 0]); cushion([cx, cy, 0.42], [0.24, 0.24, 0.03], 0.02); cushion([cx + 0.24 * Math.cos(a), cy + 0.24 * Math.sin(a), 0.72], [0.12, 0.12, 0.22], 0.03); }
  }
  // Shrubs round the foot of the walls
  const luck = (i) => { const v = Math.sin(i * 91.7) * 4375.5; return v - Math.floor(v); };
  const bush = (x, y, r, i) => { set(HEDGE, "z", [x, y, soil(x, y) - floor + r * 0.55]); lathe([0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => { const a = -TAU / 4 + (k / 8) * (TAU / 2), wob = 1 + 0.035 * Math.sin(k * 1.4 + i); return [Math.max(0, r * Math.cos(a) * wob), r * 0.82 * Math.sin(a)]; }), 14); };
  let n = 0;
  for (let x = 4.9; x < 19; x += 1.05) for (const s of [-1, 1]) bush(s * (x + 0.3 * luck(++n)), 14.7 + 0.35 * luck(n + 40), 0.5 + 0.26 * luck(n + 80), n);
  for (let y = -6; y < 13.5; y += 1.1) for (const s of [-1, 1]) bush(s * (20 + 0.3 * luck(++n)), y, 0.5 + 0.3 * luck(n + 80), n);

  // ======== Drawing ========
  const program = (vertex, fragment) => window.createProgram(gl, "precision highp int; precision highp sampler2DShadow;", vertex, fragment);
  const SUN = [-0.62, 0.6, 0.5], sun = unit([dot(SUN, ALONG), dot(SUN, OUT), SUN[2]]);
  const SOFT = `
    uniform sampler2DShadow sunMap, skyMap; uniform mat4 sunView, skyView;
    const vec2 DISC[12] = vec2[12](vec2(-.326,-.406), vec2(-.840,-.074), vec2(-.696,.457), vec2(-.203,.621), vec2(.962,-.195), vec2(.473,-.480), vec2(.519,.767), vec2(.185,-.893), vec2(.507,.064), vec2(.896,.412), vec2(-.322,-.933), vec2(-.792,-.598));
    float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    float open(sampler2DShadow map, mat4 view, vec3 p, float wide) {
      vec3 s = (view * vec4(p, 1.0)).xyz * 0.5 + 0.5; float a = hash(gl_FragCoord.xy) * 6.2832, sum = 0.0; mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a));
      for (int i = 0; i < 12; i++) sum += texture(map, vec3(s.xy + r * DISC[i] * wide, s.z));
      return sum / 12.0;
    }`;
  const WORLD = `uniform vec3 stand; uniform mat3 basis; ${CAMERA}`;
  const depth = program("in vec3 spot; uniform mat4 light; void main() { gl_Position = light * vec4(spot, 1.0); }", "void main() {}");
  const look = program(`in vec3 spot, facing; in float kind; out vec3 at, to, seen; out float far; flat out int what; ${WORLD}
    void main() { vec3 w = stand + basis * spot; at = spot; to = facing; what = int(kind + .5); seen = (eye - w) * basis; gl_Position = onScreen(w, vec2(0.)); far = gl_Position.w; }`, `
    in vec3 at, to, seen; in float far; flat in int what; out vec4 colour; uniform vec3 sun; ${SOFT} ${LOOK}
    float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(hash(i * 7.1), hash((i + vec2(1, 0)) * 7.1), f.x), mix(hash((i + vec2(0, 1)) * 7.1), hash((i + vec2(1, 1)) * 7.1), f.x), f.y); }
    // A thin line every \`gap\` metres, softened (and faded out) by how small it is on screen
    float line(float v, float gap, float wide) { float w = fwidth(v) + 1e-5, d = abs(fract(v / gap + .5) - .5) * gap; return (1. - smoothstep(wide - w * .5, wide + w, d)) * clamp(wide * 2.5 / w, 0., 1.) * smoothstep(.5, .2, w / gap); }
    void main() {
      vec3 n = normalize(to), v = normalize(seen), r = reflect(-v, n); float side = abs(n.x) > abs(n.y) ? at.y : at.x;
      float lit = max(dot(n, sun), 0.) * open(sunMap, sunView, at + n * .06, .0016), sky = open(skyMap, skyView, at + n * .12, .022);
      float ao = mix(.60, 1., sky) * mix(.78, 1., smoothstep(0., 1.4, at.z)), gloss = .05; vec3 c;
      if (what == 0) c = vec3(.95, .95, .925) * (1. - .20 * line(side, .42, .028));
      else if (what == 1) { float run = abs(n.x) > abs(n.y) ? at.y : at.x; c = vec3(.205, .22, .225) * (1. + .55 * line(run, .55, .025)) * (.94 + .12 * grain(vec2(run * 1.8, at.z * .6))); gloss = .30; }
      else if (what == 2) c = vec3(.60, .40, .235) * (.86 + .28 * grain(vec2(side * 9. + at.z, at.z * 1.2 + side)));
      else if (what == 3) {
        float row = floor(at.z / .32), shift = hash(vec2(row, 3.)) * 1.7, u = side + shift, cell = floor(u / .78);
        c = mix(vec3(.60, .575, .53), vec3(.44, .43, .41), hash(vec2(cell + 11., row + 5.))) * (.88 + .24 * grain(vec2(side, at.z) * 7.));
        c *= 1. - .42 * max(line(at.z, .32, .012), line(u, .78, .012) * step(abs(n.z), .5));
      }
      else if (what == 5) c = vec3(.10, .11, .11);
      else if (what == 6) { c = mix(vec3(.13, .235, .09), vec3(.33, .47, .17), grain(at.xy * 11. + at.z * 13.) * .7 + .3 * grain(at.yx * 4. - at.z * 5.)) * (.72 + .4 * n.z); gloss = 0.; }
      else if (what == 7) c = vec3(.94, .925, .88);
      else if (what == 8) c = vec3(.09, .33, .22);
      else if (what == 9) c = vec3(.74, .715, .665) * (.92 + .14 * grain(at.xy * 2.)) * (1. - .16 * max(line(at.x, .9, .012), line(at.y, .9, .012)) * step(.5, n.z));
      else c = vec3(.93, .93, .905);

      vec3 amb = mix(vec3(.30, .35, .25), vec3(.60, .67, .76), smoothstep(-.8, .8, n.z)) + max(dot(n, normalize(vec3(.75, .50, .45))), 0.) * vec3(.36, .35, .32);
      vec3 view = r.z > .0 ? mix(vec3(.24, .33, .22), vec3(.74, .84, .94), smoothstep(.06, .30, r.z + .05 * sin(side * 1.3))) : vec3(.36, .44, .26);
      if (what == 4) {
        // A warm room behind the glass, brightest up under the ceiling, with the sky and trees reflected in it
        float lamps = smoothstep(.55, .0, length(vec2(fract(side / 2.3 + .5) - .5, (at.z - 3.4) * .45))), room = .35 + .65 * grain(vec2(floor(side / 1.15) * 3.7, 2.));
        c = mix(vec3(.13, .10, .075), vec3(.86, .60, .34), .20 + .34 * room * smoothstep(-.4, 3., at.z)) + lamps * vec3(.55, .40, .22);
        c = mix(c, view, .20 + .7 * pow(1. - abs(dot(n, v)), 3.));
      } else {
        c = c * (amb * ao + lit * vec3(1.02, .95, .80));
        c = mix(c, view, (gloss + (1. - gloss) * pow(1. - abs(dot(n, v)), 5.) * .4) * ao * step(.01, gloss));
      }
      colour = vec4(finish(min(c, 1.), far), 1.);
    }`);
  const turf = program(`in vec3 spot; out vec3 at; ${WORLD} void main() { at = spot; gl_Position = onScreen(stand + basis * spot, vec2(0.)); }`, `
    in vec3 at; out vec4 colour; uniform float show; ${SOFT}
    void main() { float s = 1. - open(sunMap, sunView, at + vec3(0., 0., .05), .002), u = 1. - open(skyMap, skyView, at + vec3(0., 0., .1), .02); vec2 e = abs(at.xy - vec2(0., 2.)) / 34.;
      float a = (1. - (1. - s * .56) * (1. - u * .45)) * smoothstep(1., .85, max(e.x, e.y)) * show; colour = vec4(vec3(.055, .118, .06) * a, a); }`);

  const mesh = (data, parts, stride) => { const m = gl.createVertexArray(); gl.bindVertexArray(m); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); parts.forEach(([size, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, at); }); return m; };
  const building = mesh(verts, [[3, 0], [3, 12], [1, 24]], 28), count = verts.length / 7;
  const lawn = [], cell = 2, put = (x, y) => lawn.push(x, y, soil(x, y) - floor);
  for (let x = -34; x < 34; x += cell) for (let y = -32; y < 36; y += cell) { put(x, y); put(x + cell, y); put(x, y + cell); put(x, y + cell); put(x + cell, y); put(x + cell, y + cell); }
  const grass = mesh(lawn, [[3, 0]], 0);

  // Shadow pictures, made once: one from the sun, one from straight above
  function shadow(size, toward, half) {
    const map = gl.createTexture(), frame = gl.createFramebuffer(), U = unit(cross(Math.abs(toward[2]) > 0.9 ? Y : Z, toward)), V = cross(toward, U), view = new Float32Array(16);
    gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0); gl.drawBuffers([gl.NONE]);
    [[U, half], [V, half], [toward.map((v) => -v), 60]].forEach(([axis, h], i) => { for (let j = 0; j < 3; j++) view[j * 4 + i] = axis[j] / h; view[12 + i] = -dot(axis, [0, 3, 2]) / h; }); view[15] = 1;
    gl.viewport(0, 0, size, size); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.light, false, view); gl.bindVertexArray(building); gl.drawArrays(gl.TRIANGLES, 0, count);
    return { map, view };
  }
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
  const shade = [shadow(2048, sun, 27), shadow(1024, [0, 0, 1], 27)];
  gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // Skipped once the camera has gone past it
  const seen = (cam) => (AT[0] - cam.x) * Math.sin(cam.turn || 0) + (AT[1] - cam.y) * Math.cos(cam.turn || 0) > -25;
  const ready = (u, cam, lens) => {
    gl.useProgram(u.p); gl.uniform3f(u.eye, cam.x, cam.y, cam.z); gl.uniform4fv(u.lens, lens); gl.uniform2f(u.way, Math.sin(cam.turn || 0), Math.cos(cam.turn || 0)); gl.uniform3f(u.stand, AT[0], AT[1], floor); gl.uniformMatrix3fv(u.basis, false, [...ALONG, ...OUT, 0, 0, 1]);
    shade.forEach(({ map, view }, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, map); gl.uniform1i(u[i ? "skyMap" : "sunMap"], 1 + i); gl.uniformMatrix4fv(u[i ? "skyView" : "sunView"], false, view); });
    gl.activeTexture(gl.TEXTURE0);
  };
  const shadeOn = (cam, lens) => {
    if (!seen(cam)) return;
    ready(turf, cam, lens); gl.bindVertexArray(grass); gl.uniform1f(turf.show, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, 0, lawn.length / 3); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  };
  const solid = (cam, lens) => {
    if (!seen(cam)) return;
    ready(look, cam, lens); gl.uniform3fv(look.sun, sun); gl.bindVertexArray(building); gl.drawArrays(gl.TRIANGLES, 0, count);
  };
  verts.length = 0;
  // How far away its far side is, for a camera facing `way`
  const back = (way) => dot([...way, 0], [...AT, 0]) + 19.5 * Math.abs(dot([...way, 0], ALONG)) + 7 * Math.max(0, -dot([...way, 0], OUT));
  const sheet = window.createBlueprint({ gl, CAMERA }), plan_ = (cam, lens, W) => sheet(cam, lens, [...AT, floor], [...ALONG, ...OUT, 0, 0, 1], W);
  return { shade: shadeOn, solid, back, blueprint: plan_ };
};
