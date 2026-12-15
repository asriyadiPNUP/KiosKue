/* =========================================================
   Makassar Bakery — hero 3D scene
   Strategy:
   1. If WebGPU is supported, load Three.js "three.webgpu" UMD
      build from CDN (ONE script tag, dynamically injected) and
      render with WebGPURenderer.
   2. Otherwise (or on any failure), load the classic three.min.js
      UMD build once and render with WebGLRenderer.
   3. If both fail, the CSS/SVG fallback illustration stays visible.
   Rendering pauses when the tab is hidden or the hero is off-screen,
   and the whole scene is skipped when reduced motion is preferred.
   ========================================================= */
(function () {
  'use strict';

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WEBGPU_BUILD = 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.webgpu.min.js';
  var WEBGL_BUILD = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('Gagal memuat ' + src)); };
      document.head.appendChild(s);
    });
  }

  function makeCanvas(stage) {
    var canvas = document.createElement('canvas');
    canvas.id = 'hero-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    stage.appendChild(canvas);
    return canvas;
  }

  /* ---------- Scene construction (shared by both renderers) ---------- */

  function buildScene(THREE, renderer, stage) {
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0.35, 6.4);

    var group = new THREE.Group();
    scene.add(group);

    // Main bun
    var bun = new THREE.Mesh(
      new THREE.SphereGeometry(1.02, 40, 28),
      new THREE.MeshStandardMaterial({ color: 0xE9BE8C, roughness: 0.62, metalness: 0.02 })
    );
    bun.scale.set(1.28, 0.92, 1);
    group.add(bun);

    // Donut (terracotta glaze)
    var donut = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.25, 20, 40),
      new THREE.MeshStandardMaterial({ color: 0xD87355, roughness: 0.45, metalness: 0.05 })
    );
    donut.position.set(-1.62, 0.72, -0.5);
    donut.rotation.x = 1.15;
    group.add(donut);

    // Baguette
    var baguette = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 1.7, 24),
      new THREE.MeshStandardMaterial({ color: 0xE7C18F, roughness: 0.7 })
    );
    baguette.position.set(1.55, 0.86, -0.55);
    baguette.rotation.z = 1.15;
    group.add(baguette);

    // Cinnamon roll
    var roll = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.19, 14, 30),
      new THREE.MeshStandardMaterial({ color: 0xC98A4B, roughness: 0.55 })
    );
    roll.position.set(1.42, -0.92, 0.35);
    roll.rotation.x = 0.9;
    group.add(roll);

    // Small accent crumbs
    var crumbColors = [0x8B865C, 0xFAF6EF, 0xD87355, 0x8B865C];
    for (var i = 0; i < 4; i++) {
      var crumb = new THREE.Mesh(
        new THREE.SphereGeometry(0.13 + (i % 2) * 0.05, 16, 12),
        new THREE.MeshStandardMaterial({ color: crumbColors[i], roughness: 0.8 })
      );
      var angle = (i / 4) * Math.PI * 2;
      crumb.position.set(Math.cos(angle) * 2.05, Math.sin(angle) * 1.35 + 0.2, 0.4 - (i % 3) * 0.5);
      crumb.userData.floatPhase = i * 1.7;
      group.add(crumb);
    }

    // Lights
    scene.add(new THREE.AmbientLight(0xFFF3E0, 0.85));
    var sun = new THREE.DirectionalLight(0xFFE3C2, 1.15);
    sun.position.set(3, 4, 5);
    scene.add(sun);
    var rim = new THREE.PointLight(0xD87355, 0.55, 12);
    rim.position.set(-3.5, -2, 3);
    scene.add(rim);

    // Interaction state
    var scrollP = 0;
    var targetX = 0, targetY = 0, rotX = 0, rotY = 0;
    var t = 0;
    var running = true;
    var clock = new THREE.Clock();

    function sizeToStage() {
      var w = stage.clientWidth || 1;
      var h = stage.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    sizeToStage();

    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(sizeToStage);
      ro.observe(stage);
    } else {
      window.addEventListener('resize', sizeToStage, { passive: true });
    }

    // Scroll-linked motion (hero fade-out + gentle rotation)
    window.addEventListener('scroll', function () {
      if (REDUCED) return;
      var heroTop = stage.getBoundingClientRect().top;
      var total = stage.clientHeight + heroTop + window.innerHeight * 0.35;
      scrollP = Math.max(0, Math.min(1, (window.innerHeight - heroTop) / Math.max(1, total)));
      renderer.domElement.style.opacity = String(1 - scrollP * 0.85);
    }, { passive: true });

    // Pointer parallax
    if (!REDUCED) {
      stage.addEventListener('pointermove', function (e) {
        var r = stage.getBoundingClientRect();
        targetY = ((e.clientX - r.left) / r.width - 0.5) * 0.55;
        targetX = ((e.clientY - r.top) / r.height - 0.5) * 0.35;
      }, { passive: true });
      stage.addEventListener('pointerleave', function () { targetX = 0; targetY = 0; }, { passive: true });
    }

    // Pause when hidden / off-screen
    document.addEventListener('visibilitychange', function () {
      running = !document.hidden;
    });
    var checkVisible = function () { return true; };
    if ('IntersectionObserver' in window) {
      var visible = true;
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      }, { threshold: 0.05 }).observe(stage);
      checkVisible = function () { return visible; };
    }

    var baseYs = [];
    group.children.forEach(function (child, idx) { baseYs[idx] = child.position.y; });

    function animate() {
      if (!running || !checkVisible()) return;
      var dt = Math.min(clock.getDelta(), 0.1);
      t += dt;

      rotY += (targetY - rotY) * 0.06;
      rotX += (targetX - rotX) * 0.06;

      group.rotation.y = rotY + t * 0.07 + scrollP * Math.PI * 0.55;
      group.rotation.x = rotX * 0.6;
      var s = 1 - scrollP * 0.14;
      group.scale.set(s, s, s);

      group.children.forEach(function (child, idx) {
        var base = baseYs[idx];
        if (child === bun) child.position.y = base + Math.sin(t * 0.85) * 0.1;
        else child.position.y = base + Math.sin(t * 0.9 + idx * 1.7) * 0.14;
      });
      donut.rotation.z = t * 0.4;
      roll.rotation.y = t * 0.5;

      renderer.render(scene, camera);
    }
    renderer.setAnimationLoop(animate);
    renderer.render(scene, camera); // first frame
    return { dispose: function () { renderer.setAnimationLoop(null); } };
  }

  /* ---------- Boot ---------- */

  async function boot() {
    var stage = document.getElementById('hero-stage');
    if (!stage) return;

    if (REDUCED) return; // keep the static illustration, no animation

    var hasAdapter = false;
    try {
      hasAdapter = !!(navigator.gpu && navigator.gpu.requestAdapter && await navigator.gpu.requestAdapter());
    } catch (e) {
      hasAdapter = false;
    }

    try {
      if (hasAdapter) {
        await loadScript(WEBGPU_BUILD);
        if (!(window.THREE && window.THREE.WebGPURenderer)) throw new Error('Build WebGPU tidak tersedia');
        var c1 = makeCanvas(stage);
        var r1 = new window.THREE.WebGPURenderer({ canvas: c1, antialias: true, alpha: true });
        await r1.init();
        r1.setClearColor(0x000000, 0);
        r1.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        buildScene(window.THREE, r1, stage);
        stage.classList.add('is-3d');
        return;
      }
      throw new Error('WebGPU tidak didukung browser ini');
    } catch (e1) {
      try {
        if (stage.querySelector('#hero-canvas')) stage.querySelector('#hero-canvas').remove();
        await loadScript(WEBGL_BUILD);
        if (!(window.THREE && window.THREE.WebGLRenderer)) throw new Error('Build WebGL tidak tersedia');
        var c2 = makeCanvas(stage);
        var r2 = new window.THREE.WebGLRenderer({ canvas: c2, antialias: true, alpha: true });
        r2.outputEncoding = window.THREE.sRGBEncoding;
        r2.setClearColor(0x000000, 0);
        r2.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        buildScene(window.THREE, r2, stage);
        stage.classList.add('is-3d');
      } catch (e2) {
        console.warn('[hero3d] Kedua renderer gagal, memakai ilustrasi statis:', e2 && e2.message);
      }
    }
  }

  boot();
})();
