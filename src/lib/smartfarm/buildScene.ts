// 기준정보 → 스마트팜 본체 Three.js Group (렌더러·DOM 의존 없음, 테스트 가능).
// 좌표: 원점 = 바닥 중심, x = 가로, y = 위, z = 깊이(+z 앞면 · 로봇 쪽, -z 뒷면 · 재배 파이프 쪽). 단위 m.
// 메시마다 userData.nodeId = 기준정보 계층 노드 id. 주변 공간(방·벽·바닥)은 만들지 않는다.
// ponytail: 부품마다 일반 Mesh + 개별 material (~200개). 60 FPS 밑으로 떨어지면 반복 부품만 InstancedMesh 로.
import * as THREE from "three";
import type {ConnectionKind, SmartFarmConfig} from "@/types/smartfarm";
import {flattenNodes} from "./defaultConfig";

export const ZONE_EXPLODE_DIR: Record<string, [number, number, number]> = {
    grow: [0, 0.5, -1],
    nutrient: [1, 0, -0.6],
    robot: [0, 0, 1],
    hvac: [0, 1, 0],
    electrical: [-1, 0, 0],
};

export const CONNECTION_COLORS: Record<ConnectionKind, number> = {
    fluid: 0x0ea5e9,
    air: 0x22c55e,
    power: 0xf59e0b,
    signal: 0xa855f7,
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rad = THREE.MathUtils.degToRad;

function mesh(id: string, geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, name = id) {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color, roughness: 0.6, metalness: 0.15}));
    m.position.set(x, y, z);
    m.name = name;
    m.userData.nodeId = id;
    return m;
}

const box = (id: string, w: number, h: number, d: number, color: number, x: number, y: number, z: number, name?: string) =>
    mesh(id, new THREE.BoxGeometry(w, h, d), color, x, y, z, name);

/** 축 방향 원기둥 (기본 y축) */
function cyl(id: string, r: number, len: number, color: number, axis: "x" | "y" | "z", x: number, y: number, z: number, name?: string) {
    const m = mesh(id, new THREE.CylinderGeometry(r, r, len, 20), color, x, y, z, name);
    if (axis === "x") m.rotation.z = Math.PI / 2;
    if (axis === "z") m.rotation.x = Math.PI / 2;
    return m;
}

function zoneGroup(id: string) {
    const g = new THREE.Group();
    g.name = id;
    g.userData.zoneId = id;
    return g;
}

/** 재배단 높이 목록 (바닥 0.7m ~ 천장 아래 0.4m 균등) */
export function tierHeights(tiers: number, height: number): number[] {
    const n = Math.max(1, Math.round(tiers));
    const lo = 0.7, hi = height - 0.4;
    return Array.from({length: n}, (_, i) => (n === 1 ? (lo + hi) / 2 : lo + (i * (hi - lo)) / (n - 1)));
}

