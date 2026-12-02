/* =========================================================================
   building.js  –  Piece-by-piece 3D construction sequence (Three.js)
   Loaded ONLY on solutions.html as:  <script type="module" src="building.js">
   ========================================================================= */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/* Where the GLB can live. The first one that loads wins. */
const MODEL_URLS = [
  "assets/models/office-cutaway.glb",
  "assets/office-cutaway.glb",
  "office-cutaway.glb",
];

/* -------------------------------------------------------------------------
   1. WHICH PIECE BELONGS TO WHICH STAGE, AND IN WHAT ORDER IT ARRIVES
   Each stage is a list of regex groups. A mesh belongs to the first stage that
   matches its name; the position of the group inside the list is its build
   order (earlier group = arrives earlier). Edit freely – this is the only
   place you need to touch to move parts between stages.
   ------------------------------------------------------------------------- */
// <RULES>
const STAGES = [
  { // 0 – STEEL: site, foundations, then the whole steel skeleton
    sort: "z",
    groups: [
      /^site plinth/i, /^gravel bed/i, /^exposed earth/i, /^site gravel/i,
      /^concrete footing/i, /^base plate/i, /^anchor bolt/i,
      /^h column/i, /^column connection plate/i,
      /^(primary|perimeter) beam 3\.?25/i, /^floor joist 3\.?25/i,
      /^(primary|perimeter) beam 6\.?25/i, /^floor joist 6\.?25/i,
      /^x brace/i,
      /^roof truss (bottom|top)/i, /^roof truss web/i, /^roof purlin/i,
    ],
  },
  { // 1 – FLOOR: ground slab + deck + finish, first floor, then stairs
    sort: "z",
    groups: [
      /^ground floor slab/i, /^metal deck rib 0\.?78/i, /^ground floor finish/i,
      /^first floor slab/i, /^metal deck rib 3\.?25/i, /^first floor finish/i,
      /^stair stringer/i, /^stair (tread|riser)/i, /^stair (handrail|baluster)/i,
    ],
  },
  { // 2 – WALLS: partitions, glass, doors
    sort: "z",
    groups: [
      /^interior partition/i, /^partition glass/i, /^timber slat/i,
      /^(front interior glass|meeting room)/i,
      /^interior timber door/i, /^door handle/i, /^storage cabinet/i,
    ],
  },
  { // 3 – CLADDING: facades, stone, curtain wall, glazing
    sort: "z",
    groups: [
      /^left facade edge frame/i, /^left stone facade/i, /^left vertical window/i,
      /^rear cladding panel/i,
      /^rear curtain mullion/i, /^rear curtain transom/i, /^rear glazing/i,
    ],
  },
  { // 4 – CEILING: services above the ceiling, then grid, tiles, lights
    sort: "z",
    groups: [
      /^main hvac duct/i, /^hvac branch/i, /^hvac diffuser/i,
      /^water supply/i, /^fire line/i,
      /^cable tray(?! support)/i, /^cable tray support/i,
      /^ceiling grid/i, /^suspended ceiling panel/i, /^recessed led/i,
    ],
  },
  { // 5 – ROOFING: roof sheets, seams, skylight, drainage
    sort: "z",
    groups: [
      /^standing seam roof panel/i, /^roof standing seam/i,
      /^skylight (frame|mullion)/i, /^skylight glazing/i,
      /^roof gutter/i, /^downpipe/i,
    ],
  },
  { // 6 – COMPLETE: furniture, plants and art (also the fallback for anything unmatched)
    sort: "xyz", // builds one desk / one cluster at a time
    groups: [
      /^reception desk/i, /^lounge/i, /^sofa/i, /^workstation/i,
      /^conference/i, /^office plant/i, /^wall artwork/i,
    ],
  },
];

function classify(name) {
  // GLTFLoader sanitises node names (spaces -> "_", "." removed), so normalise first
  const label = String(name || "").replace(/_/g, " ").trim();
  for (let s = 0; s < STAGES.length; s++) {
    const groups = STAGES[s].groups;
    for (let g = 0; g < groups.length; g++) {
      if (groups[g].test(label)) return { stage: s, group: g };
    }
  }
  return { stage: STAGES.length - 1, group: 999 }; // unmatched -> last stage
}
// </RULES>

