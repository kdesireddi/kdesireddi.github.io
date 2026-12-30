// The last putt in 3D: the putter, the ball, the cup and the flag. js/flight.js draws them on the green.
// The head is rebuilt from the Siemens NX views in images/putter (proportions measured from putter-nx-full-head.png).
// Its metal finish, and the shaft and grip, are only illustrative.
window.createPutter = ({ gl, ground, CAMERA, LOOK }) => {
  const { verts, set, lathe, extrude, block, TAU, X, Y, Z, dot, unit, cross } = window.createShapes();

  // ======== The putter, in millimetres: x from heel to toe, y toward the target, z up ========
  const STEEL = 0, SHAFT = 1, GRIP = 2, LINE = 3, POLE = 4, FLAG = 5;
  const K = 0.1156, LONG = 1021, mm = (points) => points.map(([a, b]) => [a * K, b * K]);     // drawn in the picture's units, then scaled
  const sole = (x) => 30 * ((2 * x) / LONG - 1) ** 2, across = (a, b, n = 18) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  const bottom = across(0, LONG).map((x) => [x, sole(x)]), toe = (z) => LONG - 0.246 * (z - 30);
  const slab = (outline, y0, y1, e = 3) => { set(STEEL, "y"); extrude(mm(outline), y0 * K, y1 * K, [], e * K, 2); };
  const curve = (x0, x1, z0, z1) => across(0, 1, 8).map((t) => [x0 + (x1 - x0) * Math.sin((t * TAU) / 4), z1 + (z0 - z1) * Math.cos((t * TAU) / 4)]);

  // Back flange: a low bumper at each end and a thin floor between them
  slab([...bottom, [toe(98), 98], ...curve(872, 796, 98, sole(796) + 27), ...across(780, 236, 12).map((x) => [x, sole(x) + 27]), ...curve(148, 222, 98, sole(222) + 27).reverse(), [4, 98]], 0, 96);
  // Middle: the raised pad at the toe and the floor of the cavity
  slab([...bottom, [toe(118), 118], [772, 118], ...across(768, 0, 14).map((x) => [x, sole(x) + 34])], 94, 190);
  set(STEEL, "x"); extrude(mm([[190, 112], [138, 112], ...across(0, 1, 8).map((t) => [138 + 52 * Math.sin((t * TAU) / 4), 118 + 58 * (1 - Math.cos((t * TAU) / 4))])]), 774 * K, 984 * K, [], 1.5 * K);
  // Heel pad, rising to the foot of the neck
  extrude(mm([[95, 34], [95, 120], [150, 156], [192, 156], [192, 34]]), 5 * K, 238 * K, [], 3 * K, 2);
  // The blade itself
  slab([...bottom, [toe(201), 201], [237, 201], [214, 168], [138, 160], [14, 142]], 188, 258);
  // One-piece neck, its forward block, and the socket leaning to the lie angle
  slab([[138, 140], [236, 140], [236, 602], [138, 567]], 153, 221, 4);
  slab([[138, 522], [236, 557], [236, 602], [138, 567]], 215, 286, 4);
  const LEAN = [-0.342, 0, 0.94], foot = [204 * K, 277 * K, 552 * K], round = [cross(Y, LEAN), Y, LEAN];
  set(STEEL, round, foot); lathe([[0, 0], [58, 0], [62, 4], [62, 147], [59, 150], [49, 150], [47, 146], [47, 60], [0, 60]].map(([r, h]) => [r * K, h * K]), 40);
  // Shaft and grip
  set(SHAFT, round, foot); lathe([[4.75, 7], [4.9, 60], [5.6, 260], [7.2, 560], [7.4, 585]], 28);
  set(GRIP, round, foot); lathe([[7.4, 570], [10.6, 571], [11.2, 574], [11.6, 660], [13.4, 760], [14.6, 822], [13.8, 829], [0, 831]], 28);
  // Sight line across the cavity
  for (const [y0, y1, up] of [[6, 94, 27.6], [97, 187, 34.6]]) { set(LINE, "y"); extrude(mm(block(508.5, 513.5, sole(510) + up - 4, sole(510) + up)), y0 * K, y1 * K, [], 0.02); }
  const MIDDLE = [510.5 * K, 258 * K, 0], club = verts.length / 7;      // the spot on the face that meets the ball

  // Flagstick and flag, one unit tall; ball, one unit in radius
  set(POLE); lathe([[1, 0], [1, 1], [0, 1.0005]], 12);
  const pole = verts.length / 7 - club;
  for (let i = 0; i < 12; i++) {
    const at = (t, side) => { const z = 1 - 0.165 * t - side * 0.17 * (1 - t), y = 0.03 * Math.sin(t * 5.2) * t; return [0.6 * t, y, z]; }, a = i / 12, b = (i + 1) / 12, n = (t) => unit([-0.05 * Math.cos(t * 5.2) * 5.2 * t, -1, 0.1]);
    for (const [t, side] of [[a, 0], [a, 1], [b, 1], [a, 0], [b, 1], [b, 0]]) verts.push(...at(t, side), ...n(t), FLAG);
  }
  const flag = verts.length / 7 - club - pole;
  set(STEEL); lathe(across(0, 1, 28).map((t) => [Math.sin((t * TAU) / 2), -Math.cos((t * TAU) / 2)]), 48);
  const globe = verts.length / 7 - club - pole - flag;

  // ======== Drawing ========
  const program = (vertex, fragment) => window.createProgram(gl, "precision highp int; precision highp sampler2DShadow;", vertex, fragment);
  const SUN = unit([-0.62, 0.6, 0.5]);
  const WORLD = `uniform vec3 stand; uniform mat3 basis; ${CAMERA}`;
  const SOFT = `
    uniform sampler2DShadow sunMap, skyMap; uniform mat4 sunView, skyView;
    const vec2 DISC[12] = vec2[12](vec2(-.326,-.406), vec2(-.840,-.074), vec2(-.696,.457), vec2(-.203,.621), vec2(.962,-.195), vec2(.473,-.480), vec2(.519,.767), vec2(.185,-.893), vec2(.507,.064), vec2(.896,.412), vec2(-.322,-.933), vec2(-.792,-.598));
    float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    float open(sampler2DShadow map, mat4 view, vec3 p, float wide) {
      vec3 s = (view * vec4(p, 1.0)).xyz * 0.5 + 0.5; if (max(abs(s.x - .5), abs(s.y - .5)) > .49) return 1.; s.z = min(s.z, .9995); float a = hash(gl_FragCoord.xy) * 6.2832, sum = 0.0; mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a));
      for (int i = 0; i < 12; i++) sum += texture(map, vec3(s.xy + r * DISC[i] * wide, s.z));
      return sum / 12.0;
    }`;
  // What polished things reflect: sky, a dark line of trees, and grass
  const AROUND = `
    vec3 around(vec3 r, float blur) {
      float edge = .16 + .035 * sin(atan(r.y, r.x) * 9.) + .02 * sin(atan(r.y, r.x) * 23.);
      vec3 c = mix(vec3(.80, .87, .92), vec3(.36, .56, .80), smoothstep(.1, .9, r.z));
      c = mix(vec3(.17, .21, .165), c, smoothstep(edge - blur, edge + blur, r.z));
      return mix(vec3(.50, .525, .485) * (.75 + .25 * smoothstep(-1., 0., r.z)), c, smoothstep(-.03 - blur, .02 + blur * .3, r.z));
    }`;
  const depth = program("in vec3 spot; uniform vec3 stand; uniform mat3 basis; uniform mat4 light; void main() { gl_Position = light * vec4(stand + basis * spot, 1.0); }", "void main() {}");
  const look = program(`in vec3 spot, facing; in float kind; out vec3 at, own, to, seen; out float far; flat out int what; ${WORLD}
    void main() { at = stand + basis * spot; own = spot; to = basis * facing; what = int(kind + .5); seen = eye - at; gl_Position = onScreen(at, vec2(0.)); far = gl_Position.w; }`, `
    in vec3 at, own, to, seen; in float far; flat in int what; out vec4 colour; uniform vec3 sun; uniform float soil; ${SOFT} ${AROUND} ${LOOK}
    void main() {
      vec3 n = normalize(to), v = normalize(seen); if (what == 5 && dot(n, v) < 0.) n = -n;
      vec3 r = reflect(-v, n), h = normalize(v + sun); float skim = pow(1. - max(dot(n, v), 0.), 5.), c0 = 0.;
      float lit = max(dot(n, sun), 0.), sky = 1.;
      if (what == 0 || what == 3) { lit *= open(sunMap, sunView, at + n * .0025, .0011); sky = mix(.35, 1., open(skyMap, skyView, at + n * .005, .010)); }
      float low = mix(.62, 1., smoothstep(0., .035, at.z - soil)); vec3 c, amb = mix(vec3(.30, .38, .20), vec3(.62, .72, .84), n.z * .5 + .5) * sky * low;
      if (what == 0) {                      // satin steel
        float brush = hash(floor(vec2(own.x * 2., own.z * 26. + own.y * 26.))) - .5;
        vec3 m = around(normalize(r + vec3(0., 0., brush * .05)), .16);
        c = m * vec3(.80, .81, .80) * sky * low + vec3(.17, .17, .165) * amb + lit * vec3(.32, .31, .28) + vec3(1., .97, .88) * lit * (pow(max(dot(n, h), 0.), 90.) * 1.1 + pow(max(dot(n, h), 0.), 14.) * .18);
      }
      else if (what == 1) c = around(r, .12) * .88 + lit * vec3(.16) + vec3(1., .97, .9) * lit * pow(max(dot(n, h), 0.), 160.) * 1.6;
      else if (what == 2) { float ring = smoothstep(.30, .42, abs(fract(length(own - vec3(23.6, 32., 63.8)) / 9.) - .5)); c = vec3(.045, .05, .048) * (.75 + .4 * ring) * (amb * 2. + lit * 1.8) + around(r, .4) * .05; }
      else if (what == 3) c = vec3(.05) * (amb + lit);
      else if (what == 4) c = vec3(.95, .95, .93) * (amb * .8 + lit * .55 + .12);
      else c = vec3(.878, .204, .169) * (.72 + .34 * lit);
      if (what < 2) c = mix(c, around(r, .1), skim * .6);
      colour = vec4(finish(min(c, 1.), far), 1.);
    }`);
  const ballLook = program(`in vec3 spot; out vec3 at, own, to, seen; out float far; ${WORLD}
    void main() { at = stand + basis * spot; own = spot; to = basis * spot; seen = eye - at; gl_Position = onScreen(at, vec2(0.)); far = gl_Position.w; }`, `
    in vec3 at, own, to, seen; in float far; out vec4 colour; uniform vec3 sun; uniform mat3 basis; uniform float dark; ${AROUND} ${LOOK}
    // Nearest of 332 dimples spread evenly over the ball (inverse Fibonacci mapping, after Keinert et al.)
    vec3 dimple(vec3 p) {
      const float N = 332., PHI = 1.61803398875, T = 6.28318530718;
      float k = max(2., floor(log2(N * T * .5 * sqrt(5.) * (1. - p.z * p.z)) / log2(PHI + 1.))), fk = pow(PHI, k) / sqrt(5.);
      vec2 F = vec2(round(fk), round(fk * PHI)), ka = 2. * F / N, kb = T * (fract((F + 1.) * PHI) - (PHI - 1.));
      mat2 inv = mat2(ka.y, -ka.x, kb.y, -kb.x) / (ka.y * kb.x - ka.x * kb.y); vec2 c = floor(inv * vec2(atan(p.y, p.x), p.z - 1. + 1. / N)); vec3 best = p; float near = 9.;
      for (int s = 0; s < 4; s++) { float i = clamp(dot(F, vec2(s & 1, s >> 1) + c), 0., N - 1.), a = T * fract(i * PHI), z = 1. - (2. * i + 1.) / N, q = sqrt(1. - z * z); vec3 g = vec3(cos(a) * q, sin(a) * q, z); float d = dot(g - p, g - p); if (d < near) { near = d; best = g; } }
      return best;
    }
    void main() {
      vec3 p = normalize(own), q = dimple(p), out_ = p - q; float d = length(out_) / .084, size = fwidth(d);
      vec3 n = normalize(to), m = normalize(basis * normalize(p - normalize(out_ + 1e-5) * .34 * sin(min(d, 1.) * 3.1416) * step(d, 1.) * clamp(1.2 - size * 1.6, 0., 1.)));
      float lit = max(dot(m, sun), 0.); vec3 c = vec3(.97, .975, .96) * (mix(vec3(.34, .46, .22), vec3(.66, .74, .84), smoothstep(-.9, .7, m.z)) * mix(.55, 1., smoothstep(-1., .1, n.z)) + .22 * dot(m, vec3(.45, -.55, .1)) + lit * vec3(.62, .59, .52));
      c += vec3(.5) * pow(max(dot(reflect(-normalize(seen), m), sun), 0.), 40.) * lit; colour = vec4(finish(min(c, 1.), far) * (1. - dark), 1.);
    }`);
  // Shade on the grass: from the putter (shadow pictures) and the ball (worked out exactly)
  const turf = program(`in vec3 spot; out vec3 at; ${CAMERA} void main() { at = spot; gl_Position = onScreen(spot, vec2(0.)); }`, `
    in vec3 at; out vec4 colour; uniform vec3 sun; uniform vec4 ball; uniform float club; ${SOFT}
    void main() {
      vec3 o = at - ball.xyz; float along = dot(o, sun), off = length(o - sun * along), s = 1. - smoothstep(ball.w * .8, ball.w * 1.25, off), u = (1. - smoothstep(ball.w * .2, ball.w * 1.7, length(o.xy))) * .8;
      s *= step(along, 0.); if (club > 0.) { s = max(s, club - club * open(sunMap, sunView, at + vec3(0., 0., .002), .0016)); u = max(u, club - club * open(skyMap, skyView, at + vec3(0., 0., .002), .016)); }
      float a = 1. - (1. - s * .60) * (1. - u * .48); colour = vec4(vec3(.045, .11, .035) * a, a);
    }`);
  // The cup: a round patch of ground you can see into. Its depth is the depth of what you see, so the ball can drop inside.
  const DEEP = "0.1";                                       // same as in js/green.js
  const cup = program(`in vec3 spot; out vec3 at; ${CAMERA} void main() { at = spot; gl_Position = onScreen(spot, vec2(0.)); }`, `
    in vec3 at; out vec4 colour; uniform vec3 eye, hole, sun; uniform vec2 way; uniform vec4 ball; uniform float wide; ${LOOK}
    void main() {
      vec3 o = at - hole, d = normalize(at - eye); if (length(o.xy) > wide) { colour = vec4(vec3(.03, .07, .02) * .45, .45); gl_FragDepth = gl_FragCoord.z; return; }
      float a = dot(d.xy, d.xy), b = dot(o.xy, d.xy), t = (-b + sqrt(max(b * b - a * (dot(o.xy, o.xy) - wide * wide), 0.))) / max(a, 1e-6); vec3 q = o + d * t; bool base = q.z < -${DEEP};
      if (base) { t = (-${DEEP} - o.z) / d.z; q = o + d * t; }
      float down = clamp(-q.z / ${DEEP}, 0., 1.), light = max(dot(vec3(-normalize(q.xy + 1e-5), 0.), normalize(vec3(sun.xy, 0.))), 0.) * smoothstep(.75, .1, down);
      vec3 c = !base && down < .07 ? vec3(.20, .155, .085) * (.7 + .8 * light) : vec3(.95, .96, .93) * (base ? mix(.80, .62, smoothstep(.4, 1., length(q.xy) / wide)) : mix(.84, .62, down) + .22 * light);      // a white liner
      c *= mix(.45, 1., smoothstep(ball.w * .95, ball.w * 1.9, length(hole + q - ball.xyz)));      // the ball shades it
      float ahead = dot((hole + q - eye).xy, way); colour = vec4(c, 1.); gl_FragDepth = .5 + .5 * (1.0002 - .4 / ahead);
    }`);

  const mesh = (data, parts, stride) => { const m = gl.createVertexArray(); gl.bindVertexArray(m); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); parts.forEach(([size, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, at); }); return m; };
  const solids = mesh(verts, [[3, 0], [3, 12], [1, 24]], 28);
  verts.length = 0;
  let lawn, lawnCount, rim, rimCount;

  function shadow(size, half) {
    const map = gl.createTexture(), frame = gl.createFramebuffer(), view = new Float32Array(16);
    gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { map, frame, view, size, half };
  }
  const shades = [shadow(1024, 0.52), shadow(512, 0.42)];
  function cast({ map, frame, view, size, half }, toward, middle, stand, basis, reach) {
    const U = unit(cross(Math.abs(toward[2]) > 0.9 ? Y : Z, toward)), V = cross(toward, U);
    [[U, half], [V, half], [toward.map((v) => -v), reach]].forEach(([axis, h], i) => { for (let j = 0; j < 3; j++) view[j * 4 + i] = axis[j] / h; view[12 + i] = -dot(axis, middle) / h; }); view[15] = 1;
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, size, size); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(depth.light, false, view); gl.uniform3fv(depth.stand, stand); gl.uniformMatrix3fv(depth.basis, false, basis); gl.drawArrays(gl.TRIANGLES, 0, club);
  }

  // The lawn that catches shade runs from behind the ball to past the hole; the rim is the cup's patch
  function lay(from, hole, wide) {
    const spots = [], n = [Math.min(from[0], hole[0]) - 2, Math.max(from[0], hole[0]) + 1.5, Math.min(from[1], hole[1]) - 2, Math.max(from[1], hole[1]) + 1.5], cell = 0.125;
    const put = (x, y) => spots.push(x, y, ground(x, y));
    for (let x = n[0]; x < n[1]; x += cell) for (let y = n[2]; y < n[3]; y += cell) { put(x, y); put(x + cell, y); put(x, y + cell); put(x, y + cell); put(x + cell, y); put(x + cell, y + cell); }
    lawn = mesh(spots, [[3, 0]], 0); lawnCount = spots.length / 3; spots.length = 0;
    for (let i = 0; i < 64; i++) for (const [r, k] of [[0, i], [1.045, i], [1.045, i + 1]]) put(hole[0] + r * wide * Math.cos((k * TAU) / 64), hole[1] + r * wide * Math.sin((k * TAU) / 64));
    rim = mesh(spots, [[3, 0]], 0); rimCount = spots.length / 3;
  }

  const HANDS = 1.2;                                      // the stroke is a pendulum about this height
  // What to show: ball {x, y, z, r, turn, way}, putter {x, y, aim, swing, lift, back, aside} or null, hole {x, y, r}, flag {tall, thick, up}
  function draw(cam, lens, way, { ball, putter, hole, flag: pin }) {
    if (!lawn) lay([ball.x, ball.y], [hole.x, hole.y], hole.r);
    let stand = null, basis = null;
    if (putter) {
      const e = 0.05, n = unit([(ground(putter.x - e, putter.y) - ground(putter.x + e, putter.y)) / (2 * e), (ground(putter.x, putter.y - e) - ground(putter.x, putter.y + e)) / (2 * e), 1]);
      const right = unit(cross([Math.sin(putter.aim), Math.cos(putter.aim), 0], n)), ahead = cross(n, right), s = Math.sin(putter.swing), c = Math.cos(putter.swing);
      const fwd = ahead.map((v, i) => v * c - n[i] * s), up = n.map((v, i) => v * c + ahead[i] * s), gap = -0.0235 - putter.back;
      basis = [...right, ...fwd, ...up].map((v) => v / 1000);
      const base = [putter.x, putter.y, ground(putter.x, putter.y)].map((v, i) => v + ahead[i] * gap + n[i] * (putter.lift + 0.0012 + HANDS) - up[i] * HANDS - right[i] * putter.aside);
      stand = base.map((v, i) => v - basis[i] * MIDDLE[0] - basis[3 + i] * MIDDLE[1]);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); gl.useProgram(depth.p); gl.bindVertexArray(solids);
      cast(shades[0], SUN, base.map((v, i) => v + up[i] * 0.4), stand, basis, 1.6); cast(shades[1], [0, 0, 1], base, stand, basis, 0.09);
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    }
    const use = (u) => {
      gl.useProgram(u.p); gl.uniform3f(u.eye, cam.x, cam.y, cam.z); gl.uniform4fv(u.lens, lens); gl.uniform2fv(u.way, way); if (u.sun) gl.uniform3fv(u.sun, SUN);
      if (u.sunMap) shades.forEach(({ map, view }, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, map); gl.uniform1i(u[i ? "skyMap" : "sunMap"], 1 + i); gl.uniformMatrix4fv(u[i ? "skyView" : "sunView"], false, view); });
      gl.activeTexture(gl.TEXTURE0);
    };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    use(turf); gl.uniform4f(turf.ball, ball.x, ball.y, ball.z, ball.r); gl.uniform1f(turf.club, putter ? Math.max(0, Math.min(1, 1.2 - putter.aside)) : 0); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(lawn); gl.drawArrays(gl.TRIANGLES, 0, lawnCount); gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.ALWAYS); use(cup); gl.uniform3f(cup.hole, hole.x, hole.y, ground(hole.x, hole.y)); gl.uniform1f(cup.wide, hole.r); gl.uniform4f(cup.ball, ball.x, ball.y, ball.z, ball.r); gl.bindVertexArray(rim); gl.drawArrays(gl.TRIANGLES, 0, rimCount); gl.depthFunc(gl.LESS);
    gl.disable(gl.BLEND);

    gl.bindVertexArray(solids); use(look); gl.uniform1f(look.soil, ground(ball.x, ball.y));
    if (pin.up < 1) {
      const z = ground(hole.x, hole.y) - 0.08 + pin.up * 2.6, side = [way[1], -way[0]];
      const place = (r, h) => { gl.uniform3f(look.stand, hole.x, hole.y, z); gl.uniformMatrix3fv(look.basis, false, [side[0] * r, side[1] * r, 0, way[0] * r, way[1] * r, 0, 0, 0, h]); };
      place(pin.thick, pin.tall); gl.drawArrays(gl.TRIANGLES, club, pole); place(pin.tall, pin.tall); gl.drawArrays(gl.TRIANGLES, club + pole, flag);
    }
    if (putter) { gl.uniform1f(look.soil, ground(putter.x, putter.y)); gl.uniform3fv(look.stand, stand); gl.uniformMatrix3fv(look.basis, false, basis); gl.drawArrays(gl.TRIANGLES, 0, club); }

    use(ballLook);
    const f = [Math.sin(ball.way), Math.cos(ball.way), 0], g = [f[1], -f[0], 0], c = Math.cos(ball.turn), s = Math.sin(ball.turn);
    gl.uniform3f(ballLook.stand, ball.x, ball.y, ball.z); gl.uniform1f(ballLook.dark, ball.dark || 0); gl.uniformMatrix3fv(ballLook.basis, false, [...g, ...f.map((v, i) => v * c - Z[i] * s), ...f.map((v, i) => v * s + Z[i] * c)].map((v, i) => v * ball.r * (i % 3 === 2 ? ball.flat || 1 : 1)));
    gl.drawArrays(gl.TRIANGLES, club + pole + flag, globe);
  }
  return draw;
};