export function buildScene(config: SmartFarmConfig): THREE.Group {
    const p = config.params;
    const W = p.width, D = p.depth, H = p.height;
    const hw = W / 2, hd = D / 2;
    const body = new THREE.Group();
    body.name = "smartfarm-body";

    // 프레임 (선만, 선택 대상 아님)
    const frame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(W, H, D)),
        new THREE.LineBasicMaterial({color: 0x64748b}),
    );
    frame.position.y = H / 2;
    frame.name = "frame";
    body.add(frame);

    // 1. 재배 구역
    const grow = zoneGroup("grow");
    const pipeZ = -hd + 0.25;
    const pipeLen = W - 0.25;
    const ports = Math.max(1, Math.round(p.portsPerTier));
    tierHeights(p.tiers, H).forEach((y) => {
        grow.add(cyl("grow-pipes", 0.05, pipeLen, 0xf8fafc, "x", 0, y, pipeZ, "pipe"));
        for (let j = 0; j < ports; j++) {
            const x = -pipeLen / 2 + ((j + 0.5) * pipeLen) / ports;
            grow.add(cyl("grow-pipes", 0.028, 0.05, 0x16a34a, "y", x, y + 0.06, pipeZ, "port"));
        }
        grow.add(box("grow-led", W - 0.3, 0.02, 0.06, 0xfef08a, 0, y + 0.22, pipeZ));
    });
    body.add(grow);

    // 2. 양액·여과 구역 (뒷면 하단)
    const nutrient = zoneGroup("nutrient");
    const tankX = Math.min(0.45, hw - 0.25);
    (["tank-return", "tank-buffer", "tank-supply"] as const).forEach((id, i) =>
        nutrient.add(box(id, 0.36, 0.4, 0.36, [0x0369a1, 0x0284c7, 0x0ea5e9][i], (i - 1) * tankX, 0.2, -hd + 0.25)));
    nutrient.add(cyl("filter", 0.06, 0.3, 0x94a3b8, "y", hw - 0.15, 0.2, -hd + 0.6));
    nutrient.add(box("pump", 0.15, 0.12, 0.15, 0x334155, hw - 0.15, 0.08, -hd + 0.85));
    tierHeights(p.tiers, H).forEach((y) => {
        for (let j = 0; j < 4; j++) {
            const noz = mesh("nozzles", new THREE.ConeGeometry(0.02, 0.05, 12), 0x475569, -pipeLen / 2 + ((j + 0.5) * pipeLen) / 4, y - 0.09, pipeZ, "nozzle");
            noz.rotation.x = Math.PI; // 아래로 분사
            nutrient.add(noz);
        }
    });
    body.add(nutrient);

    // 3. 로봇·수확 구역 (앞면)
    const robot = zoneGroup("robot");
    const railZ = hd - 0.15;
    const railBottom = 0.55, railTop = H - 0.12;
    robot.add(box("gantry-x", W - 0.1, 0.04, 0.06, 0x71717a, 0, railTop, railZ, "rail-top"));
    robot.add(box("gantry-x", W - 0.1, 0.04, 0.06, 0x71717a, 0, railBottom, railZ, "rail-bottom"));
    const gx = clamp(p.gantryX, -hw + 0.15, hw - 0.15);
    const gz = clamp(p.gantryZ, railBottom + 0.15, railTop - 0.15);
    robot.add(box("gantry-z", 0.08, railTop - railBottom, 0.08, 0x52525b, gx, (railTop + railBottom) / 2, railZ, "column"));
    robot.add(box("gantry-z", 0.22, 0.16, 0.12, 0x3f3f46, gx, gz, railZ - 0.1, "carriage"));

    // AR4: 캐리지에서 뒤(-z, 파이프 쪽)로 뻗는 6관절 체인. 로컬 +y 가 팔 방향.
    const [j1, j2, j3, j4, j5, j6] = p.armJoints.map(rad);
    const armRoot = new THREE.Group();
    armRoot.position.set(gx, gz, railZ - 0.16);
    armRoot.rotation.x = -Math.PI / 2;
    const joint = (parent: THREE.Object3D, y: number, axis: "y" | "z", angle: number) => {
        const g = new THREE.Group();
        g.position.y = y;
        g.rotation[axis] = angle;
        parent.add(g);
        return g;
    };
    const g1 = joint(armRoot, 0, "y", j1);
    g1.add(cyl("ar4", 0.06, 0.08, 0xf97316, "y", 0, 0.04, 0, "ar4-base"));
    const g2 = joint(g1, 0.08, "z", j2);
    g2.add(cyl("ar4", 0.035, 0.26, 0xfb923c, "y", 0, 0.13, 0, "ar4-link1"));
    const g3 = joint(g2, 0.26, "z", j3);
    g3.add(cyl("ar4", 0.03, 0.22, 0xfb923c, "y", 0, 0.11, 0, "ar4-link2"));
    const g4 = joint(g3, 0.22, "y", j4);
    const g5 = joint(g4, 0, "z", j5);
    g5.add(cyl("ar4", 0.025, 0.08, 0xf97316, "y", 0, 0.04, 0, "ar4-wrist"));
    const g6 = joint(g5, 0.08, "y", j6);
    g6.add(box("ar4", 0.06, 0.04, 0.03, 0x27272a, 0, 0.02, 0, "ar4-tool"));
    g6.add(box("wrist-cam", 0.03, 0.03, 0.03, 0x0f172a, 0.04, 0.01, 0));
    robot.add(armRoot);

    const carrier = box("buffer-carrier", 0.22, 0.04, 0.12, 0xa1a1aa, gx + 0.2, gz - 0.12, railZ - 0.12);
    robot.add(carrier);
    for (let i = 0; i < 4; i++) robot.add(cyl("buffer-carrier", 0.02, 0.04, 0x22c55e, "y", gx + 0.2 - 0.075 + i * 0.05, gz - 0.08, railZ - 0.12, "buffer-port"));
    robot.add(box("atc-dock", 0.25, 0.3, 0.15, 0x6b7280, hw - 0.2, 0.75, hd - 0.4));
    for (let i = 0; i < 2; i++) robot.add(box("atc-dock", 0.07, 0.06, 0.07, 0x1f2937, hw - 0.26 + i * 0.12, 0.93, hd - 0.4, "atc-slot"));
    robot.add(box("harvest-bin", 0.5, 0.3, 0.35, 0x854d0e, 0, 0.15, hd - 0.3));
    robot.add(box("harvest-bin", 0.04, 0.03, 0.03, 0xdc2626, 0.22, 0.32, hd - 0.3, "full-sensor"));
    body.add(robot);

    // 4. 공조·환기 구역
    const hvac = zoneGroup("hvac");
    [-1, 1].forEach((s) => hvac.add(cyl("exhaust-fans", 0.1, 0.05, 0x0f766e, "y", s * Math.min(0.4, hw - 0.15), H - 0.03, -0.1)));
    hvac.add(cyl("circ-fan", 0.09, 0.05, 0x14b8a6, "x", -hw + 0.04, H - 0.6, 0));
    hvac.add(box("dehumidifier", 0.25, 0.35, 0.2, 0xe2e8f0, -hw + 0.17, 0.18, 0.1));
    ([[hw - 0.02, 1.0, 0], [-hw + 0.02, 1.5, -0.3], [0, H - 0.3, -hd + 0.04]] as const).forEach(([x, y, z]) =>
        hvac.add(mesh("env-sensors", new THREE.SphereGeometry(0.025, 12, 12), 0x10b981, x, y, z)));
    body.add(hvac);

    // 5. 전장·제어 구역 (왼쪽 벽 바깥 격리 전장함)
    const electrical = zoneGroup("electrical");
    const cabX = -hw - 0.14;
    electrical.add(box("cabinet", 0.25, 0.6, 0.4, 0xcbd5e1, cabX, 0.5, 0));
    const face = cabX - 0.13;
    electrical.add(box("esp32", 0.01, 0.05, 0.08, 0x1d4ed8, face, 0.68, -0.1));
    electrical.add(box("pi5", 0.01, 0.06, 0.09, 0x16a34a, face, 0.68, 0.06));
    electrical.add(box("smps", 0.01, 0.1, 0.18, 0x475569, face, 0.5, 0));
    electrical.add(box("drivers", 0.01, 0.08, 0.14, 0x111827, face, 0.33, 0));
    electrical.add(cyl("estop", 0.03, 0.03, 0xdc2626, "x", face - 0.01, 0.9, 0.12));
    body.add(electrical);

    return body;
}

