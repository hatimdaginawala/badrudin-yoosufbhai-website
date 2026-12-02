
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";

(() => {
  const section = document.querySelector(".brand-story");
  const canvas = document.querySelector("#bh-building-canvas");

  if (!section || !canvas) return;

  const loading = document.querySelector("#bh-3d-loading");
  const errorBox = document.querySelector("#bh-3d-error");
  const panels = [...section.querySelectorAll(".bh-panel")];
  const dots = [...section.querySelectorAll(".bh-dot")];
  const ghost = section.querySelector(".bh-ghost");
  const header = document.querySelector(".header");

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const stageNames = [
    "RAW MATERIAL",
    "EVEREST",
    "MAGICRETE",
    "NORISYS",
    "ONE BUILDING"
  ];

  const clamp = (v, a = 0, b = 1) =>
    Math.max(a, Math.min(b, v));

  const smooth = v => {
    v = clamp(v);
    return v * v * (3 - 2 * v);
  };

  let renderer;
  let scene;
  let camera;
  let model;
  let stageGroups = [];
  let modelReady = false;

  let targetProgress = 0;
  let currentProgress = 0;
  let raf = 0;
  let resizeObserver;

  function showError(message) {
    if (loading) loading.hidden = true;

    if (errorBox) {
      errorBox.hidden = false;
      errorBox.textContent = message;
    }

    console.error("[Material Journey 3D]", message);
  }

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2)
    );

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    scene.background = null;

    camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(10, 8.3, 12);
    camera.lookAt(0, 2.1, 0);

    // Lighting
    scene.add(
      new THREE.HemisphereLight(0xffffff, 0x8b7768, 2.1)
    );

    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    key.position.set(7, 11, 8);
    key.castShadow = true;

    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -10;
    key.shadow.camera.right = 10;
    key.shadow.camera.top = 10;
    key.shadow.camera.bottom = -10;

    scene.add(key);

    const fill = new THREE.DirectionalLight(
      0xdce9f1,
      1.35
    );

    fill.position.set(-8, 6, -5);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(
      0xcaa68f,
      0.9
    );

    rim.position.set(1, 5, -9);
    scene.add(rim);

    // Ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.ShadowMaterial({ opacity: 0.12 })
    );

    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.03;
    ground.receiveShadow = true;

    scene.add(ground);

    // Load GLB
    const loader = new GLTFLoader();


