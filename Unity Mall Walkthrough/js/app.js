/* Co-optex Unity Mall — interactive walkthrough engine */
(() => {
  "use strict";

  const { scenes, routes, floors } = window.MALL;
  const $ = (s) => document.querySelector(s);
  const params = new URLSearchParams(location.search);
  const EDIT = params.has("edit");
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COARSE = matchMedia("(pointer: coarse)").matches;

  // 1080p on large screens, 720p on phones/tablets (override with ?q=720 or ?q=1080)
  const quality = params.get("q") ||
    ((!COARSE && Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio || 1, 2) >= 1300) ? "1080" : "720");
  const clipSrc = (name) => `assets/video/${name}-${quality}.mp4`;
  const stillFiles = window.MALL.stillFiles || {};
  const stillSrc = (name) => (stillFiles[name] && stillFiles[name][quality]) ||
    `assets/img/${name}${quality === "1080" ? "" : "-720"}.jpg`;

  const frame = $("#frame"), cam = $("#cam"), clipsBox = $("#clips"), hsBox = $("#hotspots");
  const stills = [$("#stillA"), $("#stillB")];
  let front = 0;                       // index of the visible still layer
  const ui = { brand: $("#brand"), place: $("#place"), back: $("#back"), hint: $("#hint"), floors: $("#floors") };

  let current = null, busy = false, idleTween = null, activeVideo = null;
  const videos = new Map();

  gsap.defaults({ overwrite: "auto" });
  gsap.set(cam, { scale: 1, x: 0, y: 0 });

  /* ---------------------------------------------------------------- media */
  function getVideo(name) {
    if (videos.has(name)) return videos.get(name);
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
    v.disablePictureInPicture = true;
    v.src = clipSrc(name);
    v.dataset.clip = name;
    clipsBox.appendChild(v);
    videos.set(name, v);
    return v;
  }

  const once = (el, ev) => new Promise((r) => el.addEventListener(ev, r, { once: true }));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function prepare(v, t) {
    const job = (async () => {
      if (v.readyState < 1) await once(v, "loadedmetadata");
      if (Math.abs(v.currentTime - t) > 0.02) { const s = once(v, "seeked"); v.currentTime = t; await s; }
      if (v.readyState < 2) await once(v, "loadeddata");
    })();
    await Promise.race([job, wait(10000)]);
  }

  const stillCache = {};
  function loadStill(name) {
    if (!stillCache[name]) {
      const img = new Image();
      img.src = stillSrc(name);
      stillCache[name] = (img.decode ? img.decode() : once(img, "load")).catch(() => {}).then(() => img.src);
    }
    return stillCache[name];
  }

  /* Put a still on the hidden layer (instantly visible below the clips) */
  async function setStill(name, { layer = front, opacity = 1 } = {}) {
    const el = stills[layer];
    const src = await loadStill(name);
    if (el.getAttribute("src") !== src) {
      el.src = src;
      try { await el.decode(); } catch (e) {}
    }
    gsap.set(el, { opacity, scale: 1 });
    return el;
  }

  function preloadAround(sceneId) {
    Object.entries(routes).forEach(([key, r]) => {
      if (!key.startsWith(sceneId + ">") || !r.clip) return;
      const v = getVideo(r.clip);
      if (v.readyState >= 1 && r.start) { if (Math.abs(v.currentTime - r.start) > 0.02) v.currentTime = r.start; }
      else if (r.start) v.addEventListener("loadedmetadata", () => { v.currentTime = r.start; }, { once: true });
      loadStill(scenes[r.to].still);
    });
  }

  /* ---------------------------------------------------------------- hotspots */
  const CHEVRON = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function renderHotspots(sceneId) {
    hsBox.innerHTML = "";
    scenes[sceneId].hotspots.forEach((h) => {
      const b = document.createElement("button");
      b.type = "button";
      const side = h.side || (h.behind ? "above" : h.x > 66 ? "left" : "right");
      b.className = "hs " + side + (h.behind ? " behind" : "");
      b.style.left = h.x + "%"; b.style.top = h.y + "%";
      b.dataset.id = h.id;
      b.setAttribute("aria-label", h.label);
      b.innerHTML = `<span class="pulse"></span><span class="ring"></span><span class="dot"></span>${h.behind ? CHEVRON : ""}<span class="label">${h.label}</span>`;
      b.addEventListener("click", (e) => {
        if (EDIT) return;                 // in the editor, double-click navigates
        go(h.route, b);
      });
      if (EDIT) makeDraggable(b, h, sceneId);
      hsBox.appendChild(b);
    });
    fitHotspots();
    const els = hsBox.querySelectorAll(".hs");
    if (!els.length) return;
    gsap.fromTo(els, { opacity: 0, scale: 0.6 },
      { opacity: 1, scale: 1, duration: 0.9, ease: "back.out(1.6)", stagger: 0.12, delay: 0.15,
        onComplete: () => els.forEach((e) => e.classList.add("on")) });
    els.forEach((e) => e.classList.add("on"));
  }

  /* The film covers the screen, so on very wide or tall screens part of the frame
     is off-screen. A ring whose spot falls outside the visible area is nudged
     just inside the edge, so it is always reachable. */
  function fitHotspots() {
    const fr = frame.getBoundingClientRect();
    const narrow = innerWidth <= 900 || innerHeight <= 500;
    hsBox.querySelectorAll(".hs").forEach((el) => {
      const r = el.offsetWidth / 2 || 20;
      const k = MOTION ? BASE : 1;          // the motion layer's resting scale
      const sx = fr.left + fr.width / 2 + (parseFloat(el.style.left) / 100 - 0.5) * fr.width * k;
      const sy = fr.top + fr.height / 2 + (parseFloat(el.style.top) / 100 - 0.5) * fr.height * k;
      const labelRoom = el.classList.contains("above") ? 44 : 0;
      const minX = 18 + r, maxX = innerWidth - 18 - r;
      const minY = 18 + r + labelRoom + (narrow ? 0 : 0);
      const maxY = innerHeight - (narrow ? 82 : 100) - r;      // keep clear of the floor selector
      const dx = Math.min(Math.max(sx, minX), maxX) - sx;
      const dy = Math.min(Math.max(sy, minY), maxY) - sy;
      el.style.translate = (dx || dy) ? `${dx}px ${dy}px` : "";
    });
  }
  addEventListener("resize", () => { fitHotspots(); placeGlow(false); });

  function hideHotspots() {
    const els = hsBox.querySelectorAll(".hs");
    if (!els.length) return;
    els.forEach((e) => e.classList.remove("on"));
    return gsap.to(els, { opacity: 0, scale: 0.85, duration: 0.35, ease: "power2.in" });
  }

  /* ---------------------------------------------------------------- interface */
  function setPlace(sceneId) {
    $("#placeTitle").textContent = scenes[sceneId].title;
    $("#placeLoc").textContent = scenes[sceneId].location;
  }

  function showPlace(sceneId, delay = 0) {
    setPlace(sceneId);
    const s = scenes[sceneId];
    const tl = gsap.timeline({ delay });
    tl.set(ui.place, { opacity: 1 })
      .fromTo(".place-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "power3.out" }, 0)
      .fromTo(".place-loc", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" }, 0.1)
      .fromTo(".place-title", { opacity: 0, y: 18, filter: "blur(6px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1.1, ease: "power3.out" }, 0.2);
    if (s.back) {
      const lbl = s.backLabel || "Back to Atrium";
      ui.back.querySelector("span").textContent = lbl;
      ui.back.setAttribute("aria-label", lbl);
      ui.back.classList.add("show");
      tl.fromTo(ui.back, { opacity: 0, x: 12 }, { opacity: 1, x: 0, duration: 0.8, ease: "power3.out" }, 0.35);
    }
    return tl;
  }

  function showChrome(sceneId) {
    gsap.to(ui.brand, { opacity: 1, duration: 1 });
    const hint = sceneId === "aerial" || sceneId === "atrium";
    $("#hint").textContent = sceneId === "aerial" ? "Select Enter Mall to begin" : "Select a golden ring to explore";
    ui.hint.classList.toggle("show", hint);
    gsap.to(ui.hint, { opacity: hint ? 1 : 0, duration: 1, delay: hint ? 1.2 : 0 });
  }

  function hideUI() {
    ui.back.classList.remove("show"); ui.hint.classList.remove("show"); ui.floors.classList.remove("show");
    hideToast();
    return gsap.to([ui.place, ui.back, ui.hint, ui.brand, ui.floors], { opacity: 0, duration: 0.45, ease: "power2.in" });
  }

  /* ---------------------------------------------------------------- floor selector */
  const floorBtns = [...ui.floors.querySelectorAll(".floor")];
  const glow = ui.floors.querySelector(".floors-glow");
  let activeFloor = null;

  function placeGlow(animate) {
    const btn = floorBtns.find((b) => b.dataset.floor === activeFloor);
    if (!btn) return;
    const vars = { left: btn.offsetLeft, width: btn.offsetWidth };
    animate ? gsap.to(glow, { ...vars, duration: 0.5, ease: "power3.inOut" }) : gsap.set(glow, vars);
  }
  function setActiveFloor(id, animate) {
    activeFloor = id;
    floorBtns.forEach((b) => {
      const on = b.dataset.floor === id;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    placeGlow(animate);
  }
  function showFloors(sceneId) {
    const f = scenes[sceneId].floor;
    if (!f) { ui.floors.classList.remove("show"); gsap.to(ui.floors, { opacity: 0, duration: 0.4 }); return; }
    const firstTime = activeFloor === null;
    setActiveFloor(f, false);
    ui.floors.classList.add("show");
    gsap.fromTo(ui.floors, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, delay: firstTime ? 0.6 : 0.35, ease: "power3.out",
      onStart: () => placeGlow(false) });
  }

  let toastTimer = null;
  function showToast() {
    clearTimeout(toastTimer);
    gsap.killTweensOf("#toast");
    gsap.set("#toast", { visibility: "visible" });
    gsap.fromTo("#toast", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" });
    toastTimer = setTimeout(hideToast, 2600);
  }
  function hideToast() {
    clearTimeout(toastTimer);
    gsap.to("#toast", { opacity: 0, y: 6, duration: 0.4, ease: "power2.in", onComplete: () => gsap.set("#toast", { visibility: "hidden" }) });
  }

  async function selectFloor(id) {
    if (busy || !current) return;
    const f = floors.find((x) => x.id === id);
    if (!f) return;
    if (f.soon) {
      const btn = floorBtns.find((b) => b.dataset.floor === id);
      gsap.fromTo(btn, { x: 0 }, { keyframes: { x: [0, -4, 4, -3, 3, 0] }, duration: 0.45, ease: "none" });
      showToast();
      return;
    }
    const here = scenes[current].floor;
    if (here === id) {
      // already on this floor: return to the floor's main view if exploring elsewhere on it
      if (current !== f.scene && scenes[current].back) go(scenes[current].back);
      return;
    }
    await switchFloor(f.scene, floors.findIndex((x) => x.id === id) > floors.findIndex((x) => x.id === here) ? 1 : -1, id);
  }
  floorBtns.forEach((b) => b.addEventListener("click", () => selectFloor(b.dataset.floor)));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeGlow(false));

  /* Floor change: highlight → hide controls → vertical cinematic dissolve → new floor */
  async function switchFloor(destScene, dir, floorId) {
    busy = true;
    setActiveFloor(floorId, true);                 // 1. highlight the chosen floor
    loadStill(scenes[destScene].still);
    await wait(REDUCED ? 0 : 420);
    stopIdle();
    hideUI();
    hideHotspots();

    const out = stills[front];
    const inIdx = 1 - front;
    const incoming = await setStill(scenes[destScene].still, { layer: inIdx, opacity: 0 });
    stills[inIdx].parentNode.insertBefore(stills[inIdx], stills[front].nextSibling);
    // going up: the view sinks away and the new floor descends into place (and the reverse going down)
    gsap.set(incoming, { yPercent: -7 * dir, scale: 1.08, transformOrigin: "50% 50%" });
    const tl = gsap.timeline();
    tl.to(cam, { scale: 1, x: 0, y: 0, duration: 1.6, ease: "power2.inOut" }, 0)
      .to(out, { yPercent: 7 * dir, scale: 1.04, duration: 1.7, ease: "power2.inOut" }, 0)
      .to(out, { filter: "blur(4px)", duration: 1.2, ease: "power1.in" }, 0.2)
      .to(incoming, { opacity: 1, duration: 1.2, ease: "sine.inOut" }, 0.3)
      .to(incoming, { yPercent: 0, scale: 1, duration: 1.9, ease: "power3.out" }, 0.3);
    if (REDUCED) tl.timeScale(4);
    await tl;
    gsap.set(out, { opacity: 0, yPercent: 0, scale: 1, filter: "none" });
    front = inIdx;
    arrive(destScene);
  }

  /* ---------------------------------------------------------------- camera */
  function idle(sceneId) {
    stopIdle();
    if (REDUCED || EDIT) return;
    // very slow cinematic push-in on every still view
    gsap.to(cam, { scale: 1, x: 0, y: 0, duration: 1.2, ease: "power2.out" });
    idleTween = gsap.to(cam, { scale: 1.035, duration: 18, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.2 });
  }
  function stopIdle() {
    if (idleTween) idleTween.kill();
    idleTween = null;
  }

  /* ---------------------------------------------------------------- ambient motion
     One shared layer (#drift) wraps the images, the videos and the gold rings,
     so everything moves together and the rings stay locked to their shops.
     - mouse: slight parallax + a whisper of depth tilt, eased back on leave
     - wheel: gentle zoom + vertical drift + slight sideways drift by direction,
              settles back smoothly; the wheel is never blocked (passive)
     - touch: drag gently shifts the view, released smoothly
     All distances are tiny and stay inside a 2% safety margin, so no edge
     of the picture is ever revealed.                                       */
  const drift = $("#drift");
  const MOTION = !REDUCED && !EDIT;
  const BASE = 1.04;                        // margin for the movement below
  const m = { mx: 0, my: 0, rx: 0, ry: 0, sx: 0, sy: 0, sz: 0 };
  const LIM = { mouse: 0.008, tilt: 0.35, scrollX: 0.004, scrollY: 0.006, zoomIn: 0.022, zoomOut: 0.008 };

  function applyDrift() {
    const w = frame.offsetWidth, h = frame.offsetHeight;
    gsap.set(drift, {
      x: (m.mx + m.sx) * w, y: (m.my + m.sy) * h,
      scale: BASE + m.sz, rotationY: m.ry, rotationX: m.rx, force3D: true
    });
  }
  const moveTo = (vars, duration, ease) =>
    gsap.to(m, { ...vars, duration, ease, overwrite: "auto", onUpdate: applyDrift });

  if (MOTION) {
    applyDrift();
    // mouse parallax
    let pointerInside = false;
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      pointerInside = true;
      const nx = e.clientX / innerWidth * 2 - 1, ny = e.clientY / innerHeight * 2 - 1;
      moveTo({ mx: -nx * LIM.mouse, my: -ny * LIM.mouse, ry: nx * LIM.tilt, rx: -ny * LIM.tilt * 0.7 }, 1.6, "power3.out");
    }, { passive: true });
    const recenter = () => { if (!pointerInside) return; pointerInside = false;
      moveTo({ mx: 0, my: 0, rx: 0, ry: 0 }, 2.2, "sine.inOut"); };
    document.documentElement.addEventListener("mouseleave", recenter);
    addEventListener("blur", recenter);

    // wheel: gentle zoom + drift, then a smooth settle
    let acc = 0, settleTimer = null;
    addEventListener("wheel", (e) => {
      const d = (e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY);
      const side = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? Math.sign(e.deltaX) : Math.sign(d);
      acc = Math.max(-1, Math.min(1, acc + d / 900));
      moveTo({
        sz: acc > 0 ? acc * LIM.zoomIn : acc * LIM.zoomOut,
        sy: -acc * LIM.scrollY,
        sx: -side * Math.min(1, Math.abs(acc) * 1.5) * LIM.scrollX
      }, 1.2, "power2.out");
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        acc = 0;
        moveTo({ sz: 0, sy: 0, sx: 0 }, 2.6, "sine.inOut");
      }, 260);
    }, { passive: true });

    // touch: a gentle drag-follow, released smoothly
    let t0 = null;
    addEventListener("touchstart", (e) => { const t = e.touches[0]; t0 = { x: t.clientX, y: t.clientY }; }, { passive: true });
    addEventListener("touchmove", (e) => {
      if (!t0) return;
      const t = e.touches[0];
      const nx = Math.max(-1, Math.min(1, (t.clientX - t0.x) / (innerWidth * 0.5)));
      const ny = Math.max(-1, Math.min(1, (t.clientY - t0.y) / (innerHeight * 0.5)));
      moveTo({ mx: nx * LIM.mouse * 0.8, my: ny * LIM.mouse * 0.8 }, 1.0, "power3.out");
    }, { passive: true });
    addEventListener("touchend", () => { t0 = null; moveTo({ mx: 0, my: 0 }, 1.8, "sine.inOut"); }, { passive: true });
    addEventListener("resize", applyDrift);
  }

  /* Lean the camera toward a point on the frame (keeps that point fixed while zooming) */
  function lean(el, amount, duration) {
    const r = frame.getBoundingClientRect();
    let fx = 0.5, fy = 0.5;
    if (el) { fx = parseFloat(el.style.left) / 100; fy = parseFloat(el.style.top) / 100; }
    const x = (0.5 - fx) * r.width * (amount - 1);
    const y = (0.5 - fy) * r.height * (amount - 1);
    return gsap.to(cam, { scale: amount, x, y, duration: REDUCED ? 0.01 : duration, ease: "power2.inOut" });
  }

  /* ---------------------------------------------------------------- navigation */
  async function go(routeKey, hotspotEl) {
    if (busy || !routes[routeKey]) return;
    busy = true;
    const route = routes[routeKey];
    const dest = route.to;
    if (hotspotEl) hotspotEl.classList.add("active");
    if (routeKey === "aerial>atrium") requestImmersive();

    stopIdle();
    hideUI();
    hideHotspots();
    loadStill(scenes[dest].still);

    try {
      if (route.type === "zoomout") await zoomOut(route);
      else await playClip(route, hotspotEl);
    } catch (err) {
      console.warn("Transition fallback:", err);
      await setStill(scenes[dest].still);
      clipsBox.querySelectorAll("video").forEach((v) => { v.pause(); gsap.set(v, { opacity: 0 }); });
    }
    arrive(dest);
  }

  async function playClip(route, hotspotEl) {
    const v = getVideo(route.clip);
    const start = route.start || 0;
    const ready = prepare(v, start);
    const dissolve = route.type === "dissolve";

    // 1. cinematic lean toward the selected place
    await Promise.all([lean(hotspotEl, dissolve ? 1.09 : 1.045, dissolve ? 0.9 : 0.7), ready]);

    // 2. dissolve into the footage and let the camera settle back
    clipsBox.appendChild(v);                       // newest clip on top
    v.playbackRate = route.rate || 1;
    activeVideo = v;
    const playing = v.play().catch(() => {});
    gsap.fromTo(v, { opacity: 0 }, { opacity: 1, duration: REDUCED ? 0.3 : dissolve ? 1.2 : 0.6, ease: "sine.inOut" });
    gsap.to(cam, { scale: 1, x: 0, y: 0, duration: REDUCED ? 0.3 : dissolve ? 1.6 : 1.4, ease: "power2.out" });
    await playing;

    // 3. destination name appears when the shopfront is reached
    if (route.labelAt != null) {
      const onTime = () => {
        if (v.currentTime >= route.labelAt) { v.removeEventListener("timeupdate", onTime); showPlace(route.to); }
      };
      v.addEventListener("timeupdate", onTime);
    }

    // 4. wait for the end of the footage
    await new Promise((resolve) => {
      const check = () => {
        if (v.ended || v.error || v.currentTime >= v.duration - 0.04) {
          clearInterval(poll); v.removeEventListener("timeupdate", check); v.removeEventListener("ended", check); resolve();
        }
      };
      const poll = setInterval(check, 250);
      v.addEventListener("timeupdate", check);
      v.addEventListener("ended", check);
    });

    // 5. hand over to the matching still frame (identical image → invisible swap)
    stills.forEach((s, i) => { if (i !== front) gsap.set(s, { opacity: 0 }); });
    const still = await setStill(scenes[route.to].still, { layer: front, opacity: 1 });
    const fade = route.endDissolve || 0.6;
    if (fade > 1 && !REDUCED) gsap.fromTo(still, { scale: 1.06 }, { scale: 1, duration: fade + 0.8, ease: "power2.out" });
    await gsap.to(v, { opacity: 0, duration: REDUCED ? 0.3 : fade, ease: "sine.inOut" });
    v.pause();
    activeVideo = null;
  }

  async function zoomOut(route) {
    const out = stills[front];
    const inIdx = 1 - front;
    const incoming = await setStill(scenes[route.to].still, { layer: inIdx, opacity: 0 });
    stills[inIdx].parentNode.insertBefore(stills[inIdx], stills[front].nextSibling); // incoming above outgoing
    gsap.set(incoming, { scale: 1.16, transformOrigin: "50% 50%" });
    const tl = gsap.timeline();
    tl.to(cam, { scale: 1, x: 0, y: 0, duration: 1.8, ease: "power2.inOut" }, 0)
      .to(out, { scale: 0.94, duration: 1.8, ease: "power2.inOut" }, 0)
      .to(incoming, { opacity: 1, duration: 1.3, ease: "sine.inOut" }, 0.25)
      .to(incoming, { scale: 1, duration: 1.9, ease: "power3.out" }, 0.25);
    if (REDUCED) tl.timeScale(4);
    await tl;
    gsap.set(out, { opacity: 0, scale: 1 });
    front = inIdx;
  }

  function arrive(sceneId) {
    current = sceneId;
    document.body.dataset.scene = sceneId;
    const s = scenes[sceneId];
    renderHotspots(sceneId);
    showChrome(sceneId);
    showFloors(sceneId);
    if (!(ui.place.style.opacity === "1" && $("#placeTitle").textContent === s.title)) showPlace(sceneId, 0.1);
    else if (s.back && !ui.back.classList.contains("show")) {
      ui.back.querySelector("span").textContent = s.backLabel || "Back to Atrium";
      ui.back.classList.add("show"); gsap.to(ui.back, { opacity: 1, duration: 0.6 });
    }
    idle(sceneId);
    preloadAround(sceneId);
    busy = false;
    if (EDIT) updateEditor();
  }

  ui.back.addEventListener("click", () => { const s = scenes[current]; if (s && s.back) go(s.back); });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" || e.key === "Backspace") { const s = scenes[current]; if (s && s.back) { e.preventDefault(); go(s.back); } }
  });

  /* Android: go full-screen and hold landscape when entering (ignored where unsupported) */
  function requestImmersive() {
    if (!COARSE || EDIT) return;
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen({ navigationUI: "hide" })
        .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape"))
        .catch(() => {});
    }
  }

  /* ---------------------------------------------------------------- portrait prompt */
  const portraitMQ = matchMedia("(orientation: portrait) and (pointer: coarse) and (max-width: 700px)");
  function onOrientation() {
    const blocked = portraitMQ.matches;
    if (activeVideo) blocked ? activeVideo.pause() : activeVideo.play().catch(() => {});
  }
  portraitMQ.addEventListener ? portraitMQ.addEventListener("change", onOrientation) : portraitMQ.addListener(onOrientation);

  /* ---------------------------------------------------------------- editor (?edit) */
  function makeDraggable(b, h, sceneId) {
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault(); b.setPointerCapture(e.pointerId);
      const r = frame.getBoundingClientRect();
      const move = (ev) => {
        h.x = Math.round(((ev.clientX - r.left) / r.width) * 1000) / 10;
        h.y = Math.round(((ev.clientY - r.top) / r.height) * 1000) / 10;
        b.style.left = h.x + "%"; b.style.top = h.y + "%";
        b.dataset.dragged = "1"; updateEditor();
      };
      const up = () => { b.removeEventListener("pointermove", move); b.removeEventListener("pointerup", up); };
      b.addEventListener("pointermove", move); b.addEventListener("pointerup", up);
    });
    b.addEventListener("dblclick", () => go(h.route, b));
  }
  function updateEditor() {
    $("#editorOut").textContent = `// scene: ${current}\nhotspots: ` + JSON.stringify(scenes[current].hotspots.map(
      ({ id, x, y, label, route, behind, side }) => ({ id, x, y, label, route, ...(behind ? { behind } : {}), ...(side ? { side } : {}) })), null, 2);
  }
  if (EDIT) {
    gsap.set(drift, { scale: 1 });        // exact positions while editing
    document.body.classList.add("editing");
    $("#editor").hidden = false;
    $("#editorCopy").addEventListener("click", () => navigator.clipboard && navigator.clipboard.writeText($("#editorOut").textContent));
  }

  /* ---------------------------------------------------------------- start */
  async function start() {
    const bar = $("#loadbar");
    const names = ["aerial", "atrium"];
    let done = 0;
    await Promise.all(names.map((n) => loadStill(n).then(() => { bar.style.width = (++done / names.length) * 100 + "%"; })));
    await setStill("aerial", { layer: front, opacity: 1 });
    getVideo("enter");                                   // start buffering the entry flight
    Object.values(scenes).forEach((s) => loadStill(s.still));
    const startScene = EDIT && scenes[params.get("scene")] ? params.get("scene") : "aerial";
    if (startScene !== "aerial") await setStill(scenes[startScene].still);
    gsap.set(cam, { scale: 1, x: 0, y: 0 });
    await gsap.to("#curtain", { opacity: 0, duration: 1.2, delay: 0.3, ease: "power2.inOut" });
    $("#curtain").remove();
    arrive(startScene);
  }

  // Test & automation hooks
  window.MallApp = { motion: m, go, floor: selectFloor, get scene() { return current; }, get busy() { return busy; }, get activeFloor() { return activeFloor; }, quality };

  start();
})();
