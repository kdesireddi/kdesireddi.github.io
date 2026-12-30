// The putt: how the ball rolls across the green and into the cup, with the slope of the ground you see.
// Nothing is drawn here. js/course.js asks where things are, and js/putter.js draws them.
window.createGreen = ({ ground, from, hole }) => {
  // Metres and seconds: how fast the grass slows the ball, how hard a slope pulls it, the size of the cup and ball, and how near counts as in
  const FRICTION = 1.1, FALL = 9, STEP = 1 / 120, CUP = 0.054, CATCH = 0.078, R = 0.0213, DEEP = 0.1;

  const slope = (x, y) => { const e = 0.05; return [(ground(x + e, y) - ground(x - e, y)) / (2 * e), (ground(x, y + e) - ground(x, y - e)) / (2 * e)]; };
  // Moves a ball one step. Returns "in", "stopped" or undefined while rolling.
  function step(b) {
    const [gx, gy] = slope(b.x, b.y), v = Math.hypot(b.vx, b.vy) || 1e-9;
    b.vx += (-FALL * gx - (FRICTION * b.vx) / v) * STEP;
    b.vy += (-FALL * gy - (FRICTION * b.vy) / v) * STEP;
    b.x += b.vx * STEP; b.y += b.vy * STEP; b.gone += v * STEP;
    if (Math.hypot(b.x - hole[0], b.y - hole[1]) < CATCH) return "in";
    if (v < 0.06) return "stopped";
  }
  const strike = (aim, speed) => ({ x: from[0], y: from[1], vx: Math.sin(aim) * speed, vy: Math.cos(aim) * speed, gone: 0 });
  const straight = Math.atan2(hole[0] - from[0], hole[1] - from[1]), distance = Math.hypot(hole[0] - from[0], hole[1] - from[1]);

  // Finds the putt that reaches the middle of the cup at a gentle pace
  function solve() {
    let aim = straight, speed = Math.sqrt(2 * FRICTION * distance + 1.4);
    for (let i = 0; i < 24; i++) {
      const b = strike(aim, speed); let far = 0, near = 9, pace = 0, wide = 0;
      for (let k = 0; k < 900; k++) {
        const v = Math.hypot(b.vx, b.vy); step(b);
        const dx = b.x - from[0], dy = b.y - from[1]; far = dx * Math.sin(straight) + dy * Math.cos(straight); near = distance - far; wide = dx * Math.cos(straight) - dy * Math.sin(straight); pace = v;
        if (near <= 0 || v < 0.06) break;
      }
      if (near > 0) { speed *= 1.05; continue; }
      aim -= (0.8 * wide) / distance; speed += 0.12 * (1.1 - pace);
    }
    const path = [], b = strike(aim, speed);
    for (let k = 0; k < 900; k++) { path.push([b.x, b.y, b.gone]); if (step(b)) break; }
    path.push([b.x, b.y, b.gone]);
    return { aim, speed, path };
  }
  const best = solve();

  // Into the cup: `t` runs 0 to 1 from the lip to the bottom. It rolls over the edge, then falls faster and faster.
  const sink = (x, y, t) => { const k = Math.min(1, t * 1.2); return [x + (hole[0] - x) * k, y + (hole[1] - y) * k, -DEEP * Math.max(0, (t - 0.18) / 0.82) ** 1.7]; };
  // Where the ball is: 0 to 1 rolls, 1 to 2 drops
  function rolled(u) {
    const p = best.path, i = Math.min(1, u) * (p.length - 1), a = p[Math.floor(i)], b = p[Math.min(p.length - 1, Math.floor(i) + 1)], k = i % 1;
    const at = a.map((v, j) => v + (b[j] - v) * k), [x, y, z] = u > 1 ? sink(at[0], at[1], u - 1) : [at[0], at[1], 0];
    return { x, y, z, gone: at[2], way: Math.atan2(b[0] - a[0], b[1] - a[1]) || best.aim };
  }

  // `back` is how far the putter goes back for this putt, in radians
  return { aim: best.aim, back: 0.03 + 0.048 * best.speed, rolled, CUP, R };
};
