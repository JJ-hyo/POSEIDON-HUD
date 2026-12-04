import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Sphere,
  Vector3,
  type Material,
  type Scene,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptSimplifier } from "meshoptimizer";
import { coursePoints, isGate, seabedHeight } from "@/lib/race/course";
import { obstacleField } from "@/lib/race/obstacles";

/**
 * 실사 스캔 바위(Poly Haven, CC0)로 코스를 따라 수중 협곡·동굴을 만든다.
 *
 * 사실감 원칙
 * - 모델을 원래 크기의 최대 약 3배까지만 키운다. 작은 돌을 수십 배 키우면 텍스처가 늘어나
 *   "구겨진 종이"처럼 보이므로, 벽은 원래 큰 암벽(cliff 8m, rock_face 5m)으로만 만든다.
 * - 축별로 늘이지 않고 균일하게 스케일한다.
 *
 * 구성
 * - 벽: 통로 양옆에 해저부터 머리 위까지 쌓고, 바깥에 한 겹 더 둘러 틈으로 빈 공간이 보이지 않게.
 * - 천장: 깊은 구간(CP3→CP4→CP5)에서 머리 위를 덮어 동굴처럼. 틈으로 빛이 든다.
 * - 바닥: 큰 돌·잔돌을 흩어 근경 시차를 만든다.
 *
 * 성능: 로드 시 meshoptimizer로 폴리곤을 줄이고, 코스를 일정 길이(CHUNK_STEPS) 단위로 나눠
 * 구간×모델마다 InstancedMesh 하나로 그린다(그리기 호출 최소화). 카메라에서 먼 구간은 통째로 숨긴다.
 * 충돌용 상자는 lib/race/obstacles.ts에 등록한다.
 */

const BASE = "/models/rocks";
type ModelKey = "cliff" | "face1" | "face2" | "stone1" | "stone2";

/** 모델별 경로, 원래 크기(가장 긴 변, m), 폴리곤 유지 비율 */
const MODELS: Record<ModelKey, { url: string; realSize: number; keep: number }> = {
  cliff: { url: `${BASE}/namaqualand_cliff_01/namaqualand_cliff_01.gltf`, realSize: 8.28, keep: 0.05 },
  face1: { url: `${BASE}/rock_face_01/rock_face_01.gltf`, realSize: 4.95, keep: 0.22 },
  face2: { url: `${BASE}/rock_face_02/rock_face_02.gltf`, realSize: 2.71, keep: 0.15 },
  stone1: { url: `${BASE}/rock_07/rock_07.gltf`, realSize: 0.32, keep: 0.12 },
  stone2: { url: `${BASE}/rock_09/rock_09.gltf`, realSize: 0.14, keep: 0.15 },
};

interface Proto {
  geometry: BufferGeometry;
  material: Material;
  box: Box3; // 정규화된 로컬 상자 (가장 긴 변 = 1)
}

/** 통로 반폭(m) — raceStore의 CORRIDOR_HALF_WIDTH보다 약간 넓게 */
const PASSAGE = 13;
const STEP = 16;
/** 통로 안 장애물(큰 돌) 배치 비율 */
const OBSTACLE_DENSITY = 0.8;
/** 몇 STEP을 하나의 그리기 묶음(chunk)으로 할지 */
const CHUNK_STEPS = 4;
/** 동굴 천장을 덮을 구간(구간 i = 노드(i-1) → 노드(i)) */
const CAVE_SEGMENTS = new Set([10, 11]); // G3 → W7 → W8 (가장 깊은 구간)
/** 이 거리 밖의 바위는 그리지 않음 (안개로 어차피 안 보임) */
export const ROCK_CULL_DISTANCE = 120;

export interface RockField {
  update(camera: Vector3): void;
  dispose(): void;
}

