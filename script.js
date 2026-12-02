document.addEventListener("DOMContentLoaded", () => {
  const menu = document.querySelector(".menu"),
    nav = document.querySelector(".nav");
  if (menu && nav) {
    menu.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menu.setAttribute("aria-expanded", String(open));
      menu.textContent = open ? "×" : "☰";
    });
    nav.querySelectorAll("a[href]").forEach((a) =>
      a.addEventListener("click", () => {
        if (innerWidth <= 680) {
          nav.classList.remove("open");
          menu.setAttribute("aria-expanded", "false");
          menu.textContent = "☰";
        }
      }),
    );
  }
  document
    .querySelectorAll("[data-year]")
    .forEach((e) => (e.textContent = new Date().getFullYear()));
  const items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("show");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.08 },
    );
    items.forEach((e) => io.observe(e));
  } else items.forEach((e) => e.classList.add("show"));
});
document.addEventListener("DOMContentLoaded", () => {
  const section = document.querySelector(".build-story");
  if (!section) return;

  const STEPS = 7; // 6 components + finished house
  const header = document.querySelector(".header");
  const cam = section.querySelector("#bsCam");
  const ghost = section.querySelector(".bs-ghost");
  const lineFill = section.querySelector(".bs-line-fill");
  const panels = [...section.querySelectorAll(".bs-panel")];
  const dots = [...section.querySelectorAll(".bs-dot")];
  const badges = [...section.querySelectorAll(".bs-badge")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const parts = [...section.querySelectorAll(".bs-part")].map((el) => ({
    el,
    idx: +el.dataset.idx,
    from: (el.dataset.from || "0,0").split(",").map(Number),
    steel: el.querySelector(".steel-frame"),
  }));

  // camera focus per step: [x, y, zoom] in SVG coordinates
  const focus = [
    [350, 380, 1.12], [350, 490, 1.3], [350, 390, 1.25],
    [450, 390, 1.3], [350, 315, 1.4], [350, 200, 1.3], [350, 320, 1],
  ];

  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  let target = 0, current = 0, lastIdx = -1, raf = null;

  function readProgress() {
    const headerH = header ? header.offsetHeight : 82;
    const rect = section.getBoundingClientRect();
    const total = section.offsetHeight - (innerHeight - headerH);
    target = clamp((headerH - rect.top) / total);
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function tick() {
    current += (target - current) * (reduce ? 1 : 0.12);
    if (Math.abs(target - current) < 0.0004) current = target;
    render(current);
    raf = current === target ? null : requestAnimationFrame(tick);
  }

  function render(p) {
    const v = clamp(p * STEPS, 0, STEPS - 0.0001);
    const idx = Math.floor(v);
    const frac = v - idx;

    parts.forEach((part) => {
      let t = idx > part.idx ? 1 : idx === part.idx ? ease(clamp(frac / 0.7)) : 0;

      let dim = 0; // earlier parts fade back so the current one stands out
      if (idx > part.idx) {
        if (idx < 6) dim = idx === part.idx + 1 ? clamp(frac * 2) : 1;
        else dim = part.idx === 5 ? 0 : 1 - clamp(frac * 3);
      }

      const x = part.from[0] * (1 - t), y = part.from[1] * (1 - t);
      part.el.style.opacity = part.steel ? (t > 0 ? 1 - dim * 0.55 : 0) : t * (1 - dim * 0.55);
      part.el.style.transform = `translate(${x}px, ${y}px)`;
      if (part.steel) part.steel.style.strokeDashoffset = 1 - t;
      part.el.classList.toggle("is-current", idx === part.idx && t > 0.05);
    });

    lineFill.style.width = (clamp(p) * 100) + "%";

    if (idx !== lastIdx) {
      lastIdx = idx;
      panels.forEach((el, i) => el.classList.toggle("is-active", i === idx));
      badges.forEach((el) => el.classList.toggle("is-active", +el.dataset.idx === idx));
      dots.forEach((el, i) => {
        el.classList.toggle("active", i === idx);
        el.classList.toggle("done", i < idx);
      });
      if (ghost) ghost.textContent = idx < 6 ? String(idx + 1).padStart(2, "0") : "✓";
      const [fx, fy, s] = focus[idx];
      cam.style.transform = `translate(${350 - fx * s}px, ${300 - fy * s}px) scale(${s})`;
    }
  }

  // click a dot -> scroll to that stage
  dots.forEach((dot) =>
    dot.addEventListener("click", () => {
      const headerH = header ? header.offsetHeight : 82;
      const total = section.offsetHeight - (innerHeight - headerH);
      const top = section.getBoundingClientRect().top + scrollY;
      const i = +dot.dataset.idx;
      scrollTo({ top: top - headerH + total * ((i + 0.8) / STEPS), behavior: reduce ? "auto" : "smooth" });
    })
  );

  addEventListener("scroll", readProgress, { passive: true });
  addEventListener("resize", readProgress);
  readProgress();
  render(current);
});

/* =========================================================
   MATERIAL JOURNEY — STABLE SCROLL ANIMATION
   Replaces the previous brand-story animation block.
========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  const story = document.querySelector(".brand-story");
  if (!story) return;

  const svg = story.querySelector(".bh-svg");
  const cam = story.querySelector("#bhCam");
  const ghost = story.querySelector(".bh-ghost");
  const panels = [...story.querySelectorAll(".bh-panel")];
  const dots = [...story.querySelectorAll(".bh-dot")];
  const fragments = [...story.querySelectorAll(".bh-frag")];
  const switchToggles = [...story.querySelectorAll(".bh-tog")];

  if (!svg || !cam || panels.length !== 5) return;

  const STAGES = 5;
  const stageNames = [
    "RAW MATTER",
    "EVEREST",
    "MAGICRETE",
    "NORISYS",
    "ONE BUILDING"
  ];
  const brandStage = {
    everest: 1,
    magicrete: 2,
    norisys: 3
  };

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const clamp = (value, min = 0, max = 1) =>
    Math.min(max, Math.max(min, value));

  const smooth = (value) => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };

  const lerp = (start, end, amount) =>
    start + (end - start) * amount;

  let targetProgress = 0;
  let currentProgress = 0;
  let activeStage = -1;
  let frame = null;

  // Parse fragment coordinates once. No random values or per-frame jitter.
  fragments.forEach((element) => {
    const from = (element.dataset.from || "0,0,0,1")
      .split(",")
      .map(Number);
    const to = (element.dataset.to || "0,0,0,1")
      .split(",")
      .map(Number);

    element._journey = {
      from: { x: from[0], y: from[1], rotation: from[2], scale: from[3] },
      to: { x: to[0], y: to[1], rotation: to[2], scale: to[3] },
      brand: element.dataset.brand
    };
  });

  function setStage(stage) {
    const nextStage = clamp(stage, 0, STAGES - 1);

    if (nextStage === activeStage) return;
    activeStage = nextStage;

    svg.dataset.stage = String(nextStage);

    panels.forEach((panel, index) => {
      const active = index === nextStage;
      panel.classList.toggle("is-active", active);
      panel.setAttribute("aria-hidden", String(!active));
    });

    dots.forEach((dot, index) => {
      const active = index === nextStage;
      dot.classList.toggle("active", active);
      dot.classList.toggle("done", index < nextStage);
      dot.setAttribute("aria-selected", String(active));
    });

    if (ghost) {
      ghost.textContent = stageNames[nextStage];
      ghost.classList.remove("swap");
      void ghost.offsetWidth;
      ghost.classList.add("swap");
    }
  }

  function renderFragments(progress) {
    const stagePosition = progress * STAGES;

    fragments.forEach((element) => {
      const item = element._journey;
      const start = brandStage[item.brand];

      // Each brand assembles during its own stage, then stays in place.
      const amount = smooth(
        clamp(stagePosition - (start - 1))
      );

      const x = lerp(item.from.x, item.to.x, amount);
      const y = lerp(item.from.y, item.to.y, amount);
      const rotation = lerp(item.from.rotation, item.to.rotation, amount);
      const scale = lerp(item.from.scale, item.to.scale, amount);

      element.setAttribute(
        "transform",
        `translate(${x} ${y}) rotate(${rotation}) scale(${scale})`
      );

      const visible = stagePosition >= start - 1;
      element.style.opacity = visible
        ? String(0.85 + amount * 0.15)
        : "0";

      element.classList.toggle(
        "moving",
        amount > 0.02 && amount < 0.98
      );
      element.classList.toggle("settled", amount >= 0.98);
    });
  }

  function render(progress) {
    const bounded = clamp(progress);
    const stagePosition = Math.min(
      STAGES - 0.000001,
      bounded * STAGES
    );
    const stage = Math.floor(stagePosition);

    setStage(stage);
    renderFragments(bounded);

    // Keep the camera fixed. A stable frame prevents visual jumping.
    cam.style.transform = "none";

    switchToggles.forEach((toggle) => {
      toggle.style.transform = stage >= 3
        ? "scale(1.08, 0.82)"
        : "scale(1)";
    });
  }

  function getScrollProgress() {
    const header = document.querySelector(".header");
    const headerHeight = header ? header.offsetHeight : 82;
    story.style.setProperty("--bh-header-height", `${headerHeight}px`);
    const rect = story.getBoundingClientRect();
    const scrollableDistance =
      story.offsetHeight - (window.innerHeight - headerHeight);

    if (scrollableDistance <= 0) return 0;

    return clamp(
      (headerHeight - rect.top) / scrollableDistance
    );
  }

  function animate() {
    const difference = targetProgress - currentProgress;

    currentProgress = reduceMotion
      ? targetProgress
      : currentProgress + difference * 0.11;

    if (Math.abs(targetProgress - currentProgress) < 0.0005) {
      currentProgress = targetProgress;
    }

    render(currentProgress);

    if (currentProgress !== targetProgress) {
      frame = requestAnimationFrame(animate);
    } else {
      frame = null;
    }
  }

  function requestRender() {
    targetProgress = getScrollProgress();

    if (!frame) {
      frame = requestAnimationFrame(animate);
    }
  }

  function goToStage(index) {
    const header = document.querySelector(".header");
    const headerHeight = header ? header.offsetHeight : 82;
    const scrollableDistance =
      story.offsetHeight - (window.innerHeight - headerHeight);
    const storyTop = story.getBoundingClientRect().top + window.scrollY;

    const stageProgress = (index + 0.5) / STAGES;
    const destination =
      storyTop - headerHeight + scrollableDistance * stageProgress;

    window.scrollTo({
      top: destination,
      behavior: reduceMotion ? "auto" : "smooth"
    });
  }

  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      goToStage(Number(dot.dataset.idx));
    });
  });

  // Keep the same scroll-driven timeline on mobile and desktop.
  // The sticky viewport is sized from the real header height so the
  // animation remains pinned until all five stages have completed.
  function syncHeaderOffset() {
    const header = document.querySelector(".header");
    const height = header ? header.offsetHeight : 82;
    story.style.setProperty("--bh-header-height", `${height}px`);
  }

  syncHeaderOffset();

  window.addEventListener("scroll", requestRender, { passive: true });
  window.addEventListener("resize", () => {
    syncHeaderOffset();
    requestRender();
  });

  currentProgress = getScrollProgress();
  targetProgress = currentProgress;
  render(currentProgress);
});
