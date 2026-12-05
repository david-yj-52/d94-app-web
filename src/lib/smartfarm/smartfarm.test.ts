import * as THREE from "three";
import {describe, expect, it} from "vitest";
import {buildConnections, buildScene, meshesByNode, nodeIdOf, tierHeights} from "./buildScene";
import {DEFAULT_CONFIG, flattenNodes} from "./defaultConfig";
import type {SmartFarmConfig} from "@/types/smartfarm";

const withParams = (patch: Partial<SmartFarmConfig["params"]>): SmartFarmConfig =>
    ({...DEFAULT_CONFIG, params: {...DEFAULT_CONFIG.params, ...patch}});

const named = (body: THREE.Object3D, name: string) => {
    const out: THREE.Object3D[] = [];
    body.traverse((o) => o.name === name && out.push(o));
    return out;
};

describe("defaultConfig", () => {
    const ids = flattenNodes(DEFAULT_CONFIG.zones).map(({node}) => node.id);

    it("노드 id 가 중복되지 않는다", () => {
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("연결 양 끝은 존재하는 노드다", () => {
        DEFAULT_CONFIG.connections.forEach((c) => {
            expect(ids).toContain(c.from);
            expect(ids).toContain(c.to);
        });
    });

    it("구역 5개", () => {
        expect(DEFAULT_CONFIG.zones.map((z) => z.id)).toEqual(["grow", "nutrient", "robot", "hvac", "electrical"]);
    });
});

describe("buildScene", () => {
    it("모든 메시의 nodeId 는 기준정보 노드다", () => {
        const ids = new Set(flattenNodes(DEFAULT_CONFIG.zones).map(({node}) => node.id));
        buildScene(DEFAULT_CONFIG).traverse((o) => {
            if (o instanceof THREE.Mesh) expect(ids.has(o.userData.nodeId)).toBe(true);
        });
    });

    it("말단 노드는 모두 메시가 있다", () => {
        const byNode = meshesByNode(buildScene(DEFAULT_CONFIG), DEFAULT_CONFIG);
        flattenNodes(DEFAULT_CONFIG.zones).forEach(({node}) => expect(byNode.get(node.id)?.length, node.id).toBeGreaterThan(0));
    });

    it("단 수 · 단당 포트 수대로 파이프 · 포트가 생긴다", () => {
        const body = buildScene(withParams({tiers: 6, portsPerTier: 5}));
        expect(named(body, "pipe")).toHaveLength(6);
        expect(named(body, "port")).toHaveLength(30);
        expect(named(body, "nozzle")).toHaveLength(24);
    });

    it("재배단은 바닥 0.7m 부터 천장 0.4m 아래까지 균등", () => {
        tierHeights(4, 2.1).forEach((y, i) => expect(y).toBeCloseTo([0.7, 1.0333, 1.3667, 1.7][i], 3));
        expect(tierHeights(1, 2.1)[0]).toBeCloseTo(1.2);
    });

    it("갠트리 위치는 레일 범위로 제한된다", () => {
        const body = buildScene(withParams({gantryX: 99, gantryZ: -5}));
        const [carriage] = named(body, "carriage");
        expect(carriage.position.x).toBeCloseTo(DEFAULT_CONFIG.params.width / 2 - 0.15);
        expect(carriage.position.y).toBeCloseTo(0.7);
    });

    it("부스 치수가 프레임 크기에 반영된다", () => {
        const [frame] = named(buildScene(withParams({width: 2, height: 2.4, depth: 1.2})), "frame");
        const size = new THREE.Box3().setFromObject(frame).getSize(new THREE.Vector3());
        expect([size.x, size.y, size.z].map((v) => +v.toFixed(3))).toEqual([2, 2.4, 1.2]);
    });

    it("하위 Group 안 메시도 부모를 따라 nodeId 를 찾는다", () => {
        const body = buildScene(DEFAULT_CONFIG);
        const [link] = named(body, "ar4-link1");
        expect(nodeIdOf(link)).toBe("ar4");
        expect(nodeIdOf(new THREE.Object3D())).toBeNull();
    });

    it("연결선은 기준정보 연결 수만큼", () => {
        const lines = buildConnections(buildScene(DEFAULT_CONFIG), DEFAULT_CONFIG);
        expect(lines.children).toHaveLength(DEFAULT_CONFIG.connections.length);
    });
});