export async function buildRockField(
  scene: Scene,
  causticPatch: (m: MeshStandardMaterial) => void,
): Promise<RockField> {
  await MeshoptSimplifier.ready;
  const loader = new GLTFLoader();
  const protos = {} as Record<ModelKey, Proto>;

  await Promise.all(
    (Object.keys(MODELS) as ModelKey[]).map(async (key) => {
      const gltf = await loader.loadAsync(MODELS[key].url);
      let found: Mesh | null = null;
      gltf.scene.traverse((o) => {
        if (!found && (o as Mesh).isMesh) found = o as Mesh;
      });
      if (!found) throw new Error(`no mesh in ${key}`);
      const mesh = found as Mesh;

      const geometry = simplify(mesh.geometry.clone(), MODELS[key].keep);
      geometry.applyMatrix4(mesh.matrixWorld);
      // 가장 긴 변 = 1, 바닥 중심이 원점
      const box = new Box3().setFromBufferAttribute(geometry.getAttribute("position") as BufferAttribute);
      const size = box.getSize(new Vector3());
      const center = box.getCenter(new Vector3());
      geometry.translate(-center.x, -box.min.y, -center.z);
      const s = 1 / Math.max(size.x, size.y, size.z);
      geometry.scale(s, s, s);
      geometry.computeBoundingSphere();
      geometry.computeBoundingBox();

      const material = (mesh.material as MeshStandardMaterial).clone();
      material.envMapIntensity = 0;
      // 스캔의 ARM 텍스처(R=AO)로 틈새 그림자를 살려 입체감을 높인다
      if (material.roughnessMap && !material.aoMap) {
        material.aoMap = material.roughnessMap;
        material.aoMapIntensity = 1;
      }
      material.normalScale?.set(1.4, 1.4);
      causticPatch(material);
      protos[key] = { geometry, material, box: geometry.boundingBox!.clone() };
    }),
  );

  let seed = 1337;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  obstacleField.clear();
  // chunk별 · 모델별 배치 행렬
  const chunks: Map<ModelKey, Matrix4[]>[] = [];
  let stepCounter = 0;
  const dummy = new Object3D();

  /**
   * @param factor 원래 크기 대비 배율 (사실감을 위해 ~3배 이하)
   * @param collide 충돌 상자 등록 여부
   */
  const add = (key: ModelKey, x: number, y: number, z: number, factor: number, opts: { flip?: boolean; collide?: boolean } = {}) => {
    const p = protos[key];
    const size = MODELS[key].realSize * factor;
    dummy.scale.setScalar(size);
    const tilt = opts.flip ? 0.12 : 0.3;
    dummy.rotation.set((rand() - 0.5) * tilt + (opts.flip ? Math.PI : 0), rand() * Math.PI * 2, (rand() - 0.5) * tilt);
    // 뒤집은 천장은 아래로 자라므로, 가장 낮은 면이 y에 오도록 높이만큼 올린다
    const height = (p.box.max.y - p.box.min.y) * size;
    dummy.position.set(x, opts.flip ? y + height + 1.5 : y, z);
    dummy.updateMatrix();
    const ci = Math.floor(stepCounter / CHUNK_STEPS);
    if (!chunks[ci]) chunks[ci] = new Map();
    const list = chunks[ci].get(key) ?? [];
    list.push(dummy.matrix.clone());
    chunks[ci].set(key, list);
    if (opts.collide !== false) obstacleField.add(dummy.matrix, p.box.min, p.box.max, size, 0.78);
    return height;
  };

  for (let i = 1; i < coursePoints.length; i++) {
    const a = coursePoints[i - 1];
    const b = coursePoints[i];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const dx = (b.x - a.x) / len;
    const dz = (b.z - a.z) / len;
    const nx = -dz;
    const nz = dx;
    const cave = CAVE_SEGMENTS.has(i);

    for (let d = 0; d < len; d += STEP, stepCounter++) {
      const k = d / len;
      const cx = a.x + (b.x - a.x) * k;
      const cz = a.z + (b.z - a.z) * k;
      const cy = a.y + (b.y - a.y) * k; // 플레이어가 지나갈 높이

      for (const side of [-1, 1]) {
        // 1) 벽 두 겹: 안쪽(충돌) + 바깥쪽(틈 메우기). 해저부터 통로 위 +12m까지 쌓는다
        for (const row of [0, 1]) {
          // 벽은 넓은 면을 가진 큰 암벽(cliff)으로만 쌓는다 — 작은 바위를 쌓으면 기둥처럼 보임.
          // 바닥 쪽에만 가끔 rock_face를 섞어 밑동을 자연스럽게
          const useCliff = row === 1 || rand() < 0.85;
          const key: ModelKey = useCliff ? "cliff" : "face1";
          const factor = useCliff ? 2.1 + rand() * 0.7 : 2.2 + rand() * 0.8;
          const size = MODELS[key].realSize * factor;
          const lat = side * (PASSAGE + size * 0.35 + row * size * 0.6 + rand() * 3);
          const along = (rand() - 0.5) * STEP * 0.6;
          const x = cx + nx * lat + dx * along;
          const z = cz + nz * lat + dz * along;
          // 급커브에서 다른 구간 통로를 막지 않도록
          if (distToCourse(x, z) < PASSAGE + size * 0.4) continue;
          let y = seabedHeight(x, z) - 1.5;
          const top = cy + 10 + rand() * 6;
          let guard = 0;
          let piece: ModelKey = key;
          while (y < top && guard++ < 4) {
            const h = add(piece, x + (rand() - 0.5) * 2, y, z + (rand() - 0.5) * 2, factor * (0.9 + rand() * 0.2), {
              collide: row === 0,
            });
            y += h * 0.8;
            piece = "cliff"; // 위로 쌓는 부분은 항상 암벽
          }
        }
      }

      // 2) 동굴 천장
      if (cave && rand() < 0.75) {
        add("cliff", cx + (rand() - 0.5) * 8, cy + 8 + rand() * 3, cz + (rand() - 0.5) * 8, 2.4 + rand() * 0.8, {
          flip: true,
        });
      }

      // 3) 바닥: 큰 돌(face2, 2~6m) + 잔돌
      const boulders = 1 + Math.floor(rand() * 3);
      for (let s = 0; s < boulders; s++) {
        if (rand() > OBSTACLE_DENSITY) continue; // 장애물 80%만 배치
        const lat = (rand() - 0.5) * PASSAGE * 2;
        const x = cx + nx * lat + dx * (rand() - 0.5) * STEP;
        const z = cz + nz * lat + dz * (rand() - 0.5) * STEP;
        // 레이싱 라인(중심 ±7m)과 게이트 주변 25m는 비워 둔다 → 정면으로 직진만 해도 길을 막지 않음
        if (distToCourse(x, z) < 7 || nearGate(x, z, 25)) continue;
        add("face2", x, seabedHeight(x, z) - 0.6, z, 0.8 + rand() * 1.4);
      }
      const pebbles = 4 + Math.floor(rand() * 5);
      for (let s = 0; s < pebbles; s++) {
        const lat = (rand() - 0.5) * PASSAGE * 2.2;
        const x = cx + nx * lat + dx * (rand() - 0.5) * STEP;
        const z = cz + nz * lat + dz * (rand() - 0.5) * STEP;
        const key: ModelKey = rand() < 0.5 ? "stone1" : "stone2";
        add(key, x, seabedHeight(x, z) - 0.1, z, key === "stone1" ? 2 + rand() * 3 : 3 + rand() * 4, { collide: false });
      }
    }
  }

  // 묶음별 InstancedMesh 생성
  const groups: { meshes: InstancedMesh[]; sphere: Sphere }[] = [];
  for (const chunk of chunks) {
    if (!chunk) continue;
    const meshes: InstancedMesh[] = [];
    const sphere = new Sphere();
    let first = true;
    for (const [key, mats] of chunk) {
      const p = protos[key];
      const im = new InstancedMesh(p.geometry, p.material, mats.length);
      mats.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      if (im.boundingSphere) {
        if (first) sphere.copy(im.boundingSphere);
        else sphere.union(im.boundingSphere);
        first = false;
      }
      scene.add(im);
      meshes.push(im);
    }
    groups.push({ meshes, sphere });
  }

  return {
    update(cam) {
      for (const g of groups) {
        const visible = g.sphere.distanceToPoint(cam) < ROCK_CULL_DISTANCE;
        for (const m of g.meshes) m.visible = visible;
      }
    },
    dispose() {
      obstacleField.clear();
      for (const g of groups) for (const m of g.meshes) {
        scene.remove(m);
        m.dispose();
      }
      for (const p of Object.values(protos)) {
        p.geometry.dispose();
        p.material.dispose();
      }
    },
  };
}