loader.load(
  "assets/models/material-journey.glb",

  (gltf) => {
    try {
      model = gltf.scene;

      if (!model) {
        throw new Error("GLB has no scene.");
      }

      // Update all world matrices before extracting meshes.
      model.updateMatrixWorld(true);

      const modelBounds = new THREE.Box3().setFromObject(model);
      const modelSize = modelBounds.getSize(new THREE.Vector3());
      const modelCenter = modelBounds.getCenter(new THREE.Vector3());

      const maxDim = Math.max(
        modelSize.x,
        modelSize.y,
        modelSize.z
      );

      if (!Number.isFinite(maxDim) || maxDim <= 0) {
        throw new Error("Invalid GLB model dimensions.");
      }

      const factor = 8.4 / maxDim;

      // IMPORTANT:
      // Collect meshes first. Do not modify the scene while traversing it.
      const meshesByStage = [[], [], [], [], []];

      model.traverse((obj) => {
        if (!obj.isMesh) return;

        const match = (obj.name || "").match(/^s([0-4])_/);

        if (!match) return;

        const stage = Number(match[1]);

        meshesByStage[stage].push(obj);
      });

      console.log(
        "GLB stage mesh counts:",
        meshesByStage.map((items) => items.length)
      );

      // Create all stage groups.
      stageGroups = [];

      for (let i = 0; i < 5; i++) {
        const group = new THREE.Group();
        group.name = `journey-stage-${i}`;

        scene.add(group);
        stageGroups.push(group);
      }

      // Now move the collected meshes safely.
      meshesByStage.forEach((meshes, stage) => {
        const group = stageGroups[stage];

        meshes.forEach((mesh, index) => {
          // attach() preserves the existing world transform.
          group.attach(mesh);

          mesh.castShadow = true;
          mesh.receiveShadow = true;

          // Clone Everest materials only.
          if (stage === 1) {
            const originalMaterials = Array.isArray(mesh.material)
              ? mesh.material
              : [mesh.material];

            const clonedMaterials = originalMaterials.map((mat) => {
              const cloned = mat.clone();

              cloned.transparent = true;
              cloned.depthWrite = false;

              cloned.userData.journeyBaseOpacity =
                mat.opacity ?? 1;

              return cloned;
            });

            mesh.material = Array.isArray(mesh.material)
              ? clonedMaterials
              : clonedMaterials[0];
          }

          mesh.userData.baseScale = mesh.scale.clone();

          mesh.userData.delay =
            meshes.length > 1
              ? (index / meshes.length) * 0.48
              : 0;

          mesh.visible = false;
          mesh.scale.setScalar(0.001);
        });
      });

      // Position and scale the stage groups.
      stageGroups.forEach((group) => {
        group.scale.setScalar(factor);

        group.position.set(
          -modelCenter.x * factor,
          0,
          -modelCenter.z * factor
        );
      });

      modelReady = true;

      if (loading) loading.hidden = true;

      if (errorBox) errorBox.hidden = true;

      resize();
      renderAt(currentProgress);

      console.log("3D material journey loaded successfully.");

    } catch (error) {
      console.error("GLB processing error:", error);

      showError(
        "The 3D model was loaded, but its scene could not be processed. Check the console."
      );
    }
  },

  undefined,

  (error) => {
    console.error("GLB file loading error:", error);

    showError(
      "Could not load material-journey.glb. Check the model path and network response."
    );
  }
);

  } catch (err) {
    console.error(err);

    showError(
      "The 3D viewer could not start. Enable WebGL or try a current version of Chrome."
    );
  }

  // Resize renderer
  function resize() {
    if (!renderer || !camera) return;

    const rect = canvas.getBoundingClientRect();

    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);

    renderer.setSize(w, h, false);

    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    draw();
  }

  function draw() {
    if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  }

  // Main scroll animation
  function renderAt(progress) {
    if (!modelReady) return;

    const stagePos = clamp(progress) * 5;

    // Reveal each stage progressively
    stageGroups.forEach((group, stage) => {
      if (!group) return;

      const local = clamp(stagePos - stage);

      group.children.forEach(mesh => {
        const reveal = smooth(
          (local - mesh.userData.delay) / 0.52
        );

        const active = stagePos >= stage;

        mesh.visible = active && reveal > 0.005;

        if (mesh.visible) {
          const s = mesh.userData.baseScale;

          mesh.scale.set(
            s.x * Math.max(0.001, reveal),
            s.y * Math.max(0.001, reveal),
            s.z * Math.max(0.001, reveal)
          );
        }
      });
    });

    // ==========================================
    // EVEREST OCCLUSION FIX
    // ==========================================

    let everestFade;

    if (stagePos < 2) {
      // Everest remains fully visible during its stage
      everestFade = 1;

    } else if (stagePos < 2.55) {
      // Fade Everest out as Magicrete appears
      everestFade =
        1 - smooth((stagePos - 2) / 0.55) * 0.92;

    } else if (stagePos < 4) {
      // Keep Everest almost transparent during Norisys
      everestFade = 0.08;

    } else {
      // Bring back a subtle Everest outline in final stage
      everestFade =
        0.08 + smooth((stagePos - 4) / 1) * 0.22;
    }

    const everestGroup = stageGroups[1];

    if (everestGroup) {
      everestGroup.children.forEach(mesh => {
        const materials = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];

        materials.forEach(material => {
          const base =
            material.userData.journeyBaseOpacity ?? 1;

          material.opacity = base * everestFade;
        });
      });
    }

    // Update active panel and navigation dots
    const idx = Math.min(4, Math.floor(stagePos));

    panels.forEach((panel, i) => {
      panel.classList.toggle("is-active", i === idx);
    });

    dots.forEach((dot, i) => {
      dot.classList.toggle("active", i === idx);
      dot.classList.toggle("done", i < idx);

      dot.setAttribute(
        "aria-selected",
        String(i === idx)
      );
    });

    if (ghost) {
      ghost.textContent = stageNames[idx];
    }

    // Camera movement
    const angle = -0.06 + progress * 0.12;
    const radius = 18;

    camera.position.x = Math.sin(angle) * radius;
    camera.position.z = Math.cos(angle) * radius;

    camera.position.y =
      9.5 + Math.sin(progress * Math.PI) * 1.2;

    camera.lookAt(0, 2.4, 0);

    draw();
  }

  // Calculate scroll progress
  function getProgress() {
    const headH = header ? header.offsetHeight : 82;
    const rect = section.getBoundingClientRect();

    const distance =
      section.offsetHeight - (window.innerHeight - headH);

    return distance <= 0
      ? 0
      : clamp((headH - rect.top) / distance);
  }

  // Smooth animation loop
  function animate() {
    const diff = targetProgress - currentProgress;

    currentProgress = reduceMotion
      ? targetProgress
      : currentProgress + diff * 0.13;

    if (Math.abs(targetProgress - currentProgress) < 0.0005) {
      currentProgress = targetProgress;
    }

    renderAt(currentProgress);

    raf =
      currentProgress === targetProgress
        ? 0
        : requestAnimationFrame(animate);
  }

  function requestUpdate() {
    targetProgress = getProgress();

    if (!raf) {
      raf = requestAnimationFrame(animate);
    }
  }

  // Navigation dot clicks
  dots.forEach(dot => {
    dot.addEventListener("click", () => {
      const i = Number(dot.dataset.idx);

      const headH = header ? header.offsetHeight : 82;

      const distance =
        section.offsetHeight - (window.innerHeight - headH);

      const top =
        section.getBoundingClientRect().top + window.scrollY;

      window.scrollTo({
        top: top - headH + distance * ((i + 0.52) / 5),
        behavior: reduceMotion ? "auto" : "smooth"
      });
    });
  });

  window.addEventListener("scroll", requestUpdate, {
    passive: true
  });

  window.addEventListener("resize", requestUpdate);

  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
  } else {
    window.addEventListener("resize", resize);
  }

  requestUpdate();
  resize();

})();