/* How each stage's pieces fly in. dist is in world units (model is ~9 units wide). */
const ENTRY = [
  { mode: "drop", dist: 5.5 },  // steel drops in from above
  { mode: "drop", dist: 4.5 },  // floors
  { mode: "drop", dist: 4.0 },  // walls
  { mode: "out",  dist: 5.0 },  // cladding slides in from outside
  { mode: "drop", dist: 3.2 },  // ceiling + services
  { mode: "drop", dist: 6.5 },  // roof
  { mode: "drop", dist: 3.0 },  // fit-out
];

/* Camera: azimuth / elevation (degrees) used while each stage is built. */
const CAMERA = [
  { az: 34,  el: 24 }, { az: -26, el: 30 }, { az: 38,  el: 22 },
  { az: -40, el: 18 }, { az: 26,  el: 38 }, { az: -30, el: 36 },
  { az: 36,  el: 25 },
];

const STAGE_COUNT = STAGES.length; // 7
const BUILD_SHARE = 0.8;           // each stage finishes building at 80% of its scroll slot, then holds

document.addEventListener("DOMContentLoaded", () => {
  const section = document.querySelector(".build-story");
  const canvas = document.querySelector("#building-canvas");
  if (!section || !canvas) return;

  const header = document.querySelector(".header");
  const loading = document.querySelector("#building-loading");
  const errorBox = document.querySelector("#building-error");
  const ghost = section.querySelector(".bs-ghost");
  const lineFill = section.querySelector(".bs-line-fill");
  const panels = [...section.querySelectorAll(".bs-panel")];
  const dots = [...section.querySelectorAll(".bs-dot")];
  const badges = [...section.querySelectorAll(".bs-badge")];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.innerWidth < 700;

  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
  const easeOut = (v) => 1 - Math.pow(1 - clamp(v), 3);

  function showError(message) {
    console.error("[building.js]", message);
    if (loading) loading.hidden = true;
    if (errorBox) { errorBox.hidden = false; errorBox.textContent = message; }
  }

  if (location.protocol === "file:") {
    showError("Open the site through a local server (e.g. http://localhost:5500), not by double-clicking the file. Browsers block loading .glb files from file://.");
    return;
  }

  /* ---------------------------- renderer / scene ---------------------------- */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    showError("WebGL could not start in this browser. Enable hardware acceleration or try another browser.");
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.4 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a8f85, 0.9));
  const key = new THREE.DirectionalLight(0xfff4e8, 2.6);
  key.castShadow = !small;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  scene.add(key, key.target);
  const fillLight = new THREE.DirectionalLight(0xdfe8ff, 0.8);
  fillLight.position.set(-8, 6, -6);
  scene.add(fillLight);

  /* modelRoot converts the GLB's Z-up world into Three.js Y-up. All piece offsets
     below are therefore expressed in the GLB's own axes (Z = up). */
  const modelRoot = new THREE.Group();
  modelRoot.rotation.x = -Math.PI / 2;
  scene.add(modelRoot);

  /* ------------------------------- state ----------------------------------- */
  const pieces = [];                                       // every animated piece
  const stagePieces = Array.from({ length: STAGE_COUNT }, () => []);
  const stageLocalCache = new Array(STAGE_COUNT).fill(-1);
  let poses = [];                                          // camera pose per stage
  let modelReady = false;
  let target = 0, current = 0, activeStage = -1;
  let dirty = true, inView = true, raf = 0;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let fullRadius = 8;

  /* ------------------------------ UI helpers -------------------------------- */
  function updatePanel(index) {
    if (index === activeStage) return;
    activeStage = index;
    panels.forEach((panel, i) => {
      panel.classList.toggle("is-active", i === index);
      panel.setAttribute("aria-hidden", String(i !== index));
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle("active", i === index);
      dot.classList.toggle("done", i < index);
      dot.setAttribute("aria-selected", String(i === index));
    });
    badges.forEach((b) => b.classList.toggle("is-active", Number(b.dataset.idx) === index));
    if (ghost) ghost.textContent = index === STAGE_COUNT - 1 ? "✓" : String(index + 1).padStart(2, "0");
  }

  /* --------------------------- build the pieces ----------------------------- */
  function preparePieces(gltfScene) {
    const meshes = [];
    gltfScene.updateMatrixWorld(true);
    gltfScene.traverse((o) => { if (o.isMesh) meshes.push(o); });
    if (!meshes.length) throw new Error("The GLB contains no meshes.");

    const seenGeometry = new Set();
    const tmpBox = new THREE.Box3();
    const tmpCenter = new THREE.Vector3();

    meshes.forEach((mesh) => {
      // bake the mesh's world transform into its geometry (the file's nodes are
      // identity, but this keeps the code correct for any export)
      let geometry = mesh.geometry;
      if (seenGeometry.has(geometry)) geometry = geometry.clone();
      seenGeometry.add(geometry);
      geometry.applyMatrix4(mesh.matrixWorld);

      // re-centre the geometry on its own middle so the piece rotates/scales
      // around ITSELF instead of around the world origin
      geometry.computeBoundingBox();
      geometry.boundingBox.getCenter(tmpCenter);
      geometry.translate(-tmpCenter.x, -tmpCenter.y, -tmpCenter.z);
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();

      // original name from the file lives in userData.name; mesh.name is the sanitised copy
      const { stage, group } = classify(mesh.userData?.name || mesh.name || mesh.parent?.name || "");
      const piece = new THREE.Mesh(geometry, mesh.material);
      piece.name = mesh.userData?.name || mesh.name;
      piece.position.copy(tmpCenter);
      piece.castShadow = !small;
      piece.receiveShadow = !small;
      piece.visible = false;
      modelRoot.add(piece);

      const data = {
        mesh: piece,
        stage,
        group,
        final: tmpCenter.clone(),
        offset: new THREE.Vector3(),
        spin: 0,
        start: 0,
        dur: 0.3,
      };
      pieces.push(data);
      stagePieces[stage].push(data);
      tmpBox.makeEmpty();
    });

    /* ---- order pieces inside each stage, then give each one its time slot ---- */
    stagePieces.forEach((list, stage) => {
      const mode = STAGES[stage].sort;
      list.sort((a, b) => {
        if (a.group !== b.group) return a.group - b.group;
        if (mode === "xyz") {
          const ax = Math.round(a.final.x / 0.8), bx = Math.round(b.final.x / 0.8);
          if (ax !== bx) return ax - bx;
          const ay = Math.round(a.final.y / 0.8), by = Math.round(b.final.y / 0.8);
          if (ay !== by) return ay - by;
          return a.final.z - b.final.z;
        }
        return a.final.z - b.final.z || a.final.x - b.final.x || a.final.y - b.final.y;
      });

      // group the sorted list by build-order group
      const buckets = [];
      list.forEach((p) => {
        const last = buckets[buckets.length - 1];
        if (last && last.group === p.group) last.items.push(p);
        else buckets.push({ group: p.group, items: [p] });
      });

      // each bucket gets a slice of the stage's timeline (bigger buckets get a bit more)
      const weights = buckets.map((b) => 1 + Math.sqrt(b.items.length));
      const total = weights.reduce((a, b) => a + b, 0);
      let cursor = 0, maxEnd = 0;
      buckets.forEach((bucket, bi) => {
        const slice = weights[bi] / total;
        const n = bucket.items.length;
        bucket.items.forEach((p, i) => {
          p.start = cursor + (n > 1 ? (i / n) * slice * 0.62 : 0);
          p.dur = Math.max(0.07, slice * 0.38);
          maxEnd = Math.max(maxEnd, p.start + p.dur);
        });
        cursor += slice;
      });
      list.forEach((p) => { p.start /= maxEnd; p.dur /= maxEnd; });

      // fly-in direction for every piece
      const entry = ENTRY[stage];
      list.forEach((p, i) => {
        const jitter = ((i * 37) % 11) / 11; // deterministic 0..1
        const d = entry.dist * (0.85 + jitter * 0.4) * (reduced ? 0.12 : 1);
        if (entry.mode === "out") {
          const dir = new THREE.Vector3(p.final.x, p.final.y, 0);
          if (dir.lengthSq() < 1e-4) dir.set(1, 0, 0);
          p.offset.copy(dir.normalize().multiplyScalar(d));
        } else {
          p.offset.set(0, 0, d);
        }
        p.spin = reduced ? 0 : (jitter - 0.5) * 1.1;
      });
    });
  }

  /* ----------------- centre the model + compute camera poses ---------------- */
  function frameModel() {
    // put every piece at its final place first
    pieces.forEach((p) => {
      p.mesh.position.copy(p.final);
      p.mesh.rotation.set(0, 0, 0);
      p.mesh.scale.setScalar(1);
      p.mesh.visible = true;
    });
    modelRoot.scale.setScalar(1);
    modelRoot.position.set(0, 0, 0);
    modelRoot.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(modelRoot);
    const size = box.getSize(new THREE.Vector3());
    const largest = Math.max(size.x, size.y, size.z);
    if (!Number.isFinite(largest) || largest <= 0) throw new Error("The GLB has no usable geometry.");

    const scale = 10 / largest;
    modelRoot.scale.setScalar(scale);
    modelRoot.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(modelRoot);
    const center = scaledBox.getCenter(new THREE.Vector3());
    modelRoot.position.set(-center.x, -scaledBox.min.y - 2.2, -center.z); // base of the site sits slightly below centre
    modelRoot.updateMatrixWorld(true);

    // entry offsets were measured in unscaled GLB units -> convert so distances look right
    pieces.forEach((p) => { p.offset.divideScalar(scale); });

    const fullBox = new THREE.Box3().setFromObject(modelRoot);
    fullRadius = fullBox.getBoundingSphere(new THREE.Sphere()).radius;

    // lights follow model size
    const R = fullRadius;
    const cy = fullBox.getCenter(new THREE.Vector3());
    key.position.set(cy.x + R * 0.9, cy.y + R * 1.6, cy.z + R * 1.1);
    key.target.position.copy(cy);
    const sc = key.shadow.camera;
    sc.left = -R * 1.15; sc.right = R * 1.15; sc.top = R * 1.15; sc.bottom = -R * 1.15;
    sc.near = 0.5; sc.far = R * 6;
    sc.updateProjectionMatrix();

    // per-stage boxes for camera targets
    window.__stageBoxes = stagePieces.map((list) => {
      const b = new THREE.Box3();
      list.forEach((p) => b.expandByObject(p.mesh));
      return b;
    });

    // hide everything again
    pieces.forEach((p) => { p.mesh.visible = false; });
    stageLocalCache.fill(-1);
  }

  function buildPoses() {
    const boxes = window.__stageBoxes;
    if (!boxes) return;
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    const limiting = Math.min(vFov, hFov);
    const fit = (r) => r / Math.sin(limiting / 2);

    const accum = new THREE.Box3();
    poses = boxes.map((b, i) => {
      accum.union(b);                       // what exists by the end of this stage
      const src = accum.isEmpty() ? b : accum;
      const centre = src.getCenter(new THREE.Vector3());
      const stageSphere = b.isEmpty() ? fullRadius : b.getBoundingSphere(new THREE.Sphere()).radius;
      const radius = THREE.MathUtils.lerp(stageSphere, fullRadius, 0.6);
      return {
        target: centre.clone().lerp(new THREE.Vector3(0, fullRadius * 0.28, 0), 0.35),
        dist: Math.max(fit(radius) * 0.86, fit(fullRadius) * 0.74) * (small ? 1.12 : 1),
        az: THREE.MathUtils.degToRad(CAMERA[i].az),
        el: THREE.MathUtils.degToRad(CAMERA[i].el),
      };
    });
  }

  function applyCamera(v) {
    if (!poses.length) return;
    const a = Math.min(STAGE_COUNT - 1, Math.floor(v));
    const f = v - a;
    const b = Math.min(STAGE_COUNT - 1, a + 1);
    const w = a === b ? 0 : smooth((f - 0.7) / 0.3); // hold during the build, glide at the end
    const A = poses[a], B = poses[b];
    const tgt = A.target.clone().lerp(B.target, w);
    const dist = THREE.MathUtils.lerp(A.dist, B.dist, w);
    const az = THREE.MathUtils.lerp(A.az, B.az, w) + pointer.sx * 0.12;
    const el = THREE.MathUtils.lerp(A.el, B.el, w) + pointer.sy * 0.05;
    camera.position.set(
      tgt.x + dist * Math.cos(el) * Math.sin(az),
      tgt.y + dist * Math.sin(el),
      tgt.z + dist * Math.cos(el) * Math.cos(az)
    );
    camera.lookAt(tgt);
  }

  /* ----------------------------- per-frame update --------------------------- */
  function updateScene(progress) {
    const v = clamp(progress) * STAGE_COUNT;
    const active = Math.min(STAGE_COUNT - 1, Math.floor(v));
    updatePanel(active);
    if (lineFill) lineFill.style.width = `${clamp(progress) * 100}%`;

    for (let s = 0; s < STAGE_COUNT; s++) {
      const lead = s === 0 ? 0.08 : 0; // the site is already appearing when the section starts
      const local = clamp((v - s + lead) / BUILD_SHARE);
      if (local === stageLocalCache[s]) continue;
      stageLocalCache[s] = local;

      const list = stagePieces[s];
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const t = clamp((local - p.start) / p.dur);
        if (t <= 0) { p.mesh.visible = false; continue; }
        const e = easeOut(t);
        const m = p.mesh;
        m.visible = true;
        const k = 1 - e;
        m.position.set(p.final.x + p.offset.x * k, p.final.y + p.offset.y * k, p.final.z + p.offset.z * k);
        m.rotation.z = p.spin * k;
        m.scale.setScalar(0.55 + 0.45 * e);
      }
    }
    applyCamera(v);
  }

  /* ------------------------------ sizing / loop ----------------------------- */
  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.fov = rect.width < 600 ? 38 : 32;
    camera.updateProjectionMatrix();
    buildPoses();
    dirty = true;
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    if (!modelReady || !inView) return;

    const d = target - current;
    if (Math.abs(d) > 0.00025) { current += d * (reduced ? 1 : 0.13); dirty = true; }
    else if (current !== target) { current = target; dirty = true; }

    const px = pointer.x - pointer.sx, py = pointer.y - pointer.sy;
    if (Math.abs(px) > 0.0005 || Math.abs(py) > 0.0005) {
      pointer.sx += px * 0.06; pointer.sy += py * 0.06; dirty = true;
    }

    if (dirty) {
      updateScene(current);
      renderer.render(scene, camera);
      dirty = false;
    }
  }

  function readScroll() {
    const headerH = header ? header.offsetHeight : 82;
    section.style.setProperty("--bs-header-height", `${headerH}px`);
    const rect = section.getBoundingClientRect();
    const distance = section.offsetHeight - (window.innerHeight - headerH);
    target = distance > 0 ? clamp((headerH - rect.top) / distance) : 0;
  }

  function jumpToStage(index) {
    const headerH = header ? header.offsetHeight : 82;
    const distance = section.offsetHeight - (window.innerHeight - headerH);
    const top = section.getBoundingClientRect().top + window.scrollY;
    // land when that stage is fully assembled (slot position 0.88)
    window.scrollTo({
      top: top - headerH + distance * ((index + 0.88) / STAGE_COUNT),
      behavior: reduced ? "auto" : "smooth",
    });
  }
  dots.forEach((dot) => dot.addEventListener("click", () => jumpToStage(clamp(Number(dot.dataset.idx), 0, STAGE_COUNT - 1))));

  window.addEventListener("scroll", readScroll, { passive: true });
  window.addEventListener("resize", () => { readScroll(); resize(); });
  if ("ResizeObserver" in window) new ResizeObserver(() => resize()).observe(canvas);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((e) => { inView = e[0].isIntersecting; if (inView) dirty = true; }, { rootMargin: "200px" }).observe(section);
  }
  if (!small && !reduced) {
    section.addEventListener("pointermove", (e) => {
      const r = section.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointer.y = ((e.clientY - r.top) / Math.max(1, Math.min(r.height, window.innerHeight)) - 0.5) * 2;
    }, { passive: true });
  }

  /* -------------------------------- load GLB -------------------------------- */
  const loader = new GLTFLoader();
  function tryLoad(i) {
    if (i >= MODEL_URLS.length) {
      showError("Could not find office-cutaway.glb. Put it at assets/models/office-cutaway.glb (tried: " + MODEL_URLS.join(", ") + ").");
      return;
    }
    loader.load(
      MODEL_URLS[i],
      (gltf) => {
        try {
          preparePieces(gltf.scene);
          resize();            // sets aspect so poses are right
          frameModel();
          buildPoses();
          modelReady = true;
          readScroll();
          current = target;
          if (loading) loading.classList.add("is-hidden");
          dirty = true;
          console.info("[building.js] pieces per stage:", stagePieces.map((l) => l.length));
        } catch (err) {
          showError("The 3D model loaded but could not be prepared: " + err.message);
        }
      },
      (ev) => {
        if (loading && ev.total) {
          const label = loading.querySelector("span:last-child");
          if (label) label.textContent = `Loading architectural model ${Math.round((ev.loaded / ev.total) * 100)}%`;
        }
      },
      () => tryLoad(i + 1)
    );
  }

  resize();
  readScroll();
  frame();
  tryLoad(0);
});