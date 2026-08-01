import { Fragment, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { getMotionPreference } from "@/lib/motion-preference";

/**
 * Immersive scroll-driven descent into the deep ocean.
 *
 * Why it feels fluid — the architecture, not the assets:
 * - **One rAF loop, zero React re-renders on the scroll path.** The loop polls
 *   `window.scrollY`, eases a virtual progress value toward it (inertial,
 *   Lenis-style), and writes every visual — camera, fog colour, particle
 *   uniforms, panel opacity/translate, depth meter, progress rail — straight
 *   to the DOM/GPU via refs. React renders exactly once.
 * - **Panels dissolve through each other** on overlapping progress windows
 *   (smoothstep in/out) instead of remounting at hard boundaries, so copy
 *   drifts past like layers of water, never "changes slides".
 * - **The dive is continuous**: camera descends along one path 0→6000 m while
 *   fog/gradient/particles/bioluminescence respond to the same eased value.
 *
 * Also: SSR-safe (all window/Three work in effects; panel 0 + CSS gradient
 * render server-side), reduced-motion renders a calm static hero, GPU
 * resources are disposed on unmount, and rendering is skipped while the hero
 * is fully off-screen.
 */

type PanelDef = {
  kicker: string;
  title: string;
  line1: string;
  line2: string;
  depth: string;
  cta?: boolean;
};

const PANELS: PanelDef[] = [
  {
    kicker: "National Institute of Ocean Technology (NIOT) · Ministry of Earth Sciences",
    title: "TECHNOTHON 2026",
    line1: "A national innovation challenge aimed at solving the key",
    line2: "technological challenges in Deep-sea mining.",
    depth: "0 m · Sunlight zone",
  },
  {
    kicker: "The mission",
    title: "DIVE DEEPER",
    line1:
      "~6000 m beneath the ocean surface lies a vast reservoir of critical minerals with the potential to power the clean-energy transition.",

    depth: "−1 000 m · Twilight zone",
  },
  {
    kicker: "The challenge",
    title: "ENGINEER RESPONSIBLE DEEP-SEA MINING",
    line1:
      "Advance technologies for environmentally responsible deep-sea mineral extraction through innovation, monitoring and sustainable engineering.",

    depth: "−4 000 m · Midnight zone",
  },
  {
    kicker: "Your descent begins",
    title: "JOIN THE DIVE",
    line1: "Registrations open 3 August 2026.",
    line2: "Assemble your crew and solve the next generation of deep-sea mining challenges.",
    depth: "−6 000 m · Abyssal plain",
    cta: true,
  },
];

const ZONES: Array<{ below: number; name: string }> = [
  { below: 200, name: "Sunlight zone" },
  { below: 1000, name: "Twilight zone" },
  { below: 4000, name: "Midnight zone" },
  { below: Infinity, name: "Abyssal plain" },
];

const MAX_DEPTH_M = 6000;

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** Opacity window for panel i of n over progress p — overlapping dissolves. */
function panelWindow(i: number, n: number, p: number) {
  const c = i / (n - 1);
  const fadeIn = i === 0 ? 1 : smoothstep(c - 0.17, c - 0.05, p);
  const fadeOut = i === n - 1 ? 1 : 1 - smoothstep(c + 0.05, c + 0.17, p);
  return fadeIn * fadeOut;
}

export const Component = ({ onExplore }: { onExplore?: () => void } = {}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const depthRef = useRef<HTMLSpanElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);
  const diveLabelRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const sunlitRef = useRef<HTMLDivElement>(null);
  const beamsRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);

  const [isReady, setIsReady] = useState(false);
  const [isStatic, setIsStatic] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    // Site default is full motion regardless of the OS `prefers-reduced-
    // motion` setting (see src/lib/motion-preference.ts) — only the explicit,
    // persisted "Reduce motion" toggle (footer) opts out. `?motion=full|
    // reduced` overrides both, for quick testing.
    const motionOverride = new URLSearchParams(window.location.search).get("motion");
    const reduceMotion =
      motionOverride === "reduced" ||
      (motionOverride !== "full" && getMotionPreference() === "reduced");
    if (reduceMotion) {
      setIsStatic(true);
      return;
    }

    // ---------------- Three.js scene ----------------
    let scene: THREE.Scene;
    let camera: THREE.PerspectiveCamera;
    let renderer: THREE.WebGLRenderer | null = null;
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    const disposables: Array<{ dispose(): void }> = [];
    const particleMats: THREE.ShaderMaterial[] = [];
    let sunMat: THREE.ShaderMaterial | null = null;
    let bioMat: THREE.ShaderMaterial | null = null;
    let noduleMat: THREE.ShaderMaterial | null = null;
    let causticMat: THREE.ShaderMaterial | null = null;
    let waterMat: THREE.ShaderMaterial | null = null;
    let webglOk = false;

    const fogSunlit = new THREE.Color(0x0a5e78);
    const fogAbyss = new THREE.Color(0x010509);

    const makeParticleField = (
      count: number,
      spread: number,
      palette: (c: THREE.Color) => void,
      sizeRange: [number, number],
      opacityUniform = 1,
    ) => {
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const color = new THREE.Color();
      for (let j = 0; j < count; j++) {
        positions[j * 3] = (Math.random() - 0.5) * spread * 2;
        positions[j * 3 + 1] = (Math.random() - 0.5) * spread * 2.4;
        positions[j * 3 + 2] = -Math.random() * spread * 1.6 + 100;
        palette(color);
        colors[j * 3] = color.r;
        colors[j * 3 + 1] = color.g;
        colors[j * 3 + 2] = color.b;
        sizes[j] = sizeRange[0] + Math.random() * (sizeRange[1] - sizeRange[0]);
      }
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));

      const material = new THREE.ShaderMaterial({
        uniforms: {
          time: { value: 0 },
          dive: { value: 0 },
          uOpacity: { value: opacityUniform },
        },
        vertexShader: `
          attribute float size;
          attribute vec3 color;
          varying vec3 vColor;
          uniform float time;
          uniform float dive;
          void main() {
            vColor = color;
            vec3 pos = position;
            // Gentle drift + upward streaming while diving, wrapped so the
            // field is endless.
            pos.x += sin(time * 0.3 + position.y * 0.01) * 6.0;
            pos.y = mod(pos.y + dive + time * 4.0 + 1200.0, 2400.0) - 1200.0;
            vec4 mv = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = size * (300.0 / -mv.z);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          uniform float uOpacity;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float a = (1.0 - smoothstep(0.0, 0.5, d)) * uOpacity;
            gl_FragColor = vec4(vColor, a);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const points = new THREE.Points(geometry, material);
      scene.add(points);
      disposables.push(geometry, material);
      return material;
    };

    const initThree = () => {
      scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(fogSunlit.getHex(), 0.0003);

      camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 2400);
      camera.position.set(0, 34, 260);

      // Production-perf choices for integrated/laptop GPUs:
      // - MSAA only at low DPR — at DPR ≥ 1.5 the extra pixels already
      //   anti-alias and MSAA just burns fill rate.
      // - "high-performance" asks dual-GPU laptops for the discrete GPU.
      const dpr = Math.min(window.devicePixelRatio, 2);
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: dpr < 1.5,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(dpr);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.62;

      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      // Bloom at HALF resolution — visually indistinguishable for a soft
      // underwater glow, roughly quarters the bloom pass's GPU cost. The
      // resize handler re-applies this (composer.setSize would otherwise
      // reset the pass to full size).
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2),
        0.75,
        0.5,
        0.85,
      );
      composer.addPass(bloomPass);

      // Water-column gradient, rendered in-scene as a full-screen quad at the
      // far plane. It HAS to live inside WebGL: EffectComposer's render
      // target discards alpha, so any CSS backdrop behind the canvas would be
      // painted over with opaque black. One `uP` uniform crossfades the whole
      // column from sunlit teal to abyssal black — perfectly in sync with the
      // eased dive, no CSS crossfade needed while WebGL is active.
      {
        const geometry = new THREE.PlaneGeometry(2, 2);
        waterMat = new THREE.ShaderMaterial({
          uniforms: {
            uP: { value: 0 },
            sTop: { value: new THREE.Color(0x2f9cb8) },
            sBottom: { value: new THREE.Color(0x0a2c4a) },
            aTop: { value: new THREE.Color(0x061523) },
            aBottom: { value: new THREE.Color(0x01040a) },
          },
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              // NDC full-screen quad pinned to the far plane — ignores camera.
              gl_Position = vec4(position.xy, 0.9999, 1.0);
            }
          `,
          fragmentShader: `
            uniform float uP;
            uniform vec3 sTop;
            uniform vec3 sBottom;
            uniform vec3 aTop;
            uniform vec3 aBottom;
            varying vec2 vUv;
            void main() {
              vec3 top = mix(sTop, aTop, uP);
              vec3 bottom = mix(sBottom, aBottom, uP);
              // Slight ease on the vertical blend for a watery falloff.
              float t = smoothstep(0.0, 1.0, vUv.y);
              gl_FragColor = vec4(mix(bottom, top, t), 1.0);
            }
          `,
          depthWrite: false,
          depthTest: false,
        });
        const quad = new THREE.Mesh(geometry, waterMat);
        quad.renderOrder = -1;
        quad.frustumCulled = false;
        scene.add(quad);
        disposables.push(geometry, waterMat);
      }

      // Sun disc high in the water column — fades out as we dive deeper.
      {
        const geometry = new THREE.PlaneGeometry(700, 700);
        const material = new THREE.ShaderMaterial({
          uniforms: { time: { value: 0 }, uOpacity: { value: 1.0 } },
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            varying vec2 vUv;
            uniform float time;
            uniform float uOpacity;
            void main() {
              float d = length(vUv - 0.5) * 2.0;
              float core = 1.0 - smoothstep(0.0, 0.18, d);
              float halo = (1.0 - smoothstep(0.1, 1.0, d)) * 0.5;
              float shimmer = 0.92 + sin(time * 1.4) * 0.08;
              vec3 col = vec3(0.85, 0.98, 1.0) * core + vec3(0.25, 0.75, 0.85) * halo;
              gl_FragColor = vec4(col * shimmer, (core + halo) * 0.9 * uOpacity);
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        sunMat = material;
        const sun = new THREE.Mesh(geometry, material);
        sun.position.set(60, 320, -700);
        scene.add(sun);
        disposables.push(geometry, material);
        particleMats.push(material); // reuse time-uniform update path
      }

      // Caustic light plane far behind everything — fades with depth.
      {
        const geometry = new THREE.PlaneGeometry(8000, 4000, 60, 60);
        causticMat = new THREE.ShaderMaterial({
          uniforms: {
            time: { value: 0 },
            uOpacity: { value: 0.3 },
            color1: { value: new THREE.Color(0x0a708f) },
            color2: { value: new THREE.Color(0x05304f) },
          },
          vertexShader: `
            varying vec2 vUv;
            uniform float time;
            void main() {
              vUv = uv;
              vec3 pos = position;
              pos.z += sin(pos.x * 0.01 + time) * cos(pos.y * 0.01 + time) * 20.0;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
            }
          `,
          fragmentShader: `
            uniform vec3 color1;
            uniform vec3 color2;
            uniform float uOpacity;
            uniform float time;
            varying vec2 vUv;
            void main() {
              float m = sin(vUv.x * 10.0 + time) * cos(vUv.y * 10.0 + time);
              vec3 col = mix(color1, color2, m * 0.5 + 0.5);
              float a = uOpacity * (1.0 - length(vUv - 0.5) * 2.0);
              gl_FragColor = vec4(col, max(a, 0.0));
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(geometry, causticMat);
        mesh.position.z = -1200;
        scene.add(mesh);
        disposables.push(geometry, causticMat);
      }

      // Marine snow — two parallax layers.
      makeParticleField(
        1300,
        700,
        (c) => c.setHSL(0.53, 0.25, 0.75 + Math.random() * 0.2),
        [0.6, 2.2],
      );
      makeParticleField(900, 1100, (c) => c.setHSL(0.55, 0.3, 0.6), [0.4, 1.4]);

      // Bioluminescent motes — only glow in the midnight zone (loop-driven).
      bioMat = makeParticleField(
        400,
        600,
        (c) => c.setHSL(0.48 + Math.random() * 0.08, 0.95, 0.65),
        [1.2, 3.2],
        0,
      );

      // Trench-wall silhouettes near the seafloor.
      const layers = [
        { z: -720, h: 70, y: -285, color: 0x02121f, opacity: 1 },
        { z: -840, h: 95, y: -300, color: 0x041c30, opacity: 0.85 },
        { z: -980, h: 120, y: -315, color: 0x062a44, opacity: 0.6 },
      ];
      layers.forEach((layer) => {
        const pts: THREE.Vector2[] = [];
        const segments = 46;
        for (let i = 0; i <= segments; i++) {
          const x = (i / segments - 0.5) * 2600;
          const y =
            Math.sin(i * 0.35) * layer.h +
            Math.sin(i * 0.13) * layer.h * 0.6 +
            Math.random() * layer.h * 0.25;
          pts.push(new THREE.Vector2(x, y));
        }
        pts.push(new THREE.Vector2(3000, -700));
        pts.push(new THREE.Vector2(-3000, -700));
        const geometry = new THREE.ShapeGeometry(new THREE.Shape(pts));
        const material = new THREE.MeshBasicMaterial({
          color: layer.color,
          transparent: true,
          opacity: layer.opacity,
        });
        const ridge = new THREE.Mesh(geometry, material);
        ridge.position.set(0, layer.y, layer.z);
        scene.add(ridge);
        disposables.push(geometry, material);
      });

      // Polymetallic nodule glints on the seafloor — the prize, revealed
      // in the final stretch of the dive.
      {
        const count = 500;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        const color = new THREE.Color();
        for (let j = 0; j < count; j++) {
          positions[j * 3] = (Math.random() - 0.5) * 1800;
          positions[j * 3 + 1] = -250 - Math.random() * 90;
          positions[j * 3 + 2] = -620 - Math.random() * 500;
          if (Math.random() < 0.6) color.setHSL(0.5, 0.7, 0.55);
          else color.setHSL(0.12, 0.75, 0.58); // gold glints
          colors[j * 3] = color.r;
          colors[j * 3 + 1] = color.g;
          colors[j * 3 + 2] = color.b;
          sizes[j] = 1.4 + Math.random() * 3.4;
        }
        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
        noduleMat = new THREE.ShaderMaterial({
          uniforms: { time: { value: 0 }, uOpacity: { value: 0 } },
          vertexShader: `
            attribute float size;
            attribute vec3 color;
            varying vec3 vColor;
            varying float vTw;
            uniform float time;
            void main() {
              vColor = color;
              vTw = 0.7 + 0.3 * sin(time * 1.6 + position.x * 0.05 + position.z * 0.03);
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              gl_PointSize = size * (320.0 / -mv.z);
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: `
            varying vec3 vColor;
            varying float vTw;
            uniform float uOpacity;
            void main() {
              float d = length(gl_PointCoord - vec2(0.5));
              if (d > 0.5) discard;
              float a = (1.0 - smoothstep(0.0, 0.5, d)) * uOpacity * vTw;
              gl_FragColor = vec4(vColor, a);
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const points = new THREE.Points(geometry, noduleMat);
        scene.add(points);
        disposables.push(geometry, noduleMat);
      }

      webglOk = true;
    };

    try {
      initThree();
    } catch (err) {
      console.error("[HorizonHero] WebGL init failed — CSS fallback active", err);
    }
    setIsReady(true);

    // ---------------- The dive loop ----------------
    const metrics = { top: 0, height: 1 };
    const measure = () => {
      metrics.top = container.getBoundingClientRect().top + window.scrollY;
      metrics.height = container.offsetHeight;
    };
    measure();

    const state = {
      p: 0, // eased progress
      mouseTX: 0,
      mouseTY: 0,
      mouseX: 0,
      mouseY: 0,
      lastDepth: -1,
      lastZone: -1,
      lastSection: -1,
    };

    const onMouseMove = (e: MouseEvent) => {
      state.mouseTX = (e.clientX / window.innerWidth - 0.5) * 2;
      state.mouseTY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    container.addEventListener("mousemove", onMouseMove, { passive: true });

    const onResize = () => {
      measure();
      if (webglOk && renderer && composer) {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        composer.setSize(window.innerWidth, window.innerHeight);
        // composer.setSize resets every pass to full size — restore the
        // half-resolution bloom (see init).
        bloomPass?.setSize(window.innerWidth / 2, window.innerHeight / 2);
      }
    };
    window.addEventListener("resize", onResize);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);

      const vh = window.innerHeight;
      const scrollable = Math.max(1, metrics.height - vh);
      const target = clamp01((window.scrollY - metrics.top) / scrollable);

      // Inertial easing — THE smoothness. Discrete wheel steps become a
      // continuous glide.
      state.p += (target - state.p) * 0.07;
      if (Math.abs(target - state.p) < 0.0004) state.p = target;
      state.mouseX += (state.mouseTX - state.mouseX) * 0.05;
      state.mouseY += (state.mouseTY - state.mouseY) * 0.05;

      // Skip all work while fully off-screen.
      const off =
        window.scrollY + vh < metrics.top - 8 || window.scrollY > metrics.top + metrics.height + 8;
      if (off) return;

      const p = state.p;
      const time = performance.now() * 0.001;

      // --- WebGL world ---
      if (webglOk && composer) {
        camera.position.x = state.mouseX * 10 + Math.cos(time * 0.35) * 1.4;
        camera.position.y = 34 - p * 212 + state.mouseY * -5 + Math.sin(time * 0.5) * 1.6;
        camera.position.z = 260 - p * 830;
        camera.lookAt(
          state.mouseX * 26,
          camera.position.y - 26 - state.mouseY * 14,
          camera.position.z - 520,
        );

        const fog = scene.fog as THREE.FogExp2;
        fog.color.copy(fogSunlit).lerp(fogAbyss, p);
        fog.density = 0.0003 + p * 0.00026;

        if (waterMat) waterMat.uniforms.uP.value = p;

        const dive = p * 520;
        particleMats.forEach((m) => {
          m.uniforms.time.value = time;
          if (m.uniforms.dive) m.uniforms.dive.value = dive;
        });
        if (bioMat) {
          bioMat.uniforms.time.value = time;
          bioMat.uniforms.dive.value = dive;
          // Bioluminescence lives between the twilight and abyssal zones.
          bioMat.uniforms.uOpacity.value =
            smoothstep(0.3, 0.5, p) * (1 - smoothstep(0.9, 1, p) * 0.4);
        }
        if (causticMat) {
          causticMat.uniforms.time.value = time * 0.5;
          causticMat.uniforms.uOpacity.value = (1 - p) * 0.3;
        }
        if (sunMat) {
          sunMat.uniforms.uOpacity.value = Math.max(0, 1.0 - p * 6.0);
        }
        if (noduleMat) {
          noduleMat.uniforms.time.value = time;
          noduleMat.uniforms.uOpacity.value = smoothstep(0.66, 0.9, p);
        }

        composer.render();
      }

      // --- DOM layer (direct writes, no React) ---
      if (sunlitRef.current) sunlitRef.current.style.opacity = String(clamp01(1 - p * 1.5));
      if (beamsRef.current) beamsRef.current.style.opacity = String(clamp01(1 - p * 2.6));
      if (scrimRef.current) scrimRef.current.style.opacity = String(clamp01(p * 1.1));
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${p})`;

      const n = PANELS.length;
      let section = 0;
      let best = -1;
      for (let i = 0; i < n; i++) {
        const w = panelWindow(i, n, p);
        if (w > best) {
          best = w;
          section = i;
        }
        const el = panelRefs.current[i];
        if (!el) continue;
        const t = p * (n - 1) - i; // signed distance through this panel
        el.style.opacity = w.toFixed(3);
        el.style.transform = `translate3d(0, ${(-t * 90).toFixed(1)}px, 0)`;
        el.style.visibility = w < 0.015 ? "hidden" : "visible";
      }

      const depth = Math.round(MAX_DEPTH_M * Math.pow(p, 1.3));
      if (depth !== state.lastDepth && depthRef.current) {
        state.lastDepth = depth;
        depthRef.current.textContent = depth.toLocaleString("en-US");
      }
      const zone = ZONES.findIndex((z) => depth < z.below);
      if (zone !== state.lastZone && zoneRef.current) {
        state.lastZone = zone;
        zoneRef.current.textContent = ZONES[zone].name;
      }
      if (section !== state.lastSection) {
        state.lastSection = section;
        if (counterRef.current)
          counterRef.current.textContent = `${String(section + 1).padStart(2, "0")} / ${String(
            n,
          ).padStart(2, "0")}`;
        if (diveLabelRef.current)
          diveLabelRef.current.textContent =
            section === n - 1 ? "Surface far above" : "Keep diving";
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      container.removeEventListener("mousemove", onMouseMove);
      disposables.forEach((d) => d.dispose());
      renderer?.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`hero-container${isStatic ? " hero-container--static" : ""}`}
    >
      <div className="hero-sticky">
        {/* Water column backdrop — CSS fallback for SSR / no-WebGL. While
            WebGL is active the composer paints an opaque frame over these
            (its render target has no alpha), and the in-scene gradient quad
            takes over the crossfade. */}
        <div className="hero-bg hero-bg--abyss" />
        <div ref={sunlitRef} className="hero-bg hero-bg--sunlit" />

        {!isStatic && (
          <canvas ref={canvasRef} className={`hero-canvas${isReady ? " is-ready" : ""}`} />
        )}

        {/* God rays sit ABOVE the canvas (screen blend) so they survive the
            composer's opaque output. */}
        <div ref={beamsRef} className="hero-beams" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <div ref={scrimRef} className="hero-scrim" />

        {/* Copy panels — stacked; the dive loop dissolves between them */}
        <div className="hero-panels">
          {PANELS.map((panel, i) => (
            <div
              key={panel.title}
              ref={(el) => {
                panelRefs.current[i] = el;
              }}
              className="hero-panel"
              data-panel={i}
            >
              <div className="hero-kicker">{panel.kicker}</div>
              <h1 className="hero-title">
                {i === 0
                  ? // Words are atomic inline-blocks (can never break
                    // mid-word); real spaces between them wrap cleanly with
                    // no stray indent.
                    panel.title.split(" ").map((word, wi) => (
                      <Fragment key={wi}>
                        {wi > 0 && " "}
                        <span className="title-word">
                          {word.split("").map((ch, ci) => (
                            <span
                              key={ci}
                              className="title-char"
                              style={{ animationDelay: `${(wi * 6 + ci) * 0.045}s` }}
                            >
                              {ch}
                            </span>
                          ))}
                        </span>
                      </Fragment>
                    ))
                  : panel.title}
              </h1>
              <div className="hero-subtitle">
                <p className="subtitle-line" style={{ animationDelay: "0.2s" }}>
                  {panel.line1}
                </p>
                <p className="subtitle-line" style={{ animationDelay: "0.34s" }}>
                  {panel.line2}
                </p>
              </div>
              <div className="hero-depth-tag">{panel.depth}</div>
              {(panel.cta || isStatic) && (
                <div className="hero-cta">
                  <a href="/register" className="hero-btn hero-btn-primary">
                    Register your team
                  </a>
                  <button type="button" onClick={onExplore} className="hero-btn hero-btn-ghost">
                    Explore the challenge
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Depth HUD */}
        {!isStatic && (
          <div className="hero-hud" aria-hidden>
            <div className="hero-hud-label">Depth</div>
            <div className="hero-hud-depth">
              <span ref={depthRef}>0</span> <small>m</small>
            </div>
            <div ref={zoneRef} className="hero-hud-zone">
              Sunlight zone
            </div>
          </div>
        )}

        {/* Dive progress */}
        {!isStatic && (
          <div className="scroll-progress" aria-hidden>
            <div ref={diveLabelRef} className="scroll-text">
              Keep diving
            </div>
            <div className="progress-track">
              <div ref={fillRef} className="progress-fill" />
            </div>
            <div ref={counterRef} className="section-counter">
              01 / 04
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