/** body 안 메시를 노드 id(자기 + 조상 전부)로 찾는 표. 트리에서 구역·컴포넌트를 고르면 하위 메시 전체가 대상 */
export function meshesByNode(body: THREE.Object3D, config: SmartFarmConfig): Map<string, THREE.Mesh[]> {
    const parentOf = new Map(flattenNodes(config.zones).map(({node, parentId}) => [node.id, parentId]));
    const map = new Map<string, THREE.Mesh[]>();
    body.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || !o.userData.nodeId) return;
        for (let id: string | undefined = o.userData.nodeId; id; id = parentOf.get(id)) {
            if (!map.has(id)) map.set(id, []);
            map.get(id)!.push(o);
        }
    });
    return map;
}

/** 연결선: 양 끝 노드 메시 묶음의 중심끼리 직선. 분해 보기로 구역이 움직이면 다시 만든다 */
export function buildConnections(body: THREE.Object3D, config: SmartFarmConfig): THREE.Group {
    body.updateMatrixWorld(true);
    const byNode = meshesByNode(body, config);
    const center = (id: string) => {
        const meshes = byNode.get(id);
        if (!meshes) return null;
        const b = new THREE.Box3();
        meshes.forEach((m) => b.expandByObject(m));
        return b.getCenter(new THREE.Vector3());
    };
    const group = new THREE.Group();
    group.name = "connections";
    config.connections.forEach((c) => {
        const a = center(c.from), b = center(c.to);
        if (!a || !b) return;
        const line = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([a, b]),
            new THREE.LineBasicMaterial({color: CONNECTION_COLORS[c.kind], depthTest: false}),
        );
        line.renderOrder = 10; // 본체에 가려지지 않게
        line.userData = {connectionId: c.id, kind: c.kind};
        group.add(line);
    });
    return group;
}

/** 클릭 결과: 맞은 객체에서 부모로 올라가며 처음 만나는 nodeId */
export function nodeIdOf(obj: THREE.Object3D | null): string | null {
    for (let o = obj; o; o = o.parent) if (o.userData.nodeId) return o.userData.nodeId as string;
    return null;
}

/** Group 이하 geometry·material 해제 */
export function disposeTree(obj: THREE.Object3D) {
    obj.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Line) {
            o.geometry.dispose();
            (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
        }
    });
}
