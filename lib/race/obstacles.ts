import { Matrix4, Vector3 } from "three";

/**
 * 바위 충돌 판정.
 * 배경(rocks.ts)이 바위를 배치하면서 여기에 등록하고, 레이스 시뮬레이션(raceStore)이 매 프레임 조회한다.
 * 바위마다 "로컬 좌표의 상자(OBB)"로 근사한다. 스캔 바위는 울퉁불퉁하므로 실제 크기보다 조금 작게 잡는다.
 */

interface Obstacle {
  matrix: Matrix4;
  inverse: Matrix4;
  min: Vector3; // 로컬 상자
  max: Vector3;
  center: Vector3; // 월드 중심 (빠른 거리 거르기용)
  radius: number; // 월드 반경
  scale: number; // 로컬 1 = 월드 scale m
}

const obstacles: Obstacle[] = [];
const local = new Vector3();

export const obstacleField = {
  clear() {
    obstacles.length = 0;
  },

  /** @param shrink 로컬 상자를 얼마나 줄일지 (0.8 = 80%) */
  add(matrix: Matrix4, boxMin: Vector3, boxMax: Vector3, scale: number, shrink = 0.8) {
    const c = boxMin.clone().add(boxMax).multiplyScalar(0.5);
    const half = boxMax.clone().sub(boxMin).multiplyScalar(0.5 * shrink);
    const min = c.clone().sub(half);
    const max = c.clone().add(half);
    const center = c.clone().applyMatrix4(matrix);
    obstacles.push({
      matrix: matrix.clone(),
      inverse: matrix.clone().invert(),
      min,
      max,
      center,
      radius: half.length() * scale,
      scale,
    });
  },

  get count() {
    return obstacles.length;
  },

  /**
   * pos를 바위 밖으로 밀어낸다(제자리 수정). 반경 r(m)의 구로 본다.
   * @returns hit: 이번에 부딪혔는지, nearest: 가장 가까운 바위 표면까지 거리(m, 경고용)
   */
  resolve(pos: { x: number; y: number; z: number }, r: number): { hit: boolean; nearest: number } {
    let hit = false;
    let nearest = Infinity;
    for (const o of obstacles) {
      const dx = pos.x - o.center.x;
      const dy = pos.y - o.center.y;
      const dz = pos.z - o.center.z;
      const reach = o.radius + r + 8;
      if (dx * dx + dy * dy + dz * dz > reach * reach) continue;

      local.set(pos.x, pos.y, pos.z).applyMatrix4(o.inverse);
      const rl = r / o.scale;
      // 상자 바깥까지의 거리(로컬) → 경고용 근접 거리
      const ox = Math.max(o.min.x - local.x, 0, local.x - o.max.x);
      const oy = Math.max(o.min.y - local.y, 0, local.y - o.max.y);
      const oz = Math.max(o.min.z - local.z, 0, local.z - o.max.z);
      nearest = Math.min(nearest, Math.hypot(ox, oy, oz) * o.scale - r);

      const inside =
        local.x > o.min.x - rl && local.x < o.max.x + rl &&
        local.y > o.min.y - rl && local.y < o.max.y + rl &&
        local.z > o.min.z - rl && local.z < o.max.z + rl;
      if (!inside) continue;

      // 가장 얕게 파고든 면 쪽으로 밀어낸다
      const pen = [
        { d: local.x - (o.min.x - rl), axis: 0, to: o.min.x - rl },
        { d: o.max.x + rl - local.x, axis: 0, to: o.max.x + rl },
        { d: local.y - (o.min.y - rl), axis: 1, to: o.min.y - rl },
        { d: o.max.y + rl - local.y, axis: 1, to: o.max.y + rl },
        { d: local.z - (o.min.z - rl), axis: 2, to: o.min.z - rl },
        { d: o.max.z + rl - local.z, axis: 2, to: o.max.z + rl },
      ].reduce((a, b) => (b.d < a.d ? b : a));
      local.setComponent(pen.axis, pen.to);
      local.applyMatrix4(o.matrix);
      pos.x = local.x;
      pos.y = local.y;
      pos.z = local.z;
      hit = true;
      nearest = 0;
    }
    return { hit, nearest };
  },
};
