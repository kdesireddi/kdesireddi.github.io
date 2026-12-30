// Homepage journey: the camera follows the ball from the tee and down the hole as the page scrolls.
// The tee is a set of pictures; from impact on, js/flight.js draws the hole in 3D.
// Scrolling is never intercepted. The page scrolls normally and this moves the pictures behind it.
// Without this script (or with reduced motion or Save-Data) the page shows still pictures instead.
{
  const course = document.querySelector(".course");
  // The menu is clear at the top of the page and on a solid bar after that
  const header = document.querySelector(".site-header"), bar = () => header.classList.toggle("solid", scrollY > 24);
  addEventListener("scroll", bar, { passive: true });
  bar();

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData;

  const flight = course && !calm && window.createFlight?.(course.querySelector(".flight"));

  if (!flight) course?.classList.add("calm"); else {
    course.classList.add("live");
    document.documentElement.classList.add("journey");

    // ---- Timing, in screens scrolled. Must match the section heights in course.css. ----
    const LENGTH = 24.1;
    const T = {
      zoomIn: [0.1, 0.95], lift: [0.9, 1.35], lower: [1.75, 2.1], back: [1.86, 3.2],
      backswing: [2.36, 2.88], down: [2.88, 3.2], through: [3.2, 3.5], hit: 3.2, melt: [3.2, 3.25], chase: [3.2, 3.5],
      cart: [5.88, 6.75], near: [6.85, 7.95], cut: [6.95, 7.65], show: [7.85, 8.05], hide: [8.95, 9.1], close: [9.25, 9.85], away: [9.05, 10],
      // The second shot: turn from the cart to the iron, swing, climb, look across at the clubhouse and its blueprint, then back behind the ball
      pan: [9.33, 11.02], back2: [10.12, 10.7], down2: [10.7, 11.02], through2: [11.02, 11.34], hit2: 11.02, chase2: [11.06, 11.5],
      across: [12.2, 12.95], open: [12.6, 13.45], shut: [14.15, 14.7], leave: [14.25, 15],
      // The putt: walk down to the putter, then pull out behind the ball as it is struck, follow it, and go into the cup
      walk: [15.3, 16.9], swap: 15.7, set: [16.2, 16.95], round: [17.6, 19.05],
      back3: [17.92, 18.28], down3: [18.28, 18.45], through3: [18.45, 18.8], roll: [18.45, 19.45], drop: [19.45, 19.55], chase3: [18.6, 19.35], pull: [18.9, 19.2],
      // The scorecard: as the ball drops, turn to the cart on its path, ride over and get in. The card slides off the wheel, opens, and turns over.
      home: [19.47, 20.12], glance: [19.47, 19.9], ride: [19.54, 20.25], slip: [20.16, 20.26], pick: [20.22, 20.55], unfold: [20.6, 20.95], fade: [21.65, 21.85], flip: [21.85, 22.3],
    };

    // ---- What tools/bake_course.py rendered. Positions are fractions of the picture; `ppm` is widths per metre. ----
    const SCENES = {
      wide: { ar: 2, f: 0.688, horizon: 0.475, eye: 0.6, ballY: 1.98, sky: 2300 / 1600, markers: 0,
        marker: { x: 0.7325, y: 0.7597, ppm: 0.2372 }, close: { x: 0.6495, y: 0.738, ppm: 1.15 },
        swing: { zoom: 1.6, x: 0.5, y: 0.84 },
        // [screen, value] pairs: ball progress, camera distance down the hole (m), and where the horizon and ball sit on screen
        follow: {
          ball: [[3.2, 0], [3.26, 0.016], [3.4, 0.11], [3.65, 0.28], [4, 0.43], [4.9, 0.64], [5.45, 1], [5.78, 2]],
          camera: [[3.3, 0], [3.65, 27], [4, 48], [4.9, 88], [5.45, 191], [5.78, 210], [6.6, 215.4]],
          horizon: [[3.3, 0.34], [3.6, 0.52], [4, 0.6], [4.8, 0.58], [5.45, 0.36], [5.85, 0.36], [6.6, 0.16]],
          height: [[3.3, 0.24], [3.6, 0.38], [4, 0.49], [4.8, 0.53], [5.45, 0.6], [5.85, 0.66], [6.6, 0.86]], aim: [[5.8, 0.5], [6.6, 0.45]],
          zoom: [[3.6, 1], [4, 0.9]], side: [[3.4, 0.55], [4, 0.72], [4.9, 0.72], [5.45, 1]] },
        lean: 2,                                       // the drive finishes this far left of the middle, clear of the cart
        // Second shot. The camera keeps the ball at (x, y) on screen, `far` metres away, turned `turn` degrees to the right, with the horizon at `level`.
        second: { turn: [[11.4, -4], [11.65, 0], [12.25, 53], [14.2, 53], [15.05, -4]], far: [[11.1, 6], [11.3, 18], [11.6, 24], [12.2, 15.3], [14.2, 15.3], [14.9, 22], [15.4, 30]], zoom: [[11.1, 1.1], [11.5, 0.9]],
          x: [[11.6, 0.5], [12.2, 0.4], [14.2, 0.4], [15, 0.5]], y: [[11.2, 0.42], [11.6, 0.34], [12.1, 0.19], [14.2, 0.19], [15, 0.42], [15.4, 0.55]], level: [[11.2, 0.6], [11.6, 0.5], [12.1, 0.23], [14.3, 0.23], [15.1, 0.3]] },
        // Looking across at the clubhouse: metres away, height above it, degrees to the right, zoom, and where it sits on screen
        // The putter close up, behind the ball, and following it: turned from the line of the putt, metres away, height as a share of that, zoom, and where the ball sits
        putt: { near: { turn: -0.44, far: 0.5, rise: 0.5, zoom: 1.2, x: 0.66, y: 0.7 }, back: { turn: 0, far: 2.2, rise: 0.36, zoom: 0.85, x: 0.6, y: 0.7 }, roll: { turn: 0, far: 1.7, rise: 0.42, zoom: 0.9, x: 0.5, y: 0.62 } },
        seat: { zoom: 0.56, x: 0.5, y: 0.29 },         // from the driver's seat: zoom, and where straight ahead sits on screen
        house: { far: 59, up: 17, turn: 55, zoom: 0.92, x: 0.63, y: 0.52 },
        plane: [[3.4, -22], [4.3, 48], [4.8, 66], [5.25, 122]],
        cart: [1.36, 7],                                // metres right of and beyond the camera
        near: { far: 3, rise: 0.25, side: 0.2, size: 0.42, tall: 0.7, x: 0.63, y: 0.6 } },   // close-up: metres away, how far above and beside the engine, zoom, and where the engine sits
      tall: { ar: 0.5625, f: 1.32, horizon: 0.545, eye: 0.7, ballY: 2.15, sky: 3000 / 900, markers: 1,
        marker: { x: 0.7129, y: 0.7127, ppm: 0.4258 }, close: { x: 0.5, y: 0.6079, ppm: 2.15 },
        swing: { zoom: 1.45, x: 0.5, y: 0.78 },
        follow: {
          ball: [[3.2, 0], [3.26, 0.016], [3.4, 0.11], [3.65, 0.28], [4, 0.43], [4.9, 0.64], [5.45, 1], [5.78, 2]],
          camera: [[3.3, 0], [3.65, 27], [4, 48], [4.9, 88], [5.45, 191], [5.78, 210], [6.6, 215.4]],
          horizon: [[3.3, 0.45], [3.6, 0.52], [4, 0.52], [4.8, 0.52], [5.45, 0.36], [5.85, 0.36], [6.6, 0.2]],
          height: [[3.3, 0.28], [3.6, 0.36], [4, 0.42], [4.8, 0.46], [5.45, 0.55], [5.85, 0.6], [6.6, 0.56]], aim: [[5.8, 0.5]],
          zoom: [[3.6, 1.7], [4, 1.5]], side: [[3.4, 0.75], [4, 0.75], [4.9, 0.72], [5.45, 1]] },
        lean: 2.75,
        second: { turn: [[11.4, -4], [11.65, 0], [12.25, 53], [14.2, 53], [15.05, -4]], far: [[11.1, 6], [11.3, 18], [11.6, 24], [12.2, 17], [14.2, 17], [14.9, 22], [15.4, 30]], zoom: [[11.1, 1.9], [11.5, 1.5]],
          x: [[11.6, 0.5], [12.2, 0.45], [14.2, 0.45], [15, 0.5]], y: [[11.2, 0.4], [11.6, 0.32], [12.1, 0.18], [14.2, 0.18], [15, 0.42], [15.4, 0.52]], level: [[11.2, 0.56], [11.6, 0.46], [12.1, 0.23], [14.3, 0.23], [15.1, 0.3]] },
        putt: { near: { turn: -0.44, far: 0.55, rise: 0.5, zoom: 2.5, x: 0.52, y: 0.42 }, back: { turn: 0, far: 2.2, rise: 0.3, zoom: 1.6, x: 0.5, y: 0.5 }, roll: { turn: 0, far: 1.7, rise: 0.42, zoom: 1.9, x: 0.5, y: 0.6 } },
        seat: { zoom: 1.22, x: 0.5, y: 0.32 },
        house: { far: 56, up: 18, turn: 56, zoom: 1.42, x: 0.5, y: 0 },
        plane: [[3.4, -40], [4.3, 46], [4.8, 58], [5.25, 140]],
        cart: [-0.05, 8.1],
        near: { far: 3.4, rise: 0.28, side: 0.2, size: 0.8, tall: 0.5, x: 0.5, y: 0.47 } },
    };

    const $ = (s) => course.querySelector(s);
    const view = $(".view"), sky = $(".sky img"), tee = $(".tee img"), close = $(".close img");
    const marker = $(".marker img"), shadow = $(".marker-shadow"), bot = $(".bot"), plane = $(".plane");
    const note = $("#battlebot .note"), air3d = $(".flight"), canvas = $(".overlay"), machine = $(".machine"), panel = $("#fairway .note"), pause = $("#fairway .halt"), name = $(".name"), ctx = canvas.getContext("2d");
    const ballPic = $(".ball"), clubs = {}, skies = [sky];
    const arms = $(".weapons"), halt = $(".halt");
    const greenNote = $("#green .note"), cardNote = $("#scorecard .note"), cardBox = $(".card3d");
    let cutaway = null, weapons = null, green = null, card = null, drawn = "";
    const tall = matchMedia("(max-aspect-ratio: 4/5)");   // same rule as the <picture> elements

    // The hole map: where each stage is best seen, in screens scrolled
    const STAGES = [1.55, 4.4, 8.3, 13.6, 17.2, 21.2], map = $(".map"), mapBall = $(".map i"), stages = [...map.querySelectorAll("a")];
    let places = [], stage = -1;

    const clamp = (v) => Math.min(1, Math.max(0, v));
    const mix = (a, b, t) => a + (b - a) * t;
    const during = ([a, b], s) => clamp((s - a) / (b - a));
    const soft = (t) => t * t * (3 - 2 * t);
    const settle = (t) => soft(1 - (1 - t) ** 1.5);      // sets off sooner and takes longer to come to rest, so a swing can start on the way
    const rad = Math.PI / 180;

    let S, W, H, w, h, unit, dpr, spotY, houseY, puttY, A, B, C, now = -1, target = 0, last = 0, running = false;

    function layout() {
      S = tall.matches ? SCENES.tall : SCENES.wide;
      W = view.clientWidth; H = view.clientHeight;
      unit = course.offsetHeight / LENGTH;
      w = Math.max(W, H * S.ar); h = w / S.ar;           // same math as object-fit: cover
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = W * dpr; canvas.height = H * dpr;
      air3d.width = W * Math.min(dpr, 1.5); air3d.height = H * Math.min(dpr, 1.5);
      const sharp = Math.min(dpr, Math.max(1, Math.sqrt(4e6 / (W * H))));      // very large windows draw the cart a little less finely
      machine.width = W * sharp; machine.height = H * sharp;

      // Very wide windows crop the picture: mostly from the bottom, as long as the ball stays in view (same as --top in course.css)
      const top = tall.matches ? (H - h) * 0.65 : Math.max(H - h, Math.min((H - h) * 0.3, 0.95 * H - 0.892 * h));

      spotY = tall.matches ? Math.min(S.near.y * H, unit - panel.offsetHeight - 20 - 0.3 * S.near.size * W) : S.near.y * H;      // the engine stays above its heading on phones

      houseY = tall.matches ? (76 + unit - $("#approach .note").offsetHeight - 20) / 2 : S.house.y * H;      // and so does the clubhouse

      puttY = unit - greenNote.offsetHeight - 20;                  // on phones the putter stays above its card

      places = stages.map((a) => [a.offsetLeft + a.offsetWidth / 2, a.offsetTop + a.offsetHeight / 2]);

      card?.size({ W, unit, tall: tall.matches, edge: map.offsetWidth ? 76 : 0, left: cardNote.offsetLeft, note: [cardNote.offsetWidth, cardNote.offsetHeight] });

      // Three camera positions, each a zoom (k) and an offset of the tee picture
      const at = (k, spot, x, y) => ({ k, x: x - spot.x * w * k, y: y - spot.y * h * k });
      const m = S.marker, c = S.close, [bx, by] = project(0, S.ballY, 0);
      A = { k: 1, x: (W - w) / 2, y: top };
      // On short phones the robot moves up so its note doesn't cover it
      const room = tall.matches ? unit - note.offsetHeight - 20 - 0.05 * c.ppm * w : Infinity;
      B = at(c.ppm / m.ppm, m, (W - w) / 2 + c.x * w, Math.min(top + c.y * h, room));
      C = at(S.swing.zoom, { x: bx, y: by }, S.swing.x * W, S.swing.y * H);

      for (const el of skies) el.style.width = w + "px";
      tee.style.width = close.style.width = w + "px";
      for (const [el, metres] of [[marker, 0.486], [shadow, 1.6], [bot, 0.35]]) el.style.width = metres * c.ppm * w + "px";
      if (weapons) {
        const wide = 0.35 * c.ppm * w, [, , a, b] = weapons.BOX;
        arms.style.width = (a / 1400) * wide + "px"; arms.style.height = (b / 1400) * wide + "px";
        weapons.size(wide * dpr);
      }
    }

    // World metres (right, toward the green, up) to a fraction of the tee picture
    const project = (x, y, z) => [0.5 + (x / y) * S.f, S.horizon + ((S.eye - z) / y) * S.f * S.ar];

    // Zooming between two camera positions around one fixed point, so nothing slides
    function between(a, b, t) {
      const k = a.k * (b.k / a.k) ** t, u = (k - a.k) / (b.k - a.k);
      return { k, x: mix(a.x, b.x, u), y: mix(a.y, b.y, u) };
    }

    function render(s) {
      const zoomed = soft(during(T.zoomIn, s)), back = settle(during(T.back, s));
      const cam = back ? between(B, C, back) : between(A, B, zoomed);
      const air = s > T.hit && flight.ready() ? follow(s) : null, melt = air ? during(T.melt, s) : 0;
      const m = S.marker, horizon = air ? air.cy : cam.y + S.horizon * h * cam.k, onTee = melt < 1 ? "" : "hidden";

      if (air?.putt) visible(air);
      // Once the driver's view stops moving there is no need to draw it again
      const same = air?.seat && s > T.ride[1] && [air.x, air.y, W, H].join() === drawn;
      if (air && !same) flight.draw(air, W, H);
      air3d.style.opacity = melt;
      air3d.style.visibility = air ? "" : "hidden";
      tee.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})`;
      tee.style.visibility = onTee;
      // The sky moves the other way as the camera turns; mirrored copies either side carry it on
      const slide = air ? 0.75 * air.turn * Math.min(air.zoom, W * 1.9) : 0, skyX = (W - w) / 2 - (slide - 2 * w * Math.floor((slide + w) / (2 * w))), skyY = horizon + 0.03 * h * cam.k - w * S.sky;
      skies.forEach((el, i) => {
        el.style.transform = `translate(${skyX + [0, 2, 0][i] * w}px, ${skyY}px)` + (i ? " scaleX(-1)" : "");
        el.style.visibility = i === 0 || (i === 1 ? skyX + w < W : skyX > 0) ? "" : "hidden";
      });

      // The map comes in once the page is moving
      const known = during([0.45, 0.8], s), leg = Math.max(0, STAGES.filter((v) => v <= s).length - 1), way = leg < 5 ? leg + during([STAGES[leg], STAGES[leg + 1]], s) : 5;
      map.style.visibility = known ? "visible" : "hidden"; map.style.opacity = known;
      const [from, to] = [places[leg], places[Math.min(5, leg + 1)]];
      mapBall.style.transform = `translate(${mix(from[0], to[0], way - leg)}px, ${mix(from[1], to[1], way - leg)}px)`;
      if (Math.round(way) !== stage) { stage = Math.round(way); stages.forEach((a, i) => (i === stage ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); }

      // The name rides up with the page, out from behind the treetops
      name.style.transform = `translateY(${-s * unit}px)`;
      name.style.visibility = s < 1 ? "" : "hidden";

      // The close-up is locked to the marker, and fades in only once it is nearly full size
      const mx = cam.x + m.x * w * cam.k, my = cam.y + m.y * h * cam.k, z = (cam.k * m.ppm) / S.close.ppm;
      const near = close.complete && close.naturalWidth ? soft(clamp((z - 0.5) / 0.4)) : 0;
      close.style.opacity = near;
      close.style.visibility = near ? "" : "hidden";
      close.style.transform = `translate(${mx - S.close.x * w * z}px, ${my - S.close.y * h * z}px) scale(${z})`;

      const lift = soft(during(T.lift, s)) * (1 - soft(during(T.lower, s)));
      const rise = lift * (S.close.y * h + 0.18 * S.close.ppm * w) * z;
      marker.style.transform = `translate(${mx}px, ${my - rise}px) scale(${z}) translate(-50%, -68%)`;
      shadow.style.transform = `translate(${mx}px, ${my}px) scale(${z * (1 + 0.25 * lift)}, ${z * mix(0.55, 1, clamp((z - 0.21) / 0.79))}) translate(-50%, -50%)`;
      shadow.style.opacity = 1 - 0.92 * lift;
      const robot = `translate(${mx + 0.0125 * S.close.ppm * w * z}px, ${my}px) scale(${z})`;
      bot.style.transform = `${robot} translate(-50%, -60%)`;
      bot.style.opacity = arms.style.opacity = clamp(lift * 14);
      if (weapons) {                                     // they spin up as the block lifts clear, and stop before it comes back down
        const [x, y] = weapons.BOX, px = (0.35 * S.close.ppm * w) / 1400;
        arms.style.transform = `${robot} translate(${(x - 700) * px}px, ${(y - 456) * px}px)`;
        weapons.show(lift > 0, s > T.lift[0] + 0.25 && s < T.lower[0]);
      }
      marker.style.visibility = shadow.style.visibility = onTee;

      // The aircraft glides across from the left, above the ball, and out to the right. It stays one size.
      const path = S.plane, over = s > path[0][0] && s < path[path.length - 1][0], across = during([path[0][0], path[path.length - 1][0]], s);
      plane.style.visibility = over ? "" : "hidden";
      if (over) plane.style.transform = `translate(${along(path, s) * W / 100}px, ${-across * 5}vh) translateX(-50%) rotate(${mix(7, 3, across)}deg)`;

      draw(s, cam, air);

      // The cart, the cutaway and the engine's controls
      const seat = cutaway && air?.near, seen = cutaway && air && s > T.cart[0] && s < T.through2[1], cut = soft(during(T.cut, s)) * (1 - soft(during(T.close, s))), ui = during(T.show, s) * (1 - during(T.hide, s));
      machine.style.visibility = seen || seat ? "" : "hidden";
      machine.style.opacity = seat ? 1 - (air.open || 0) : 1;
      panel.style.opacity = ui;
      panel.style.pointerEvents = ui ? "" : "none";
      if (seat) { if (!same) cutaway.show({ cam: air, W, H, x: SEAT.x, y: SEAT.y, roll: 0, cut: 0, dim: 0, seat: true, way: SEAT.way }); }
      else cutaway?.show(seen ? { cam: air, W, H, ...cartAt(s), cut, dim: 0.66 * cut } : null);
      drawn = seat ? [air.x, air.y, W, H].join() : "";

      // The scorecard
      const shown = air?.seat && seat && card;
      cardBox.style.visibility = shown ? "visible" : "hidden";
      cardNote.style.opacity = 1 - during(T.fade, s);
      cardNote.style.pointerEvents = s > T.fade[1] ? "none" : "";
      card?.show(shown ? { slip: soft(during(T.slip, s)), pick: soft(during(T.pick, s)), open: soft(during(T.unfold, s)), flip: soft(during(T.flip, s)), at: onWheel(air) } : null);
    }

    // ---- The cart on its path beside the green, facing back to the clubhouse ----
    const SEAT = { y: 371.5, x: flight.path(371.5), way: Math.atan2(flight.path(371) - flight.path(372), -1) };
    const inCart = (a, b, z) => [SEAT.x + a * Math.sin(SEAT.way) - b * Math.cos(SEAT.way), SEAT.y + a * Math.cos(SEAT.way) + b * Math.sin(SEAT.way), flight.ground(SEAT.x, SEAT.y) + z];
    // From the putt to the driver's seat: turn to the cart as the ball drops, ride over to its open side, and look ahead while getting in
    function aboard(s, cam) {
      const t = soft(during(T.home, s)), g = soft(during(T.ride, s)), out = { ...cam, seat: s > T.home[0] };
      if (out.seat) {
        const path = [[cam.x, cam.y, cam.z], [cam.x + 9, cam.y + 5, cam.z + 1.6], inCart(-1.1, -4.2, 2.1), inCart(-0.36, 0.27, 1.51)];
        const [x, y, z] = [0, 1, 2].map((i) => (1 - g) ** 3 * path[0][i] + 3 * g * (1 - g) ** 2 * path[1][i] + 3 * g * g * (1 - g) * path[2][i] + g ** 3 * path[3][i]);
        const u = soft(clamp(W > H ? (g - 0.5) / 0.44 : (g - 0.62) / 0.37)), [ax, ay] = inCart(8 * u, 0.27 * u, 0);      // looks at the cart, then out over its hood
        Object.assign(out, { x, y, z, turn: mix(cam.turn, Math.atan2(ax - x, ay - y), soft(during(T.glance, s))), zoom: mix(cam.zoom, Math.min(S.seat.zoom * W, 0.86 * H), t), cx: mix(cam.cx, S.seat.x * W, t), cy: mix(cam.cy, S.seat.y * H, t) });
      }
      const [px, , , far] = lookFrom(out)(...inCart(0, 0, 1));
      out.near = out.seat || (far > 1 && px > -0.2 * W && px < 1.2 * W);      // the cart is in the picture
      return out;
    }
    // Where a spot on the steering wheel is on screen: metres up the wheel, and to the left of its middle
    const onWheel = (cam) => { const look = lookFrom(cam), { c, U, W: out } = cutaway.WHEEL; return (up, left) => look(...inCart(c[0] + U[0] * up + out[0] * 0.036, c[1] + left, c[2] + U[2] * up + out[2] * 0.036)); };

    // ---- Following the ball ----
    // A value that passes smoothly through [screen, value] pairs. The smoothing starts from nothing at `start`.
    function along(keys, s, start = T.hit) {
      const at = (x) => {
        if (x <= keys[0][0]) return keys[0][1];
        for (let i = 1; i < keys.length; i++) if (x < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], (x - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
        return keys[keys.length - 1][1];
      };
      const r = Math.min(0.16, Math.max(0, s - start) * 0.8);
      let sum = 0;
      for (let i = -4; i <= 4; i++) sum += at(s + (r * i) / 4) * (5 - Math.abs(i));
      return sum / 25;
    }

    // A small fade: starts a touch left, drifts back and lands in the middle of the fairway
    const CARRY = 205, ROLL = 220, FADE = 5;
    const PULL = Math.atan2(flight.centre(CARRY) * 0.94 - FADE * Math.PI, CARRY - 2);   // start line; START in tools/bake_course.py matches it
    // The second shot is dead straight and finishes 16 feet left of the flag, at (3, 372)
    const PUTT = [-1.6, 370.2], rest = () => [flight.centre(ROLL) - S.lean, ROLL];
    const aim2 = () => { const [x, y] = rest(); return Math.atan2(PUTT[0] - x, PUTT[1] - y); };
    function ballAt(u) {                                 // 0 = tee, 1 = landing, 2 = stopped, 3 = on the green, 4 = beside the hole
      if (u > 2) {
        const from = rest(), end = PUTT, far = 1 - 8.6 / Math.hypot(end[0] - from[0], end[1] - from[1]), on = [mix(from[0], end[0], far), mix(from[1], end[1], far)], v = u - 2;
        if (v > 1) { const r = 1 - (2 - v) ** 2, x = mix(on[0], end[0], r), y = mix(on[1], end[1], r); return [x, y, flight.ground(x, y) + 0.03 + (r < 0.4 ? 0.9 * Math.sin((r / 0.4) * Math.PI) : 0)]; }
        return [mix(from[0], on[0], v), mix(from[1], on[1], v), 27 * Math.sin(Math.PI * v) ** 1.15 + mix(flight.ground(...from), flight.ground(...on), v) + mix(0.0213, 0.03, v)];
      }
      if (u > 1) {
        const r = 1 - (2 - u) ** 2, y = mix(CARRY, ROLL, r), x = flight.centre(y) * mix(0.94, 1, r) - S.lean * r;
        const hop = r < 0.5 ? 1.5 * Math.sin((r / 0.5) * Math.PI) : r < 0.75 ? 0.4 * Math.sin(((r - 0.5) / 0.25) * Math.PI) : 0;
        return [x, y, flight.ground(x, y) + mix(0.03, 0.0213, r) + hop];
      }
      const y = mix(S.ballY, CARRY, u), end = flight.centre(CARRY) * 0.94;
      const x = end * u - FADE * Math.sin(Math.PI * u);
      return [x, y, 30 * Math.sin(Math.PI * u) ** 1.5 + mix(0.047, flight.ground(end, CARRY) + 0.03, u)];
    }

    // The ball's path without its bounces and hard landing, for the camera to follow
    function steady(keys, s) {
      const r = Math.min(0.24, Math.max(0, s - T.hit) * 0.5), sum = [0, 0, 0];
      for (let i = -4; i <= 4; i++) {
        const u = Math.min(2, along(keys, s + (r * i) / 4)), p = ballAt(u);
        if (u > 1) p[2] = flight.ground(p[0], p[1]) + 0.03;
        for (let k = 0; k < 3; k++) sum[k] += (p[k] * (5 - Math.abs(i))) / 25;
      }
      return sum;
    }

    // Where the camera is, chosen so the ball sits at a planned height on screen
    function follow(s) {
      const F = S.follow, ball = steady(F.ball, s), start = C.y + S.horizon * h * C.k;
      const key = (keys, first) => along([[T.hit, first], ...keys], s);
      const cam = { cx: key(F.aim, 0.5) * W, cy: key(F.horizon, start / H) * H, zoom: key(F.zoom, (S.f * w * C.k) / W) * W, y: key(F.camera, 0) };
      const d = ball[1] - cam.y;
      cam.x = ball[0] * key(F.side, 0) + S.lean * soft(during([5.5, 6.6], s));
      cam.z = ball[2] + ((key(F.height, S.swing.y - (0.047 * S.f * w * C.k) / S.ballY / H) * H - cam.cy) * d) / cam.zoom;
      // Hold still at impact, then set off after the ball
      cam.turn = 0;
      const e = soft(during(T.chase, s)), tee = { x: 0, y: 0, z: S.eye, cx: W / 2, cy: start, zoom: S.f * w * C.k };
      for (const k in tee) cam[k] = mix(tee[k], cam[k], e);
      cam.z = Math.max(cam.z, flight.ground(cam.x, cam.y) + 0.55);
      cam.markers = S.markers;
      // Short, wide windows: look a little higher, so the cart's roof clears the menu
      if (cutaway && s > T.cart[0]) {
        const c = cartAt(s), roof = lookFrom(cam)(c.x, c.y, flight.ground(c.x, c.y) + 2.1)[1];
        cam.cy += Math.max(0, 84 - roof) * soft(during([5.95, 6.6], s));
      }
      return s > T.pan[0] ? onward(s, approach(s, cam), start) : approach(s, cam);
    }

    // A camera that puts the point p at (bx, by) on screen
    function framing(p, turn, far, zoom, bx, by, cy, cx = W / 2) {
      const f = [Math.sin(turn), Math.cos(turn)], side = ((bx - cx) * far) / zoom;
      return { x: p[0] - f[0] * far - f[1] * side, y: p[1] - f[1] * far + f[0] * side, z: p[2] + ((by - cy) * far) / zoom, turn, zoom, cx, cy };
    }
    const blend = (a, b, t) => { const out = { ...a }; for (const k in b) out[k] = mix(a[k], b[k], t); return out; };
    const shot2 = (s) => (s > T.hit2 ? along(SHOT2, s, T.hit2) : 0);
    const SHOT2 = [[11.02, 0], [11.12, 0.05], [11.4, 0.25], [11.75, 0.41], [12.2, 0.485], [14.4, 0.56], [14.9, 0.76], [15.35, 1], [15.7, 2]];

    // The second shot's path with its landing eased, for the camera
    function glide(s) {
      const r = Math.min(0.34, (s - T.hit2) * 0.4), sum = [0, 0, 0];
      for (let i = -5; i <= 5; i++) ballAt(2 + 1e-6 + Math.min(1, shot2(s + (r * i) / 5))).forEach((v, k) => { sum[k] += (v * (6 - Math.abs(i))) / 36; });
      return sum;
    }

    // From the cart to the green
    function onward(s, cam, start) {
      const P = S.second, spot = rest(), low = flight.ground(...spot), turn = aim2();
      const swing = framing([...spot, low + 0.0213], turn, S.ballY, S.f * w * C.k, 0.53 * W, 0.85 * H, start);
      if (s <= T.chase2[0]) return keepUp(blend(cam, swing, settle(during(T.pan, s))));
      const key = (k) => along(P[k], s, T.hit2);
      // Behind the ball as it climbs, round to its side at the top, and behind it again on the way down
      let to = framing(glide(s), key("turn") * rad, key("far"), key("zoom") * W, key("x") * W, key("y") * H, key("level") * H);
      to = blend(swing, to, soft(during(T.chase2, s)));
      const over = soft(during(T.across, s)) * (1 - soft(during(T.leave, s)));
      if (over) {
        const N = S.house, zoom = N.zoom * W, z = flight.ground(43, 322) + 4;
        to = blend(to, framing([43, 322, z], N.turn * rad, N.far, zoom, N.x * W, houseY, houseY - (N.up / N.far) * zoom, N.x * W), over);
      }
      if (s > T.walk[0] && green) return aboard(s, { ...cam, ...puttCam(s, { p: glide(s), turn: key("turn") * rad, far: key("far"), zoom: key("zoom") * W, x: key("x") * W, y: key("y") * H, rise: ((key("y") - key("level")) * H) / (key("zoom") * W) }), open: 0, putt: putting(s) });
      const view = keepUp({ ...cam, ...to, open: during(T.open, s) * (1 - during(T.shut, s)) });
      return s > T.shut[0] ? aboard(s, view) : view;
    }

    // ---- The putt ----
    const HOLE = [3, 372], LINE = Math.atan2(HOLE[0] - PUTT[0], HOLE[1] - PUTT[1]);
    const onGrass = (x, y, z = 0.0213) => [x, y, flight.ground(x, y) + z];
    // Glides from one view to the next. Distance and zoom change by the same share each step, so the walk in keeps an even pace.
    function puttCam(s, from) {
      const P = S.putt, view = (k, p) => ({ ...P[k], p, turn: LINE + P[k].turn, zoom: P[k].zoom * W, x: P[k].x * W, y: tall.matches && k === "near" ? Math.min(P[k].y * H, puttY - 0.29 * W) : P[k].y * H });
      const to = (a, b, t) => { if (!t) return a; const out = { p: a.p.map((v, i) => mix(v, b.p[i], t)) }; for (const k of ["turn", "rise", "x", "y"]) out[k] = mix(a[k], b[k], t); for (const k of ["far", "zoom"]) out[k] = a[k] * (b[k] / a[k]) ** t; return out; };
      const still = onGrass(...PUTT), r = green.rolled(during(T.roll, s));
      // From behind the ball the hole has to be in view, and its flag too if there is room: look from lower down on short screens
      const behind = view("back", still); behind.rise = Math.min(behind.rise, Math.max(0.2, (behind.y - 64 - 0.218 * behind.zoom) / (0.69 * behind.zoom)));
      let v = to(from, view("near", still), soft(during(T.walk, s)));
      if (s < T.walk[1]) { const k = (v.far - S.putt.near.far) / (from.far - S.putt.near.far); v.p = still.map((p, i) => mix(p, from.p[i], k)); }      // turns to the ball as it closes in, so it stays in frame
      v = to(v, behind, soft(during(T.round, s)));
      v = to(v, view("roll", onGrass(r.x, r.y)), soft(during(T.chase3, s)));
      const cam = framing(v.p, v.turn, v.far, v.zoom, v.x, v.y, v.y - v.rise * v.zoom, v.x);
      cam.z = Math.max(cam.z, flight.ground(cam.x, cam.y) + Math.min(0.55, 0.3 * v.far));
      return cam;
    }
    // Where the ball, putter and flag are
    function putting(s) {
      if (s < T.swap) return null;
      const b = green.rolled(during(T.roll, s) + during(T.drop, s)), top = green.back;
      const back = soft(during(T.back3, s)), down = during(T.down3, s), on = during(T.through3, s), settled = soft(during([15.7, 16.7], s)), arrive = settle(during(T.set, s));
      const swing = on ? -0.75 * top * Math.sin(on * Math.PI / 2) : down ? top * Math.cos(down * Math.PI / 2) : top * back;
      return {
        ball: { x: b.x, y: b.y, z: flight.ground(b.x, b.y) + b.z, r: green.R, turn: b.gone / green.R, way: b.way, dark: clamp(-b.z / 0.25), sunk: b.z < 0 },
        putter: s > T.set[0] && s < T.pull[1] ? { x: PUTT[0], y: PUTT[1], aim: green.aim, swing, lift: 0.3 * (1 - arrive), back: 0.45 * (1 - arrive), aside: 4.5 * soft(during([18.72, 19.2], s)) } : null,
        hole: { x: HOLE[0], y: HOLE[1], r: green.CUP }, flag: { tall: mix(6.5, 1.55, settled), thick: mix(0.045, 0.009, settled), up: soft(during(T.pull, s)) },
      };
    }
    // The ball and flagstick never get too small to see
    function visible(air) {
      const { ball, hole, flag } = air.putt, look = lookFrom(air), away = (x, y) => Math.max(0.2, look(x, y, 0)[3]) / air.zoom;
      if (!ball.sunk) ball.r = Math.max(ball.r, 4.5 * away(ball.x, ball.y));
      // Looking down, this kind of camera stretches a ball into an egg, so it is drawn that much flatter
      ball.flat = Math.sqrt(Math.max(0.2, 1 - ((air.z - ball.z) / Math.max(0.2, look(ball.x, ball.y, 0)[3])) ** 2));
      ball.z += ball.r * ball.flat;
      flag.thick = Math.max(flag.thick, 0.75 * away(hole.x, hole.y));
    }
    const keepUp = (cam) => { cam.z = Math.max(cam.z, flight.ground(cam.x, cam.y) + 0.55); return cam; };

    // World point to screen: x, y, pixels per metre there, and how far in front of the camera it is
    const lookFrom = (cam) => {
      const sin = Math.sin(cam.turn || 0), cos = Math.cos(cam.turn || 0);
      return (x, y, z) => { const a = x - cam.x, b = y - cam.y, d = a * sin + b * cos; return [cam.cx + ((a * cos - b * sin) / d) * cam.zoom, cam.cy + ((cam.z - z) / d) * cam.zoom, cam.zoom / d, d]; };
    };

    // ---- Ball, tracer, flag and club ----
    function draw(s, cam, air) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (air?.seat) return;
      const scale = w * cam.k;
      const put = air ? lookFrom(air) : (x, y, z) => { const p = project(x, y, z); return [cam.x + p[0] * scale, cam.y + p[1] * h * cam.k, (S.f / y) * scale, y]; };

      let spot = [0, S.ballY, 0.047];
      if (air) {
        const u = s > T.hit2 ? 2 + shot2(s) : along(S.follow.ball, s), dist = 370 - air.y;
        spot = ballAt(u);

        const [fx, fy, fp, fd] = put(3, 372, flight.ground(3, 372)), tall_ = 6.5 * fp;
        ctx.globalAlpha = (fd > 1 && !air.putt) * clamp((s - T.hit) / 0.08) * mix(0.55, 1, clamp(1 - dist / 200));
        ctx.lineWidth = Math.max(1.3, 0.09 * fp); ctx.strokeStyle = "#fafaf8";
        ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - tall_); ctx.stroke();
        ctx.fillStyle = "#e0342b";
        ctx.beginPath(); ctx.moveTo(fx, fy - tall_); ctx.lineTo(fx + 0.6 * tall_, fy - 0.83 * tall_); ctx.lineTo(fx, fy - 0.66 * tall_); ctx.fill();
        ctx.globalAlpha = 1;

        // Tracer: the whole flight on the way up, then a shorter tail that fades out behind the ball
        const shot = u > 2 ? 2 : 0, v = u - shot, tail = soft(clamp((v - (shot ? 0.57 : 0.4)) / 0.2)), top = Math.min(v, 1), from = Math.max(0, mix(0, v - (shot ? 0.35 : 0.2), tail)) + (v > 1 ? (v - 1) * 0.6 : 0);
        if (from < top) {
          ctx.lineWidth = 3; ctx.lineCap = "butt"; ctx.strokeStyle = "#fff";
          let last = null;
          for (let i = 0; i <= 90; i++) {
            const p = ballAt(shot + mix(from, top, i / 90) + (shot ? 1e-6 : 0));
            const q = put(...p);
            if (q[3] < 0.6) { last = null; continue; }
            if (last) { ctx.globalAlpha = mix(1, clamp(i / 60) * mix(clamp((q[3] - 14) / 22), 1, clamp(2 * Math.abs(air.turn) - 0.3)), tail); ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
            last = q;
          }
          ctx.globalAlpha = 1;
        }
        const floor = flight.ground(spot[0], spot[1]), high = spot[2] - floor;
        const [gx, gy, gp, gd] = put(spot[0] + high * 0.8, spot[1], floor);
        if (v > 0.9 && high < 8 && gd > 0.5 && !air.putt) {
          const r = Math.max(9, 0.055 * gp) * (1 + high * 0.12), shade = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
          for (const [at, k] of [[0, 0.62], [0.45, 0.5], [1, 0]]) shade.addColorStop(at, `rgba(12,28,8,${k * (1 - high / 8)})`);
          ctx.save(); ctx.translate(gx + Math.max(3, 0.014 * gp), gy + 1); ctx.scale(1, 0.38); ctx.fillStyle = shade; ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.restore();
        }
      }
      // The iron's swing is the driver's, moved to where the ball lies
      let place = null;
      if (air && s > T.pan[0] && s < T.through2[1] + 0.1) {
        const turn = aim2(), [x, y] = rest(), low = flight.ground(x, y), sin = Math.sin(turn), cos = Math.cos(turn);
        place = (a, b, z) => put(x + a * cos + (b - S.ballY) * sin, y - a * sin + (b - S.ballY) * cos, low + z);
        if (s > T.hit2) scar(s, place);
      }
      const [bx, by, ppm, ahead] = put(...spot), size = Math.max(13 - 4 * during([14.9, 15.4], s), 0.0455 * ppm);
      if (ballPic.complete && ballPic.naturalWidth && ahead > 0.5 && !air?.putt) ctx.drawImage(ballPic, bx - size / 2, by - size / 2, size, size);

      if (s > T.zoomIn[1] && s < T.through[1]) {
        const fast = s > mix(...T.down, 0.6);           // a few fainter copies read as motion blur
        for (let i = fast ? 4 : 0; i >= 0; i--) club(DRIVER, s - i * 0.008, put, i ? 0.15 : 1);
      }
      if (place) {
        const fast = s > mix(...T.down2, 0.6);
        for (let i = fast ? 4 : 0; i >= 0; i--) club(IRON, s - i * 0.008, place, i ? 0.15 : 1);
        if (s > T.hit2) turf(s, place);
      }
    }

    // ---- The divot: a shallow scar just ahead of the ball, and the turf that came out of it ----
    const luck = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };
    const blob = (points) => { ctx.beginPath(); points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.fill(); };
    function scar(s, place) {
      const grown = clamp((s - T.hit2) / 0.03), long = 0.165 * grown;
      if (place(0, S.ballY, 0)[3] < 0.4) return;
      for (const [fat, colour, back] of [[1.16, "rgba(24,40,14,0.55)", 0.006], [1, "#4a3620", 0], [0.72, "#6b4e2d", -0.012]]) {
        ctx.fillStyle = colour;
        const edge = [];
        for (let i = 0; i <= 26; i++) {
          const a = (i / 26) * 2 * Math.PI, along_ = 0.5 - 0.5 * Math.cos(a), rough = 1 + 0.32 * (luck(i % 26) - 0.5);
          edge.push(place(0.027 * fat * rough * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.55, S.ballY + 0.012 - back + (long + 2 * back) * along_, 0));
        }
        blob(edge);
      }
      for (let i = 0; i < 16; i++) { const [x, y, p] = place(0.04 * (luck(i + 60) - 0.5), S.ballY + 0.02 + long * luck(i + 80), 0); ctx.fillStyle = luck(i) < 0.5 ? "#3a2917" : "#866539"; ctx.fillRect(x, y, 0.005 * p, 0.0025 * p); }
    }
    function turf(s, place) {
      const t = (s - T.hit2) / 0.3;
      if (t > 1.2) return;
      ctx.globalAlpha = 1 - clamp((t - 0.8) / 0.4);
      // Loose soil and grass
      for (let i = 0; i < 46; i++) {
        const up = 0.35 + 1.5 * luck(i + 7), z = 0.01 + up * t - 1.75 * t * t;
        if (z < 0) continue;
        const [x, y, p, d] = place(0.8 * (luck(i + 31) - 0.5) * t + 0.03 * (luck(i + 3) - 0.5), S.ballY + 0.08 * luck(i + 11) + (0.5 + 2.4 * luck(i + 53)) * t, z), size = (0.003 + 0.007 * luck(i + 71)) * p, a = 6 * luck(i) + 9 * t;
        if (d < 0.4) continue;
        ctx.fillStyle = ["#4a3620", "#6b4e2d", "#4f7f2c", "#6fa63e", "#38591f"][i % 5];
        blob([[x + size * Math.cos(a), y + size * Math.sin(a)], [x - 0.5 * size * Math.sin(a), y + 0.5 * size * Math.cos(a)], [x - size * Math.cos(a), y - size * Math.sin(a)], [x + 0.5 * size * Math.sin(a), y - 0.5 * size * Math.cos(a)]]);
      }
      // The strip of turf itself, turning over as it goes: grass on one side, soil on the other
      const z = 0.03 + 1.75 * t - 1.75 * t * t, [x, y, p, d] = place(0.1 * t, S.ballY + 0.1 + 1.9 * t, Math.max(0.01, z));
      if (d > 0.4) {
        const spin = 0.25 + 7 * t, tilt = Math.cos(spin), roll = 0.35 + 1.6 * t, thick = 0.011 * p, cos = Math.cos(roll), sin = Math.sin(roll);
        const slab = (shift) => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * 2 * Math.PI, k = 1 + 0.3 * (luck(i + 200) - 0.5), u = 0.05 * p * k * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6, v = 0.023 * p * k * Math.sin(a) * (0.25 + 0.75 * Math.abs(tilt)) + shift; return [x + u * cos - v * sin, y + u * sin + v * cos]; });
        ctx.fillStyle = "#4a3620"; blob(slab(thick * 0.6)); ctx.fillStyle = "#5e4427"; blob(slab(thick * 0.25));
        ctx.fillStyle = tilt > 0 ? "#5f9a35" : "#73552f"; blob(slab(-thick * 0.4));
        ctx.lineWidth = Math.max(1, 0.0016 * p);
        for (let i = 0; i < 26; i++) { const u = (luck(i + 300) - 0.5) * 0.088 * p, v = (luck(i + 340) - 0.5) * 0.034 * p * Math.abs(tilt) - thick * 0.4, l = (0.004 + 0.009 * luck(i + 380)) * p * (tilt > 0 ? 1 : 0.5); ctx.strokeStyle = tilt > 0 ? ["#7fb948", "#4c8029", "#92c95a"][i % 3] : ["#3f2d19", "#86663a", "#5e4427"][i % 3]; ctx.beginPath(); ctx.moveTo(x + u * cos - v * sin, y + u * sin + v * cos); ctx.lineTo(x + u * cos - v * sin + l * (luck(i + 420) - 0.4), y + u * sin + v * cos - l); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    }

    // ---- The golf cart and the air engine inside it (drawn by js/cutaway.js) ----
    // Where the cart is, how far it is cut away, and the camera's move in close and back out again
    function cartAt(s) {
      const [right, ahead] = S.cart, left = 12 * (1 - during(T.cart, s)) ** 1.8, far = ahead * Math.max(1, 0.29 * W / (0.62 * H - 80));      // a little farther off on short, wide windows
      return { x: flight.centre(ROLL) + right - left * cutaway.FWD[0], y: 215.4 + far - left * cutaway.FWD[1], roll: -left / 0.23 };
    }
    function approach(s, cam) {
      const t = soft(during(T.near, s)) * (1 - soft(during(T.away, s)));
      if (!cutaway || !t) return cam;
      const c = cartAt(T.near[0]), [bx, by, bz] = cutaway.BAY, e = [c.x + bx * cutaway.FWD[0] + by * cutaway.LEFT[0], c.y + bx * cutaway.FWD[1] + by * cutaway.LEFT[1], flight.ground(c.x, c.y) + bz + 0.09];
      const N = S.near, d = e[1] - cam.y, [px, py, ppm] = lookFrom(cam)(...e);
      // Blend what matters on screen (distance, size and place of the engine), so it glides without a wobble
      const far = d * (N.far / d) ** t, size = ppm * ((Math.min(N.size * W, N.tall * H) / ppm) ** t), side = mix(e[0] - cam.x, -N.side * N.far, t), rise = mix(cam.z - e[2], N.rise * N.far, t);
      const zoom = size * far;
      return { ...cam, x: e[0] - side, y: e[1] - far, z: e[2] + rise, zoom, cx: mix(px, N.x * W, t) - side * size, cy: mix(py, spotY, t) - rise * size };
    }

    // A two-part swing on a tilted plane: arms turn about the shoulders, the club hinges at the hands.
    // `tip` is where the shaft meets the head at impact, from the ball's spot on the ground; `head` is from there to the middle of the club's picture.
    const ARMS = 0.6;
    const DRIVER = { pic: "club", lie: [-0.559, 0, 0.829], long: 1, butt: 0.1, tip: [-0.0757, -0.0374, 0.0846], head: [0.0757, -0.015, -0.0496], shade: [0.05, -0.04], pull: PULL, times: [T.backswing, T.down, T.through] };
    const IRON = { pic: "iron", lie: [-0.485, 0, 0.8745], long: 0.85, butt: 0.07, tip: [-0.064, -0.0313, 0.0787], head: [0.068, 0.002, -0.0517], shade: [0.022, 0.004], pull: 0, times: [T.back2, T.down2, T.through2] };
    function club(kind, s, put, alpha) {
      const LIE = kind.lie, CLUB = kind.long, PULL = kind.pull, arc = (a) => [-LIE[0] * Math.cos(a), Math.sin(a), -LIE[2] * Math.cos(a)];
      const b = during(kind.times[0], s) ** 2.2, d = during(kind.times[1], s), t = during(kind.times[2], s);
      let arms = -1.5 - 68.5 * b, shaft = -3.5 - 121.5 * b ** 1.25;
      if (d) { arms = -70 * (1 - d) ** 1.5; shaft = -125 * (1 - d ** 1.2); }
      if (t) { arms = 90 * t; shaft = 210 * t; }
      alpha *= 1 - clamp((t - 0.2) / 0.22);
      if (alpha <= 0) return;

      const tip0 = [kind.tip[0], S.ballY + kind.tip[1], kind.tip[2]], a = arc(arms * rad), c = arc(shaft * rad);
      const hands = [0, 1, 2].map((i) => tip0[i] + LIE[i] * (CLUB + ARMS) + a[i] * ARMS);
      const aim = ([x, y, z]) => [x * Math.cos(PULL) + (y - S.ballY) * Math.sin(PULL), S.ballY + (y - S.ballY) * Math.cos(PULL) - x * Math.sin(PULL), z];   // swing along the start line
      const shaftAt = (r) => aim([0, 1, 2].map((i) => hands[i] + c[i] * r));
      const tip = [0, 1, 2].map((i) => hands[i] + c[i] * CLUB);

      // Turn the head with the shaft (rotation about the swing plane's axis)
      const o = kind.head, n = [LIE[2], 0, -LIE[0]], cos = Math.cos(shaft * rad), sin = Math.sin(shaft * rad);
      const dot = o[0] * n[0] + o[2] * n[2], cross = [-n[2] * o[1], n[2] * o[0] - n[0] * o[2], n[0] * o[1]];
      const head = aim(tip.map((v, i) => v + o[i] * cos + cross[i] * sin + n[i] * dot * (1 - cos)));
      if (put(...head)[3] < 0.3) return;                         // swinging past the camera

      ctx.globalAlpha = alpha;
      const [gx, gy, gp] = put(head[0] + kind.shade[0], head[1] + kind.shade[1], 0), low = clamp(1 - head[2] / 0.35);
      if (low && alpha > 0.2) {
        const r = 0.085 * gp, g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, `rgba(12,28,8,${0.6 * low})`); g.addColorStop(1, "rgba(12,28,8,0)");
        ctx.save(); ctx.translate(gx, gy); ctx.scale(1, 0.38); ctx.fillStyle = g; ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.restore();
      }

      // Shaft: thin steel tube with a rubber grip, up to where it leaves the frame
      let r = -kind.butt;
      while (put(...shaftAt(r))[3] < 0.3 && r < CLUB) r += 0.05;
      const tube = (from, to, thin, thick, colours, round) => {
        const [x1, y1, p1] = put(...shaftAt(from)), [x2, y2, p2] = put(...shaftAt(to)), len = Math.hypot(x2 - x1, y2 - y1) || 1;
        const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
        if (round) { ctx.fillStyle = colours[0][2]; ctx.beginPath(); ctx.arc(x2, y2, thick * p2, 0, 7); ctx.fill(); }
        for (const [wide, shift, colour] of colours) {
        const q1 = thin * p1, q2 = thick * p2;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(x1 + nx * q1 * (shift + wide), y1 + ny * q1 * (shift + wide)); ctx.lineTo(x2 + nx * q2 * (shift + wide), y2 + ny * q2 * (shift + wide));
        ctx.lineTo(x2 + nx * q2 * (shift - wide), y2 + ny * q2 * (shift - wide)); ctx.lineTo(x1 + nx * q1 * (shift - wide), y1 + ny * q1 * (shift - wide));
        ctx.fill();
        }
      };
      const mouth = 0.27 - kind.butt;
      tube(CLUB, Math.min(r, CLUB), 0.0046, 0.0072, [[1, 0, "#4b5452"], [0.62, 0.12, "#a9b2b0"], [0.22, 0.2, "#f4f7f5"]]);
      if (r < mouth) {
        tube(mouth, r, 0.0098, 0.0142, [[1, 0, "#101312"], [0.66, 0.14, "#262b29"], [0.2, 0.3, "#59625e"]], r === -kind.butt);
        for (let k = 1; k < 9; k++) { const at = mouth - 0.01 - k * 0.025; if (at > r) tube(at, at - 0.004, 0.0098 + 0.0005 * k, 0.0098 + 0.0005 * k, [[0.9, 0, "#070908"]]); }       // grooves
      }
      const clubPic = clubs[kind.pic];
      if (clubPic) {
        const frame = Math.round(Math.min(110, Math.max(-80, shaft)) / 10) + 8, px = clubPic.width / 5;
        const [hx, hy, hp] = put(...head), q = 0.19 * hp;
        ctx.drawImage(clubPic, (frame % 5) * px, Math.floor(frame / 5) * px, px, px, hx - q / 2, hy - q / 2, q, q);
      }
      ctx.globalAlpha = 1;
    }

    // ---- Scroll ----
    function tick(time) {
      const dt = Math.min(time - (last || time - 16), 50), gap = target - now;
      last = time;
      now = Math.abs(gap) > 1.5 || Math.abs(gap) < 0.0008 ? target : now + gap * (1 - Math.exp(-dt / 80));
      const over = now >= LENGTH;
      view.style.visibility = over ? "hidden" : "";
      if (!over) render(now); else { cutaway?.show(null); drawn = ""; cardBox.style.visibility = map.style.visibility = "hidden"; card?.show(null); }
      running = now !== target;
      if (running) requestAnimationFrame(tick);
    }
    function wake() {
      target = Math.min(LENGTH, Math.max(0, (scrollY - course.offsetTop) / unit));
      if (!running && target !== now) { running = true; last = 0; requestAnimationFrame(tick); }
    }
    const refresh = () => { now = -1; drawn = ""; wake(); };

    pause.addEventListener("click", () => { const off = pause.textContent.startsWith("Pause"); pause.textContent = off ? "Run engine" : "Pause engine"; cutaway?.pause(off); });
    halt.addEventListener("click", () => { const off = halt.textContent.startsWith("Pause"); halt.textContent = off ? "Spin weapons" : "Pause weapons"; weapons?.hold(off); });
    // The links go to the top of a section; carry on from there to where its project is in full view
    stages.forEach((a, i) => a.addEventListener("click", () => requestAnimationFrame(() => scrollTo(0, course.offsetTop + STAGES[i] * unit))));
    // Reached by keyboard: go to where the controls are on screen
    panel.addEventListener("focusin", () => { const s = (scrollY - course.offsetTop) / unit; if (s < T.show[1] || s > T.hide[0]) scrollTo(0, course.offsetTop + mix(T.show[1], T.hide[0], 0.4) * unit); });
    cardNote.addEventListener("focusin", () => { const s = (scrollY - course.offsetTop) / unit; if (s < T.unfold[1] || s > T.fade[0]) scrollTo(0, course.offsetTop + mix(T.unfold[1], T.fade[0], 0.3) * unit); });
    addEventListener("scroll", wake, { passive: true });
    new ResizeObserver(() => { layout(); refresh(); }).observe(view);
    tall.addEventListener("change", () => { layout(); refresh(); });
    ballPic.addEventListener("load", refresh);
    layout();
    now = target = Math.min(LENGTH, Math.max(0, (scrollY - course.offsetTop) / unit));
    if (now < LENGTH) render(now);

    // The rest of the pictures load after the first screen is up
    const later = () => {
      course.querySelectorAll("[data-src], [data-srcset]").forEach((el) => {
        if (el.dataset.srcset) el.srcset = el.dataset.srcset;
        if (el.dataset.src) { el.src = el.dataset.src; el.decode?.().then(refresh, () => {}); }
      });
      const arm = document.createElement("script");
      arm.src = "js/weapons.js";
      arm.onload = () => bot.decode().then(() => { weapons = window.createWeapons(arms, bot); layout(); refresh(); }, () => {});
      document.body.append(arm);
      // Unpacked ahead of time, so the first swing doesn't stutter
      const hole = document.createElement("script");
      hole.src = "js/hole.js";
      hole.onload = () => flight.load(window.HOLE).then(refresh);
      document.body.append(hole);
      // The 3D cart and clubhouse. Each is built in its own quiet moment.
      const script = (src) => new Promise((done) => { const el = document.createElement("script"); el.src = src; el.onload = done; document.body.append(el); });
      const quiet = () => new Promise((done) => (window.requestIdleCallback ? requestIdleCallback(done, { timeout: 1500 }) : setTimeout(done, 50)));
      script("js/shapes.js").then(() => Promise.all([script("js/cutaway.js"), script("js/blueprint.js"), script("js/clubhouse.js"), script("js/putter.js"), script("js/green.js"), script("js/scorecard.js")]))
        .then(quiet).then(() => { cutaway = window.createCutaway(machine, flight.ground); refresh(); })
        .then(quiet).then(() => { flight.add(window.createClubhouse); refresh(); })
        .then(quiet).then(() => { flight.addPutt(window.createPutter); green = window.createGreen({ ground: flight.ground, from: PUTT, hole: HOLE }); card = window.createScorecard(cardBox, $(".zoom")); layout(); refresh(); });
      for (const name of ["club", "iron"]) {
        const file = new Image(); file.src = `images/course/${name}.webp`;
        file.decode().then(() => createImageBitmap(file)).then((bitmap) => { clubs[name] = bitmap; refresh(); }, () => {});
      }
      for (let i = 0; i < 2; i++) { const el = sky.cloneNode(); el.style.visibility = "hidden"; sky.after(el); skies.push(el); }
      layout();
    };
    if (document.readyState === "complete") later(); else addEventListener("load", later);
  }
}
