"use client";

import { useEffect, useRef } from "react";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  FogExp2,
  HemisphereLight,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from "three";
import { CAMERA_FOV_DEG, cameraFov, viewToQuaternion } from "@/lib/projection";
import { viewStore } from "@/lib/orientation/viewStore";
import { race } from "@/lib/race/raceStore";
import { coursePoints, seabedHeight } from "@/lib/race/course";
import { useRafLoop } from "@/lib/useRafLoop";
import { buildRockField, ROCK_CULL_DISTANCE, type RockField } from "./rocks";

/**
 * [배경 레이어] 실시간 3D 수중 공간 (three.js)
 *
 * 참고 톤: 어둡고 푸른 수중 동굴, 위쪽 빛 구멍, 물고기 없음.
 * - 실사 스캔 바위(Poly Haven CC0)로 코스를 따라 협곡과 동굴 천장을 만든다(rocks.ts).
 *   진짜 3D 공간이라 가까운 바위는 빨리, 먼 바위는 천천히 지나가고 고개를 돌려도 공간이 이어진다.
 * - 짙은 청색 안개, 위에서 내려오는 빛(방향광 + 빛줄기), 바위·해저 위 일렁이는 커스틱,
 *   부유물과 속도에 따라 길어지는 물살.
 * - 카메라 위치 = 레이스 상태(race.pos), 카메라 회전 = 시야 방향(viewStore).
 */

const FOG_DENSITY = 0.021;
/** 수평 방향 물빛(선형 색). 안개·원경이 이 색으로 녹아든다 */
const WATER = new Color().setRGB(0.008, 0.055, 0.14);
const SEABED_TEX_BASE = "/models/rocks/rock_face_01/textures/rock_face_01";

/** 커스틱(수면 굴절 빛 무늬) GLSL — 해저와 바위 재질이 같이 쓴다 */
const CAUSTIC_GLSL = /* glsl */ `
  float causticPattern(vec2 p, float t) {
    float c = 0.0;
    vec2 q = p;
    for (int i = 0; i < 3; i++) {
      q = q * 1.7 + vec2(sin(q.y * 1.3 + t * 0.6), cos(q.x * 1.1 - t * 0.5));
      c += abs(sin(q.x) * cos(q.y));
    }
    return pow(1.0 - c / 3.0, 6.0);
  }
`;

