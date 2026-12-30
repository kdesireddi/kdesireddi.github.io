// Spins the BattleBot's two weapons on the homepage.
// The robot is a picture with its weapons taken off (bot_set in tools/bake_course.py). The weapons are drawn here,
// with the outline traced from images/battlebot/cad-weapons.jpg, then the parts of the robot above them go back on top.
window.createWeapons = (canvas, picture) => {
  const ctx = canvas.getContext("2d"), TAU = Math.PI * 2;
  const BOX = [420, 190, 790, 370];                      // the part of the picture the weapons sweep through

  // One half of the outline in pulley radii: (toward the tip, sideways). The other half mirrors it.
  const HALF = [[2.46, 0], [2.43, 0.41], [2.32, 0.33], [2.19, 0.235], [1.97, 0.23], [1.75, 0.25], [1.5, 0.33], [1.12, 0.46], [0.9, 0.58], [0.72, 0.72], [0.56, 0.87], [0.33, 0.96], [-0.07, 0.98], [-0.31, 0.9], [-0.7, 0.67], [-1.1, 0.44], [-1.39, 0.32], [-1.68, 0.34], [-1.93, 0.43], [-2.03, 0.22], [-2.07, 0]];
  const OUTER = [...HALF, ...HALF.slice(1, -1).reverse().map(([a, b]) => [a, -b])];
  const WINDOW = [[0.91, 0.4], [2.13, 0.065], [2.13, -0.065], [0.91, -0.4]];
  const WIDE = 82, HIGH = 24.5, THICK = 13;              // a pulley radius seen from the camera's height, and the weapon's thickness

  // Middle of each weapon's top face, its angle at rest, its colours, and the outline of what sits in front of it
  const arc = (x, y) => { const p = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 - i / 24); p.push([x + WIDE * Math.cos(a), y + 23 * Math.sin(a)]); } return p; };
  const HUBS = [
    { at: [998, 263], rest: 0.1, face: [246, 194, 24], side: [172, 122, 8], over: [[780, 190], [780, 293], [790, 292], [916, 266.5], ...arc(998, 263), [1080, 190]] },
    { at: [626, 461], rest: 1.05, face: [214, 213, 214], side: [128, 126, 127], over: [[544, 380], ...arc(626, 461), [708, 425], [727, 374], [727, 360], [544, 360]] },
  ];
  const TOP = TAU * 5, UP = 2.4, DOWN = 0.9;             // full speed on screen (the real ones are far too fast to see), and seconds to reach it and to stop

  let speed = 0, turned = 0, on = false, seen = false, held = false, running = false, last = 0, k = 0;

  function size(width) {                                 // `width` is how wide the whole robot picture is, in canvas pixels
    k = width / 1400;
    canvas.width = Math.ceil(BOX[2] * k); canvas.height = Math.ceil(BOX[3] * k);
    for (const hub of HUBS) {
      const c = (hub.cover = document.createElement("canvas")), g = c.getContext("2d");
      c.width = canvas.width; c.height = canvas.height;
      if (!picture.naturalWidth) continue;
      g.setTransform(k, 0, 0, k, -BOX[0] * k, -BOX[1] * k);
      g.beginPath(); hub.over.forEach(([x, y]) => g.lineTo(x, y)); g.clip();
      g.imageSmoothingQuality = "high";
      g.drawImage(picture, 0, 0, 1400, 760);
    }
    draw();
  }

  function weapon(hub, angle, share) {
    const cos = Math.cos(angle), sin = Math.sin(angle), [cx, cy] = hub.at;
    const place = ([a, b]) => [cx + WIDE * (a * cos - b * sin), cy + HIGH * (a * sin + b * cos)];
    const outer = OUTER.map(place), inner = WINDOW.map(place), paint = (c, light) => `rgb(${c.map((v) => Math.min(255, v * light) | 0)})`;
    ctx.globalAlpha = share;
    // The sides that face the camera, in three shades
    const shades = [[], [], []];
    for (const ring of [outer, inner]) ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dy = (q[1] - p[1]) * (WIDE / HIGH), way = ring === outer ? -dx : dx;
      if (way > 0) shades[Math.min(2, (1.5 + (1.5 * dy) / Math.hypot(dx, dy)) | 0)].push([p, q]);
    });
    shades.forEach((edges, i) => {
      ctx.fillStyle = paint(hub.side, [0.72, 0.92, 1.15][i]);
      ctx.beginPath();
      for (const [p, q] of edges) { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.lineTo(q[0], q[1] + THICK); ctx.lineTo(p[0], p[1] + THICK); }
      ctx.fill();
    });
    ctx.fillStyle = paint(hub.face, 1 + 0.1 * Math.cos(2 * angle - 0.6));
    ctx.beginPath();
    for (const ring of [outer, inner]) { ring.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
    ctx.fill("evenodd");
    if (share === 1) { ctx.lineWidth = 1.4; ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.stroke(); }
  }

  function draw() {
    if (!k) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Motion blur: the average of everywhere the weapon was while the shutter was open
    const open = speed * 0.036, n = Math.max(1, Math.min(36, Math.ceil(open / 0.045)));
    for (const hub of HUBS) {
      ctx.setTransform(k, 0, 0, k, -BOX[0] * k, -BOX[1] * k);
      ctx.globalCompositeOperation = n > 1 ? "lighter" : "source-over";
      for (let i = 0; i < n; i++) weapon(hub, hub.rest - turned + (open * i) / n, n > 1 ? (2 * (n - i)) / (n * (n + 1)) : 1);
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (hub.cover) ctx.drawImage(hub.cover, 0, 0);
    }
  }

  function tick(time) {
    const dt = Math.min(0.05, (time - (last || time - 16)) / 1000), go = on && !held;
    last = time;
    // Slow to get going, then gathers pace
    speed = go ? Math.min(TOP, speed + (TOP / UP) * dt * (0.35 + (1.6 * speed) / TOP)) : Math.max(0, speed - (TOP / DOWN) * dt * (0.3 + speed / TOP));
    turned = (turned + speed * dt) % TAU;
    draw();
    running = seen && (go || speed > 0);
    if (running) requestAnimationFrame(tick);
  }
  function wake() { if (!running && seen && (speed > 0 || (on && !held))) { running = true; last = 0; requestAnimationFrame(tick); } }

  return {
    BOX, size,
    show(visible, spinning) {
      if (seen && !visible) { speed = turned = 0; draw(); }     // put away: ready to spin up again next time
      seen = visible; on = spinning; wake();
    },
    hold(off) { held = off; wake(); },
  };
};
