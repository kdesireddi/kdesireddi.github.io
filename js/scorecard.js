// The scorecard on the cart's steering wheel. js/course.js says how far along each move is; this places the paper.
// It comes off the wheel, opens like a book onto the drawing, and later turns over to a list of links.
// While it is open the visitor slides across it to see the marked-up copy, and can zoom in on a comment.
window.createScorecard = (box, button) => {
  const $ = (s) => box.querySelector(s), clip = $(".clip"), veil = $(".veil"), cover = $(".cover"), left = $(".left"), right = $(".right"), sheet = $(".sheet"), red = $(".red"), edge = $(".edge"), rear = $(".rear"), range = $("input");
  const pictures = sheet.querySelectorAll("img"), dark = [left.querySelector("i"), cover.querySelector("i")];
  const mix = (a, b, t) => a + (b - a) * t, RATIO = 2400 / 1553;
  let wide, high, big, spot, rest, zoom;             // the open sheet's size, how much larger it is while closed, and where it and its back sit

  function size({ W, unit, tall, edge, left: margin, note: [noteWide, noteHigh] }) {
    const top = 76, from = tall ? margin : margin * 1.6 + noteWide, to = W - Math.max(margin, edge), low = tall ? unit - noteHigh - 36 : unit - 28;
    wide = Math.min(to - from, (low - top) * RATIO); high = wide / RATIO;
    spot = [(from + to) / 2, (top + low) / 2]; rest = [W / 2, (62 + unit) / 2];
    big = tall ? Math.min(1.45, (low - top) / high) : 1;
    zoom = tall ? { k: 3.2, x: 0.33, y: 0.32, to: 97 } : { k: 2, x: 0.37, y: 0.35, to: 72 };   // the part of the sheet to read up close, and how far the line moves to show it
    for (const el of [cover, left, right]) { el.style.width = wide / 2 + "px"; el.style.height = high + "px"; }
    cover.style.fontSize = wide / 2 / 21 + "px";
    sheet.style.width = wide + "px"; sheet.style.height = high + "px";
    rear.style.width = Math.min(W - 2 * Math.max(margin, edge), 60 * 16) + "px";
    paint();
  }

  // ---- The review: how far across the marked-up copy shows, and zooming in ----
  let close = false, begun = false, gliding = 0;
  function paint() {
    const at = range.value / 100, k = close ? zoom.k : 1, shift = (v, long) => -Math.min(Math.max(v * k - 0.5, 0), k - 1) * long;
    red.style.clipPath = `inset(0 ${100 - 100 * at}% 0 0)`; edge.style.transform = `translateX(${at * wide}px)`;
    for (const el of pictures) el.style.transform = `translate(${shift(zoom.x, wide)}px, ${shift(zoom.y, high)}px) scale(${k})`;
    button.textContent = close ? "Zoom out" : "Zoom in";
  }
  function glide(to) {                               // the line moves by itself, until the visitor takes over
    const from = +range.value, start = performance.now(), run = ++gliding;
    const move = (now) => { if (run !== gliding) return; const t = Math.min(1, Math.max(0, (now - start) / 700)); range.value = mix(from, to, t * t * (3 - 2 * t)); paint(); if (t < 1) requestAnimationFrame(move); };
    requestAnimationFrame(move);
  }
  range.step = "any";
  range.addEventListener("input", () => { gliding++; begun = true; paint(); });
  range.addEventListener("keydown", (e) => { const by = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key]; if (by) { e.preventDefault(); gliding++; range.value = +range.value + by; paint(); } });
  button.addEventListener("click", () => { close = !close; paint(); if (close && range.value < zoom.to) glide(zoom.to); });

  // The transform that puts a w by h box onto four corners on screen (clockwise from top left)
  function onto(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
    const ax = x1 - x2, ay = y1 - y2, bx = x3 - x2, by = y3 - y2, cx = x0 - x1 + x2 - x3, cy = y0 - y1 + y2 - y3, d = ax * by - bx * ay;
    const g = (cx * by - bx * cy) / d, k = (ax * cy - cx * ay) / d;
    return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join()})`;
  }
  const see = (el, on) => { el.style.visibility = on ? "visible" : "hidden"; };

  // slip: off the clip. pick: up to the viewer. open, flip. at: where the wheel is on screen.
  function show(state) {
    const pieces = [clip, cover, left, right, sheet, rear];
    if (!state) return pieces.forEach((el) => see(el, false));
    const { slip, pick, open, flip, at } = state, half = wide / 2;
    veil.style.opacity = 0.55 * pick;

    const corners = (up, tall, across) => [[up + tall / 2, across / 2], [up + tall / 2, -across / 2], [up - tall / 2, -across / 2], [up - tall / 2, across / 2]].map((c) => at(...c));
    const ahead = at(0, 0)[3] > 0.3;                 // the wheel is in front of the camera
    see(clip, ahead); clip.style.zIndex = pick ? 0 : 3;
    clip.style.transform = onto(120, 44, corners(0.088, 0.026, 0.07));

    const [X, Y] = spot, turned = open * 180, k = mix(big, 1, open), hinge = mix(X - (big * half) / 2, X, open);
    see(cover, turned < 90 && (ahead || pick > 0)); see(right, open > 0 && open < 1); see(left, turned >= 90 && open < 1); see(sheet, open === 1 && flip <= 0.5); see(rear, flip > 0.5);
    if (!open) {                                     // still in one piece: from the wheel to a flat card facing the viewer
      const flat = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [X + (a * big * half) / 2, Y + (b * big * high) / 2]);
      cover.style.transformOrigin = "0 0";
      cover.style.transform = onto(half, high, corners(-0.004 - 0.045 * slip, 0.17, 0.1314).map((c, i) => [mix(c[0], flat[i][0], pick), mix(c[1], flat[i][1], pick)]));
      dark[1].style.opacity = 0.3 * (1 - pick);      // under the roof it is in the shade
    } else if (open < 1) {
      const place = `translate(${hinge}px, ${Y - high / 2}px)`, lean = Math.sin((turned * Math.PI) / 180);
      right.style.transform = `${place} scale(${k})`;
      cover.style.transformOrigin = "0 50%";
      cover.style.transform = `${place} scale(${k}) perspective(${4 * half}px) rotateY(${-turned}deg)`;
      left.style.transform = `translate(${hinge - half}px, ${Y - high / 2}px) scale(${k}) perspective(${4 * half}px) rotateY(${180 - turned}deg)`;
      dark[0].style.opacity = dark[1].style.opacity = 0.18 * lean;
    } else {
      const x = mix(X, rest[0], flip), y = mix(Y, rest[1], flip), tip = (el, w, h, deg) => { el.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px) perspective(${2.6 * wide}px) scale(${1 - 0.08 * Math.sin(flip * Math.PI)}) rotateX(${deg}deg)`; };
      if (flip <= 0.5) {
        tip(sheet, wide, high, flip * 180);
        if (!begun) { begun = true; glide(50); }
        if (flip && close) { close = false; paint(); }
      } else tip(rear, rear.offsetWidth, rear.offsetHeight, flip * 180 - 180);
    }
  }
  return { size, show };
};
