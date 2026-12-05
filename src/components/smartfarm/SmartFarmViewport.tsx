"use client";

import {useEffect, useRef, useState} from "react";
import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {buildConnections, buildScene, disposeTree, meshesByNode, nodeIdOf, ZONE_EXPLODE_DIR} from "@/lib/smartfarm/buildScene";
import type {ConnectionKind, SmartFarmConfig} from "@/types/smartfarm";

export type CameraPreset = "all" | "front" | "side" | "top" | "robot";

interface Props {
    config: SmartFarmConfig;
    selectedId: string | null;
    onSelect: (id: string | null) => void;
    ghost: boolean;
    /** 분해 정도 0~1 (구역이 최대 0.6m 벌어짐) */
    explode: number;
    visibleKinds: ConnectionKind[];
    /** 같은 프리셋을 다시 눌러도 적용되도록 n 을 올려서 넘긴다 */
    view: { preset: CameraPreset; n: number };
}

interface Three {
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    body: THREE.Group | null;
    lines: THREE.Group | null;
    byNode: Map<string, THREE.Mesh[]>;
    builtFrom: SmartFarmConfig | null;
}

const SELECT_COLOR = 0x2563eb;

/** 스마트팜 본체 3D 뷰포트. 기준정보가 바뀌면 본체 Group 만 다시 만들고, renderer·camera·controls 는 유지한다 */
export default function SmartFarmViewport({config, selectedId, onSelect, ghost, explode, visibleKinds, view}: Props) {
    const hostRef = useRef<HTMLDivElement>(null);
    const t = useRef<Three | null>(null);
    const onSelectRef = useRef(onSelect);
    onSelectRef.current = onSelect;
    const [stats, setStats] = useState({fps: 0, calls: 0});

    // 1. renderer · scene · camera · controls (마운트 1회)
    useEffect(() => {
        const host = hostRef.current!;
        const renderer = new THREE.WebGLRenderer({antialias: true});
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        host.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0xf1f5f9);
        const grid = new THREE.GridHelper(4, 20, 0x94a3b8, 0xcbd5e1);
        scene.add(grid);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.6));
        const sun = new THREE.DirectionalLight(0xffffff, 1.4);
        sun.position.set(3, 5, 4);
        scene.add(sun);

        const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 50);
        camera.position.set(2.6, 2.2, 2.8);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.set(0, 1, 0);
        controls.enableDamping = true;

        t.current = {renderer, scene, camera, controls, body: null, lines: null, byNode: new Map(), builtFrom: null};

        const resize = () => {
            const {clientWidth: w, clientHeight: h} = host;
            if (!w || !h) return;
            renderer.setSize(w, h);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        };
        const ro = new ResizeObserver(resize);
        ro.observe(host);
        resize();

        // 클릭 선택 (드래그로 회전한 것은 무시)
        const raycaster = new THREE.Raycaster();
        let down = {x: 0, y: 0};
        const onDown = (e: PointerEvent) => (down = {x: e.clientX, y: e.clientY});
        const onUp = (e: PointerEvent) => {
            if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4 || !t.current?.body) return;
            const r = renderer.domElement.getBoundingClientRect();
            raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
            const hit = raycaster.intersectObject(t.current.body, true).find((i) => i.object instanceof THREE.Mesh);
            onSelectRef.current(hit ? nodeIdOf(hit.object) : null);
        };
        renderer.domElement.addEventListener("pointerdown", onDown);
        renderer.domElement.addEventListener("pointerup", onUp);

        let raf = 0, frames = 0, last = performance.now();
        const loop = () => {
            raf = requestAnimationFrame(loop);
            controls.update();
            renderer.render(scene, camera);
            frames++;
            const now = performance.now();
            if (now - last >= 500) {
                setStats({fps: Math.round((frames * 1000) / (now - last)), calls: renderer.info.render.calls});
                frames = 0;
                last = now;
            }
        };
        loop();

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            renderer.domElement.removeEventListener("pointerdown", onDown);
            renderer.domElement.removeEventListener("pointerup", onUp);
            controls.dispose();
            const cur = t.current;
            if (cur?.body) disposeTree(cur.body);
            if (cur?.lines) disposeTree(cur.lines);
            grid.dispose();
            renderer.dispose();
            host.removeChild(renderer.domElement);
            t.current = null;
        };
    }, []);

    // 2. 본체 · 분해 · 연결선 · 고스트 · 선택 표시
    useEffect(() => {
        const cur = t.current;
        if (!cur) return;
        if (cur.builtFrom !== config) {
            if (cur.body) {
                cur.scene.remove(cur.body);
                disposeTree(cur.body);
            }
            cur.body = buildScene(config);
            cur.byNode = meshesByNode(cur.body, config);
            cur.builtFrom = config;
            cur.scene.add(cur.body);
        }
        cur.body!.children.forEach((g) => {
            const dir = ZONE_EXPLODE_DIR[g.userData.zoneId as string];
            if (dir) g.position.set(...dir).normalize().multiplyScalar(explode * 0.6);
        });

        if (cur.lines) {
            cur.scene.remove(cur.lines);
            disposeTree(cur.lines);
        }
        cur.lines = buildConnections(cur.body!, config);
        cur.lines.children.forEach((l) => (l.visible = visibleKinds.includes(l.userData.kind)));
        cur.scene.add(cur.lines);

        const selected = new Set(selectedId ? cur.byNode.get(selectedId) ?? [] : []);
        cur.body!.traverse((o) => {
            if (!(o instanceof THREE.Mesh)) return;
            const m = o.material as THREE.MeshStandardMaterial;
            const on = selected.has(o);
            if (m.transparent !== (ghost && !on)) m.needsUpdate = true; // transparent 는 셰이더를 다시 만들어야 반영됨
            m.transparent = ghost && !on;
            m.opacity = ghost && !on ? 0.2 : 1;
            m.depthWrite = !m.transparent;
            m.emissive.setHex(on ? SELECT_COLOR : 0x000000);
            m.emissiveIntensity = on ? 0.6 : 0;
        });
    }, [config, explode, ghost, selectedId, visibleKinds]);

    // 3. 선택하면 그 노드 중심으로 회전 중심 이동
    useEffect(() => {
        const cur = t.current;
        const meshes = selectedId ? cur?.byNode.get(selectedId) : undefined;
        if (!cur || !meshes) return;
        const b = new THREE.Box3();
        meshes.forEach((m) => b.expandByObject(m));
        cur.controls.target.copy(b.getCenter(new THREE.Vector3()));
    }, [selectedId]);

    // 4. 카메라 프리셋
    useEffect(() => {
        const cur = t.current;
        if (!cur) return;
        const {height: H, depth: D, gantryX, gantryZ} = config.params;
        const target = new THREE.Vector3(0, H / 2, 0);
        const pos: Record<CameraPreset, [number, number, number]> = {
            all: [2.6, H + 0.2, 2.8],
            front: [0, H / 2, D / 2 + 3],
            side: [3.4, H / 2, 0],
            top: [0, H + 3, 0.01],
            robot: [gantryX + 0.8, gantryZ + 0.3, D / 2 + 1.1],
        };
        if (view.preset === "robot") target.set(gantryX, gantryZ, D / 2 - 0.3);
        // 세로로 긴 화면(모바일)은 가로가 잘리므로 그만큼 뒤로 뺀다
        const back = Math.max(1, 1 / cur.camera.aspect);
        cur.camera.position.set(...pos[view.preset]).sub(target).multiplyScalar(back).add(target);
        cur.controls.target.copy(target);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- 프리셋을 고를 때만 이동 (기준정보 편집 중에는 카메라 유지)
    }, [view]);

    return (
        <div ref={hostRef} className="relative h-full min-h-[420px] w-full overflow-hidden rounded-xl border border-slate-200">
            <div className="pointer-events-none absolute left-2 top-2 rounded bg-white/80 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                {stats.fps} FPS · {stats.calls} draw calls
            </div>
        </div>
    );
}
