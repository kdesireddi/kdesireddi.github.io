// The hole in 3D, for the part of the journey where the camera follows the ball.
// Plain WebGL, no libraries. Its pictures and tree positions come from js/hole.js (made by tools/bake_course.py hole),
// and it uses the same ground shape, haze and colours, so it lines up with the tee picture at impact.
// World units are metres: x right, y toward the green, z up from the tee.
window.createFlight = (canvas) => {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return null;

  // ---- Same ground as ground() in tools/bake_course.py ----
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const centre = (y) => 11 * Math.sin(y / 120) * smooth(15, 120, y);
  const raw = (x, y) => {
    const d = Math.abs(x - centre(y)), tee = 3.4 * (1 - smooth(9, 38, y)) * (1 - smooth(9, 26, Math.abs(x)));
    const roll = 1.5 * Math.sin(y / 31 + 0.6) * Math.sin(x / 37 + 1) + 0.8 * Math.sin(y / 17 + x / 23);
    return tee + smooth(12, 50, y) * roll + 2.4 * smooth(20, 60, d) * smooth(20, 60, y) + 1.6 * smooth(325, 375, y);
  };
  const base = raw(0, 0), ground = (x, y) => raw(x, y) - base;
  // The cart path: from the clubhouse up the right side of the green and off into the trees. Same line as in the shader below.
  const path = (y) => 26.2 + 2.3 * Math.sin((y - 313) * 0.058) + 12 * smooth(376, 398, y);

  // ---- Shaders. The camera always looks level. `way` is the sine and cosine of how far it is turned right; `lens` holds its zoom and the horizon's place on screen. ----
  const CAMERA = `
    uniform vec3 eye; uniform vec4 lens; uniform vec2 way;
    vec4 onScreen(vec3 p, vec2 shift) {
      vec2 o = p.xy - eye.xy; float d = dot(o, way);
      return vec4(lens.x * (o.x * way.y - o.y * way.x + shift.x) + lens.z * d, lens.y * (p.z - eye.z + shift.y) + lens.w * d, d * 1.0002 - 0.4, d);
    }`;
  const LOOK = `
    vec3 finish(vec3 c, float d) {
      c = mix(c, vec3(0.784, 0.863, 0.925), 1.0 - exp(-max(d - 30.0, 0.0) / 1700.0));
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.2);
      return mix(c, vec3(0.45, 0.59, 0.58), smoothstep(330.0, 800.0, d));      // melts into the far hills
    }`;
  // The graphics card prepares these in the background; `find` waits for that, so it is only called once they are needed
  function program(vertex, fragment, corners) {
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, "precision highp float; out vec4 colour;" + fragment]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, "#version 300 es\n" + code); gl.compileShader(s); gl.attachShader(p, s);
    }
    corners.forEach((name, i) => gl.bindAttribLocation(p, i, name)); gl.linkProgram(p);
    return { p };
  }
  function find(prog) {
    if (!gl.getProgramParameter(prog.p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog.p) || "shader");
    for (const name of ["eye", "lens", "way"]) prog[name] = gl.getUniformLocation(prog.p, name);
  }
  const land = program(`in vec3 spot; out vec3 at; out float far; ${CAMERA}
    void main() { gl_Position = onScreen(spot, vec2(0.0)); at = spot; far = gl_Position.w; }`,
  `in vec3 at; in float far; uniform sampler2D map; ${LOOK}
    float dot2(vec2 p) { uvec2 q = uvec2(ivec2(p) + 1000000) * uvec2(1597334673u, 3812015801u); uint n = (q.x ^ q.y) * 1597334673u; return float(n >> 8) / 16777216.0; }      // whole numbers, so neighbouring cells always agree
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f);
      return mix(mix(dot2(i), dot2(i + vec2(1, 0)), f.x), mix(dot2(i + vec2(0, 1)), dot2(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec2 uv = vec2((at.x + 90.0) / 180.0, (440.0 - at.y) / 450.0);
      vec3 c = texture(map, uv).rgb;
      float calm = smoothstep(16.0, 11.0, length(at.xy - vec2(0.0, 371.0))) * exp(-far / 9.0);      // the green is cut far shorter than the rest, so it is smoother close up
      float out_ = smoothstep(0.0, 0.03, max(max(-uv.x, uv.x - 1.0), max(-uv.y, uv.y - 1.0)) + 0.03);
      c = mix(c, vec3(0.235, 0.375, 0.175) * (0.8 + 0.4 * noise(at.xy / 9.0)), out_);
      float n = 0.5 * noise(at.xy * 7.0) + 0.5 * noise(at.xy * vec2(34.0, 13.0));          // grass, close to the camera
      float box = smoothstep(5.6, 5.45, abs(at.x)) * smoothstep(11.4, 11.2, at.y);            // mown stripes on the tee, as strong as in the tee picture
      c *= 1.0 + box * (0.07 + 0.06 * tanh(9.0 * sin((at.x + 0.55) * 2.7318)));
      c *= 1.0 + 0.34 * (1.0 - 0.7 * calm) * (noise(at.xy * vec2(150.0, 60.0)) - 0.5) * exp(-far / 9.0);
      c *= 1.0 + 0.30 * (1.0 - 0.75 * calm) * (n - 0.5) * exp(-far / 34.0) + 0.16 * (noise(at.xy * 1.7) - 0.5) * exp(-far / 120.0);
      vec2 close_ = at.xy - vec2(0.0, 370.0);                                               // cut grass, when the camera is right down on the green
      c *= 1.0 + exp(-far / 1.7) * (0.42 * (noise(close_ * vec2(520.0, 390.0)) - 0.5) + 0.34 * (noise(close_ * vec2(1150.0, 800.0)) - 0.5));
      if (at.y > 312.0 && at.x > 18.0 && at.x < 60.0) {                                       // the cart path, in concrete
        float w = (at.y - 313.0) * 0.058, k = clamp((at.y - 376.0) / 22.0, 0.0, 1.0), lean = 0.1334 * cos(w) + 12.0 * 6.0 * k * (1.0 - k) / 22.0;
        float off = abs(at.x - 26.2 - 2.3 * sin(w) - 12.0 * k * k * (3.0 - 2.0 * k)) / sqrt(1.0 + lean * lean) + 0.025 * (noise(at.xy * 1.1) - 0.5), blur = 0.02 + far * 0.0012;
        float lit = mix(0.42, 1.0, smoothstep(0.14, 0.36, texture(map, uv).g)), grit = 1.0 + 0.10 * (noise(at.xy * 1.3) - 0.5) + (0.16 * noise(at.xy * 60.0) - 0.08) * exp(-far / 7.0);
        float joint = 1.0 - 0.25 * smoothstep(0.03, 0.0, abs(fract(at.y / 3.0) - 0.5) * 3.0) * exp(-far / 14.0);
        c = mix(c, c * 0.72, smoothstep(1.55, 1.3, off));
        c = mix(c, vec3(0.70, 0.68, 0.63) * lit * grit * joint, smoothstep(1.3 + blur, 1.3 - blur, off));
      }
      colour = vec4(finish(c, far), 1.0);
    }`, ["spot"]);
  const stand = program(`in vec4 foot; in vec4 corner; out vec2 uv; out float far; ${CAMERA}
    void main() { gl_Position = onScreen(foot.xyz, corner.xy); uv = corner.zw; far = foot.w * gl_Position.w; }`,
  `in vec2 uv; in float far; uniform sampler2D map; ${LOOK}
    void main() { vec4 t = texture(map, uv); if (t.a < 0.02) discard; colour = vec4(finish(t.rgb / t.a, far * 1.15) * t.a, t.a); }`, ["foot", "corner"]);

  // ---- Ground mesh: fine near the tee, coarse toward the horizon ----
  const xs = [-1800, -500, -200, -130], ys = [];
  for (let x = -90; x <= 90; x += 2.5) xs.push(x);
  xs.push(130, 200, 500, 1800);
  for (let y = -6; y < 45; y += 0.75) ys.push(y);
  for (let y = 45; y <= 470; y += y >= 362.5 && y < 380 ? 0.5 : 2.5) ys.push(y);         // finer again on the green
  ys.push(560, 800, 1400, 3000);
  const spots = [], order = [];
  for (const y of ys) for (const x of xs) spots.push(x, y, ground(Math.max(-140, Math.min(140, x)), Math.min(y, 470)));
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + xs.length; order.push(a, a + 1, b, b, a + 1, b + 1); }

  function mesh(parts) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v);
    for (const [at, [size, data]] of parts.entries()) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
    }
    return v;
  }
  const landMesh = mesh([[3, spots]]);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);

  let house = null, putt = null, woods = null, rows = [], sorted = 0, listing = null, markers = [], woodsCount = 0, pictures = null;
  async function load(hole) {
    const texture = async (src, premultiply) => {
      // Unpacked off to the side where the browser can; otherwise the ordinary way
      const file = Uint8Array.from(atob(src.split(",")[1]), (c) => c.charCodeAt(0));
      const img = await createImageBitmap(new Blob([file], { type: "image/webp" }), { premultiplyAlpha: premultiply ? "premultiply" : "none", colorSpaceConversion: "none" }).catch(async () => { const el = new Image(); el.src = src; await el.decode(); return el; });
      const t = gl.createTexture(), aniso = gl.getExtension("EXT_texture_filter_anisotropic");
      gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return t;
    };
    const pause = () => new Promise((done) => setTimeout(done, 30));
    pictures = [await texture(hole.ground, false)]; await pause();
    pictures.push(await texture(hole.sprites, true)); await pause();

    // Upright pictures: every tree, listed far to near, then the tee markers for wide and for tall screens
    let foot = [], corner = [];
    const add = (x, y, z, size, drop, cell, flip, hazed) => {
      const u = (cell % 4) / 4, v = Math.floor(cell / 4) / 3, e = 0.004;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) {
        foot.push(x, y, z, hazed);
        corner.push((a - 0.5) * size, (b - drop) * size, u + (flip ? 1 - a : a) * (0.25 - 2 * e) + e, v + (1 - b) * (1 / 3 - 2 * e) + e);
      }
    };
    const t = hole.trees; rows = [];
    for (let i = 0; i < t.length; i += 4) { const x = t[i] / 10, y = t[i + 1] / 10; if (y > 312 && Math.abs(x - path(y)) < 3.4) continue; rows.push([x, y]); add(x, y, ground(x, y) - 0.3, t[i + 2] / 10, 0, t[i + 3] >> 1, t[i + 3] & 1, 1); }
    const trees = [[4, foot], [4, corner]]; woodsCount = foot.length / 4;
    markers = hole.markers.map(([x, y]) => {
      foot = []; corner = [];
      add(x, y, 0, 0.486, 0.32, 7, 0, 0); add(-x, y, 0, 0.486, 0.32, 8, 0, 0);
      return mesh([[4, foot], [4, corner]]);
    });
    await pause(); find(land); find(stand);
    woods = mesh(trees);
    listing = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, listing); sorted = null; sort(0);
  }

  // Trees are see-through at the edges, so they must be drawn far to near. That order depends only on which way the camera faces.
  let deep = [];
  function sort(turn) {
    if (sorted !== null && Math.abs(turn - sorted) < 0.012 && (turn || !sorted)) return;
    const s = Math.sin(turn), c = Math.cos(turn), list = new Uint16Array(rows.length * 6);
    sorted = turn; deep = rows.map(([x, y], i) => [x * s + y * c, i]).sort((a, b) => b[0] - a[0]);
    deep.forEach(([, i], k) => { for (let j = 0; j < 6; j++) list[k * 6 + j] = i * 6 + j; });
    gl.bindVertexArray(woods); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, listing); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, list, gl.DYNAMIC_DRAW);
  }

  canvas.addEventListener("webglcontextlost", () => { woods = null; });

  // cam: position (x, y, z), `turn` to the right in radians, `open` = how far the building has turned into its blueprint, `zoom` in pixels at one metre, and the screen spot (cx, cy) it looks at on the horizon
  function draw(cam, W, H) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    const turn = cam.turn || 0, open = house && cam.open ? cam.open : 0, way = [Math.sin(turn), Math.cos(turn)];
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const lens = [(2 * cam.zoom) / W, (2 * cam.zoom) / H, (2 * cam.cx) / W - 1, 1 - (2 * cam.cy) / H];
    if (open >= 0.7) return house.blueprint(cam, lens, W);           // the paper covers everything by then
    gl.enable(gl.DEPTH_TEST);
    const use = (prog, shape, picture) => {
      gl.useProgram(prog.p); gl.uniform3f(prog.eye, cam.x, cam.y, cam.z); gl.uniform4fv(prog.lens, lens); gl.uniform2fv(prog.way, way);
      gl.bindTexture(gl.TEXTURE_2D, pictures[picture]); gl.bindVertexArray(shape);
    };
    const upright = (shape, from, to) => {
      use(stand, shape, 1);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (shape === woods) gl.drawElements(gl.TRIANGLES, to - from, gl.UNSIGNED_SHORT, from * 2); else gl.drawArrays(gl.TRIANGLES, from, to - from);
      gl.depthMask(true); gl.disable(gl.BLEND);
    };
    use(land, landMesh, 0); gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_SHORT, 0);
    // Trees behind the building, the building, then the rest, so near trees overlap it
    sort(turn);
    let behind = 0;
    if (house) {
      const back = house.back(way);
      behind = Math.max(0, deep.findIndex(([d]) => d < back)) * 6;
      house.shade(cam, lens); upright(woods, 0, behind); house.solid(cam, lens);
    }
    upright(woods, behind, woodsCount); upright(markers[cam.markers], 0, 12);
    if (open) house.blueprint(cam, lens, W);
    if (putt && cam.putt) putt(cam, lens, way, cam.putt);
  }

  // build(kit) returns something solid standing on the hole: how to draw its shade on the grass, the thing itself, its blueprint, and how far away it ends
  const add = (build) => { house = build({ gl, ground, CAMERA, LOOK }); };
  const addPutt = (build) => { putt = build({ gl, ground, CAMERA, LOOK }); };      // the ball, putter, cup and flag
  return { load, draw, add, addPutt, ground, centre, path, ready: () => Boolean(woods) };
};