/** meshoptimizer로 삼각형 수를 keep 비율로 줄인다 (정점/UV/노멀은 그대로, 인덱스만 교체) */
function simplify(geometry: BufferGeometry, keep: number): BufferGeometry {
  const posAttr = geometry.getAttribute("position") as BufferAttribute;
  if (!geometry.index || !(posAttr.array instanceof Float32Array) || posAttr.itemSize !== 3) return geometry;
  const indices = new Uint32Array(geometry.index.array);
  const target = Math.max(3, Math.floor((indices.length * keep) / 3) * 3);
  const [simplified] = MeshoptSimplifier.simplify(indices, posAttr.array, 3, target, 1);
  geometry.setIndex(new BufferAttribute(simplified, 1));
  return geometry;
}

/** 게이트(링) 근처인지 */
function nearGate(x: number, z: number, r: number): boolean {
  return coursePoints.some((p, i) => isGate[i] && Math.hypot(x - p.x, z - p.z) < r);
}

/** 점(x,z)에서 코스 중심선(모든 구간)까지의 수평 거리 */
function distToCourse(x: number, z: number): number {
  let best = Infinity;
  for (let i = 1; i < coursePoints.length; i++) {
    const a = coursePoints[i - 1];
    const b = coursePoints[i];
    const vx = b.x - a.x;
    const vz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1)));
    best = Math.min(best, Math.hypot(x - (a.x + vx * t), z - (a.z + vz * t)));
  }
  return best;
}