export default function PanoramaBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const tickRef = useRef<((time: number) => void) | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false;

    const renderer = new WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = SRGBColorSpace;
    // 필름 톤매핑: 밝은 빛줄기·커스틱이 하얗게 날아가지 않고, 어두운 바위도 디테일이 살아 실사 느낌
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.45;
    container.appendChild(renderer.domElement);

    const scene = new Scene();
    if (process.env.NODE_ENV !== "production") {
      // 개발용: 콘솔에서 성능 확인 (window.__poseidon.renderer.info)
      (window as unknown as { __poseidon?: object }).__poseidon = { renderer, scene, race, viewStore, coursePoints, autopilot: (on: boolean) => ((window as unknown as { __autopilot?: boolean }).__autopilot = on) };
    }
    scene.fog = new FogExp2(WATER.clone(), FOG_DENSITY);
    scene.background = WATER.clone();
    const camera = new PerspectiveCamera(CAMERA_FOV_DEG, 1, 0.1, ROCK_CULL_DISTANCE + 60);

    // 조명: 위에서 내려오는 차가운 빛 + 아래는 거의 검정
    scene.add(new HemisphereLight("#5fb2e6", "#031018", 1.7));
    const sun = new DirectionalLight("#cdeeff", 3.2);
    sun.position.set(0.2, 1, 0.35);
    scene.add(sun);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(o: T): T => {
      disposables.push(o);
      return o;
    };

    const timeUniform = { value: 0 };

    // ── 원경 dome: 짙은 청색 그라데이션 + 머리 위 빛 구멍 ─────────────
    const domeUniforms = { uTime: timeUniform, uDepthDim: { value: 1 }, uWater: { value: WATER } };
    const dome = new Mesh(
      track(new SphereGeometry(400, 48, 24)),
      track(
        new ShaderMaterial({
          side: BackSide,
          depthWrite: false,
          fog: false,
          uniforms: domeUniforms,
          vertexShader: /* glsl */ `
            varying vec3 vDir;
            void main() {
              vDir = normalize(position);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
          fragmentShader: /* glsl */ `
            uniform float uTime;
            uniform float uDepthDim;
            uniform vec3 uWater;
            varying vec3 vDir;
            void main() {
              vec3 d = normalize(vDir);
              vec3 deep = vec3(0.0008, 0.004, 0.012);
              vec3 up = vec3(0.05, 0.22, 0.45);
              vec3 col = d.y < 0.0 ? mix(uWater, deep, smoothstep(0.0, -0.6, d.y))
                                   : mix(uWater, up, pow(smoothstep(0.0, 1.0, d.y), 1.6));
              // 머리 위 빛 구멍 (수면의 해)
              float sunSpot = pow(max(dot(d, normalize(vec3(0.15, 1.0, 0.3))), 0.0), 60.0);
              float shimmer = 0.6 + 0.4 * sin(d.x * 22.0 + uTime * 0.9) * sin(d.z * 19.0 - uTime * 0.7);
              col += vec3(0.6, 0.85, 1.0) * sunSpot * 1.6 * shimmer;
              col += vec3(0.04, 0.1, 0.14) * shimmer * smoothstep(0.6, 1.0, d.y);
              gl_FragColor = vec4(col * uDepthDim, 1.0);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`,
        }),
      ),
    );
    dome.renderOrder = -10;
    dome.frustumCulled = false;
    scene.add(dome);

    // ── 커스틱 패치: 표준 재질(바위)에 위에서 비치는 빛 무늬를 더함 ─────
    const causticPatch = (m: MeshStandardMaterial) => {
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = timeUniform;
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vCWorld;\nvarying vec3 vCNormal;")
          .replace(
            "#include <worldpos_vertex>",
            "#include <worldpos_vertex>\nvCWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCNormal = normalize(mat3(modelMatrix) * objectNormal);",
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>\nuniform float uTime;\nvarying vec3 vCWorld;\nvarying vec3 vCNormal;\n${CAUSTIC_GLSL}`,
          )
          .replace(
            "#include <emissivemap_fragment>",
            `#include <emissivemap_fragment>
            float upFacing = clamp(vCNormal.y, 0.0, 1.0);
            float depthFade = clamp(1.0 + vCWorld.y / 45.0, 0.15, 1.0);
            totalEmissiveRadiance += vec3(0.25, 0.55, 0.7) * causticPattern(vCWorld.xz * 0.16, uTime) * upFacing * depthFade * 0.85;`,
          );
      };
    };

    // ── 실사 스캔 바위 협곡/동굴 ──────────────────────────────────
    let rocks: RockField | null = null;
    buildRockField(scene, causticPatch)
      .then((field) => {
        if (disposed) field.dispose();
        else rocks = field;
      })
      .catch((err) => console.error("rock field", err));

    // ── 해저 지형: 실사 바위 텍스처(색·노멀·거칠기)를 입힌 조명 받는 표면 + 커스틱 ──
    const xs = coursePoints.map((p) => p.x);
    const zs = coursePoints.map((p) => p.z);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const SIZE = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) + 400;
    const SEG = 280;
    const seabedGeo = track(new PlaneGeometry(SIZE, SIZE, SEG, SEG));
    seabedGeo.rotateX(-Math.PI / 2);
    const pos = seabedGeo.attributes.position as BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + cx;
      const z = pos.getZ(i) + cz;
      pos.setXYZ(i, x, seabedHeight(x, z), z);
    }
    seabedGeo.computeVertexNormals();
    const texLoader = new TextureLoader();
    const tiles = SIZE / 7; // 텍스처 1장 = 약 7m (원래 스캔 크기에 가깝게)
    const loadTiled = (url: string, srgb: boolean) => {
      const t = track(texLoader.load(url));
      if (srgb) t.colorSpace = SRGBColorSpace;
      t.wrapS = t.wrapT = RepeatWrapping;
      t.repeat.set(tiles, tiles);
      t.anisotropy = 4;
      return t;
    };
    const seabedMat = track(
      new MeshStandardMaterial({
        map: loadTiled(`${SEABED_TEX_BASE}_diff_1k.jpg`, true),
        normalMap: loadTiled(`${SEABED_TEX_BASE}_nor_gl_1k.jpg`, false),
        roughnessMap: loadTiled(`${SEABED_TEX_BASE}_arm_1k.jpg`, false),
        roughness: 1,
        metalness: 0,
        color: new Color("#9fb4bb"),
        envMapIntensity: 0,
      }),
    );
    causticPatch(seabedMat);
    scene.add(new Mesh(seabedGeo, seabedMat));
    const fogUniforms = { uTime: timeUniform };

    // ── 수면 (아래에서 올려다본 물결 하이라이트) ───────────────────
    const surface = new Mesh(
      track(new PlaneGeometry(SIZE * 1.5, SIZE * 1.5, 1, 1)),
      track(
        new ShaderMaterial({
          side: DoubleSide,
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          uniforms: fogUniforms,
          vertexShader: /* glsl */ `
            varying vec3 vWorld;
            varying float vDist;
            void main() {
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWorld = wp.xyz;
              vec4 mv = viewMatrix * wp;
              vDist = -mv.z;
              gl_Position = projectionMatrix * mv;
            }`,
          fragmentShader: /* glsl */ `
            uniform float uTime;
            varying vec3 vWorld;
            varying float vDist;
            void main() {
              vec2 p = vWorld.xz * 0.06;
              float w = sin(p.x * 3.0 + uTime * 0.8) * sin(p.y * 2.6 - uTime * 0.6)
                      + 0.5 * sin(p.x * 7.1 - p.y * 5.3 + uTime * 1.3);
              float hi = smoothstep(0.7, 1.4, w);
              float fade = 1.0 - smoothstep(15.0, 90.0, vDist);
              gl_FragColor = vec4(vec3(0.35, 0.6, 0.75) * (0.1 + hi * 0.5) * fade, 1.0);
            }`,
        }),
      ),
    );
    surface.rotation.x = Math.PI / 2;
    surface.position.set(cx, 0, cz);
    scene.add(surface);

    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // ── 빛줄기 (god rays): 위에서 비스듬히 내려오는 빛 ─────────────
    const RAYS = 16;
    const RAY_CELL = 60;
    const rayMat = track(
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
        uniforms: { uTime: timeUniform, uIntensity: { value: 1 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uIntensity;
          varying vec2 vUv;
          void main() {
            float edge = smoothstep(0.0, 0.5, vUv.x) * smoothstep(1.0, 0.5, vUv.x);
            float fall = pow(vUv.y, 1.4);
            float flicker = 0.7 + 0.3 * sin(uTime * 0.7 + vUv.x * 6.0);
            gl_FragColor = vec4(vec3(0.5, 0.8, 1.0) * edge * fall * flicker * 0.32 * uIntensity, 1.0);
          }`,
      }),
    );
    const rayGeo = track(new PlaneGeometry(7, 80));
    // 빛줄기마다 세기를 따로: 수면 물결에 따라 랜덤하게 켜졌다 꺼지며 일렁이도록
    const rays: { mesh: Mesh; ox: number; oz: number; phase: number; mat: ShaderMaterial; speed: number }[] = [];
    for (let i = 0; i < RAYS; i++) {
      const mat = track(rayMat.clone());
      mat.uniforms.uTime = timeUniform;
      const mesh = new Mesh(rayGeo, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);
      rays.push({ mesh, mat, ox: rand() * RAY_CELL * 3, oz: rand() * RAY_CELL * 3, phase: rand() * 6, speed: 0.25 + rand() * 0.6 });
    }

    // ── 기포: 실제 수중 기포처럼 ─────────────────────────────────
    // - 대부분 아주 작고(2~8mm 상당) 가끔 큰 것, 바위 틈에서 올라오는 "줄기(stream)"로 모여 떠오른다
    // - 큰 기포일수록 빨리 오르고 좌우로 지그재그로 흔들린다
    // - 렌더: 안쪽은 거의 투명, 위쪽 초승달 반사광 + 아래쪽 얇은 굴절 테두리. 가산(additive)이 아닌
    //   일반 블렌딩으로 은빛을 내고, 멀수록 물빛에 묻힌다
    const STREAMS = 90;
    const PER_STREAM = 30;
    const LOOSE = 700; // 흩어진 미세 기포
    const BUBBLES = STREAMS * PER_STREAM + LOOSE;
    const BOX = 38;
    const bPos = new Float32Array(BUBBLES * 3);
    const bSeed = new Float32Array(BUBBLES);
    let bi = 0;
    for (let sI = 0; sI < STREAMS; sI++) {
      const ox = rand() * BOX;
      const oz = rand() * BOX;
      for (let j = 0; j < PER_STREAM; j++, bi++) {
        bPos.set([ox + (rand() - 0.5) * 0.4, rand() * BOX, oz + (rand() - 0.5) * 0.4], bi * 3);
        bSeed[bi] = rand();
      }
    }
    for (; bi < BUBBLES; bi++) {
      bPos.set([rand() * BOX, rand() * BOX, rand() * BOX], bi * 3);
      bSeed[bi] = rand() * 0.35; // 미세 기포는 작게
    }
    const pGeo = track(new BufferGeometry());
    pGeo.setAttribute("position", new BufferAttribute(bPos, 3));
    pGeo.setAttribute("aSeed", new BufferAttribute(bSeed, 1));
    const pUniforms = {
      uCam: { value: camera.position },
      uBox: { value: BOX },
      uTime: timeUniform,
      uFocal: { value: 600 },
      uWater: { value: WATER.clone() },
    };
    const particles = new Points(
      pGeo,
      track(
        new ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: pUniforms,
          vertexShader: /* glsl */ `
            uniform vec3 uCam;
            uniform float uBox;
            uniform float uTime;
            uniform float uFocal;
            attribute float aSeed;
            varying float vAlpha;
            varying float vFog;
            void main() {
              // 크기(지름, m): 대부분 작고 가끔 큰 것
              float diameter = mix(0.02, 0.16, pow(aSeed, 2.2));
              // 상승 속도: 큰 기포일수록 빠름 (실제 약 0.2~0.35 m/s, 연출상 약간 과장)
              float rise = mix(0.35, 1.1, aSeed);
              vec3 p = position;
              p.y += uTime * rise;
              // 지그재그 흔들림 (큰 기포일수록 크게)
              float wob = mix(0.02, 0.12, aSeed);
              p.x += sin(uTime * (3.0 + aSeed * 4.0) + aSeed * 50.0) * wob;
              p.z += cos(uTime * (2.6 + aSeed * 3.0) + aSeed * 23.0) * wob;
              vec3 w = mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;
              vec4 mv = modelViewMatrix * vec4(w, 1.0);
              float dist = max(-mv.z, 0.05);
              gl_Position = projectionMatrix * mv;
              gl_PointSize = clamp(diameter * uFocal / dist, 0.0, 34.0);
              // 화면 정중앙(진행 방향)만 살짝 비움
              vec2 ndc = gl_Position.xy / max(gl_Position.w, 1e-3);
              float center = smoothstep(0.05, 0.3, length(ndc * vec2(1.0, 1.4)));
              // 1px 미만은 서서히 사라지게 (반짝이는 점 노이즈 방지)
              float sub = smoothstep(0.6, 1.6, gl_PointSize);
              vAlpha = smoothstep(uBox * 0.5, uBox * 0.3, dist) * smoothstep(0.15, 0.6, dist) * center * sub;
              vFog = 1.0 - exp(-0.0016 * dist * dist);
            }`,
          fragmentShader: /* glsl */ `
            uniform vec3 uWater;
            varying float vAlpha;
            varying float vFog;
            void main() {
              vec2 uv = gl_PointCoord - 0.5;  // y는 아래로 +
              float d = length(uv) * 2.0;     // 0 중심 ~ 1 가장자리
              if (d > 1.0) discard;
              // 얇은 굴절 테두리 (아래쪽이 조금 더 밝음 — 물속 빛이 위에서 오므로 아래 면에 모임)
              float rim = smoothstep(0.72, 0.95, d) * (1.0 - smoothstep(0.95, 1.0, d));
              rim *= 0.55 + 0.45 * smoothstep(-0.2, 0.5, uv.y * 2.0);
              // 위쪽 초승달 반사광
              vec2 h = uv - vec2(-0.12, -0.2);
              float spec = 1.0 - smoothstep(0.0, 0.16, length(h * vec2(1.0, 1.6)));
              // 안쪽: 아주 약하게 어두운 렌즈
              float lens = (1.0 - d) * 0.08;
              vec3 silver = vec3(0.78, 0.9, 0.96);
              vec3 col = silver * (rim * 0.85 + spec);
              float a = (rim * 0.75 + spec * 0.9 + lens) * vAlpha;
              col = mix(col, uWater * 4.0, vFog);
              gl_FragColor = vec4(col, min(1.0, a * 1.3) * (1.0 - vFog * 0.9));
              #include <colorspace_fragment>
            }`,
        }),
      ),
    );
    particles.frustumCulled = false;
    scene.add(particles);

    // ── 물살 줄기 (속도감) ───────────────────────────────────────
    const STREAKS = 380;
    const SBOX = 44;
    const sPos = new Float32Array(STREAKS * 2 * 3);
    const sEnd = new Float32Array(STREAKS * 2);
    for (let i = 0; i < STREAKS; i++) {
      const x = rand() * SBOX;
      const y = rand() * SBOX;
      const z = rand() * SBOX;
      sPos.set([x, y, z, x, y, z], i * 6);
      sEnd.set([0, 1], i * 2);
    }
    const sGeo = track(new BufferGeometry());
    sGeo.setAttribute("position", new BufferAttribute(sPos, 3));
    sGeo.setAttribute("aEnd", new BufferAttribute(sEnd, 1));
    const sUniforms = { uCam: { value: camera.position }, uVel: { value: new Vector3() }, uBox: { value: SBOX } };
    const streakLines = new LineSegments(
      sGeo,
      track(
        new ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          uniforms: sUniforms,
          vertexShader: /* glsl */ `
            uniform vec3 uCam;
            uniform vec3 uVel;
            uniform float uBox;
            attribute float aEnd;
            varying float vAlpha;
            void main() {
              vec3 w = mod(position - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;
              w -= uVel * 0.11 * aEnd;
              vec4 mv = modelViewMatrix * vec4(w, 1.0);
              float dist = -mv.z;
              float speed = length(uVel);
              vec4 clip = projectionMatrix * mv;
              vec2 ndc = clip.xy / max(clip.w, 1e-3);
              float edge = smoothstep(0.15, 0.7, length(ndc));
              vAlpha = smoothstep(4.0, 20.0, speed) * smoothstep(uBox * 0.5, 4.0, dist) * (1.0 - aEnd * 0.85) * edge;
              gl_Position = projectionMatrix * mv;
            }`,
          fragmentShader: /* glsl */ `
            varying float vAlpha;
            void main() { gl_FragColor = vec4(vec3(0.7, 0.92, 1.0) * vAlpha * 0.45, 1.0); }`,
        }),
      ),
    );
    streakLines.frustumCulled = false;
    scene.add(streakLines);

    // ── 크기 대응 ────────────────────────────────────────────────
    const resize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const fogColor = new Color();
    let lastPos: { x: number; y: number; z: number } | null = null;
    let lastTime = 0;
    tickRef.current = (time: number) => {
      const t = time / 1000;
      const p = race.pos;
      if (lastPos) {
        const dt = Math.max((time - lastTime) / 1000, 1e-3);
        sUniforms.uVel.value.set((p.x - lastPos.x) / dt, (p.y - lastPos.y) / dt, (p.z - lastPos.z) / dt);
      }
      lastPos = { x: p.x, y: p.y, z: p.z };
      lastTime = time;
      camera.position.set(p.x, p.y, p.z);
      viewToQuaternion(viewStore.current, camera.quaternion);
      if (Math.abs(camera.fov - cameraFov.value) > 0.01) {
        camera.fov = cameraFov.value;
        camera.updateProjectionMatrix();
      }

      // 깊을수록 어둡게
      const depthDim = Math.max(0.35, 1 + p.y / 50);
      fogColor.copy(WATER).multiplyScalar(depthDim);
      (scene.fog as FogExp2).color.copy(fogColor);
      (scene.background as Color).copy(fogColor);
      domeUniforms.uDepthDim.value = depthDim;
      // 수면을 통과한 햇빛이 물결 따라 일렁이며 랜덤하게 밝아졌다 어두워짐
      const ripple = 0.75 + 0.18 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1.3) + 0.12 * Math.sin(t * 2.3);
      sun.intensity = 3.2 * depthDim * ripple;
      sun.position.set(0.2 + 0.15 * Math.sin(t * 0.21), 1, 0.35 + 0.15 * Math.cos(t * 0.17));
      pUniforms.uWater.value.copy(fogColor);
      pUniforms.uFocal.value =
        (renderer.domElement.height / 2) / Math.tan(((camera.fov / 2) * Math.PI) / 180);
      timeUniform.value = t;
      dome.position.copy(camera.position);

      // 빛줄기: 플레이어 주변 격자에 반복 배치 + 카메라를 향해 회전, 살짝 기울여 비스듬히
      const span = RAY_CELL * 3;
      for (const r of rays) {
        const rx = p.x + ((((r.ox - p.x) % span) + span) % span) - span / 2;
        const rz = p.z + ((((r.oz - p.z) % span) + span) % span) - span / 2;
        r.mesh.position.set(rx + Math.sin(t * 0.2 + r.phase) * 3, -40, rz);
        // 랜덤하게 켜졌다 꺼지는 빛 (각자 다른 박자, 가끔 강하게 쏟아짐)
        const pulse = Math.max(0, Math.sin(t * r.speed + r.phase) * Math.sin(t * r.speed * 0.43 + r.phase * 2.1));
        r.mat.uniforms.uIntensity.value = 0.25 + pulse * 1.6;
        r.mesh.rotation.set(0, Math.atan2(p.x - rx, p.z - rz), 0.18 + 0.08 * Math.sin(r.phase));
      }

      rocks?.update(camera.position);

      renderer.render(scene, camera);
    };

    return () => {
      disposed = true;
      tickRef.current = null;
      ro.disconnect();
      rocks?.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useRafLoop((_dt, now) => tickRef.current?.(now));

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full"
      aria-hidden
    />
  );
}
