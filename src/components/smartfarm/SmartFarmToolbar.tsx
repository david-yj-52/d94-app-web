"use client";

import Button from "@/components/ui/Button";
import {CONNECTION_COLORS} from "@/lib/smartfarm/buildScene";
import type {ConnectionKind} from "@/types/smartfarm";
import {KIND_LABEL} from "./SmartFarmInspector";
import type {CameraPreset} from "./SmartFarmViewport";

const PRESETS: { id: CameraPreset; label: string }[] = [
    {id: "all", label: "전체"},
    {id: "front", label: "정면"},
    {id: "side", label: "측면"},
    {id: "top", label: "상단"},
    {id: "robot", label: "로봇"},
];
const KINDS = Object.keys(KIND_LABEL) as ConnectionKind[];
const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

/** 카메라 프리셋 · 고스트 · 분해 보기 · 연결선 종류 · 초기화 */
export default function SmartFarmToolbar({onPreset, ghost, onGhost, explode, onExplode, visibleKinds, onKinds, onReset}: {
    onPreset: (p: CameraPreset) => void;
    ghost: boolean;
    onGhost: (v: boolean) => void;
    explode: number;
    onExplode: (v: number) => void;
    visibleKinds: ConnectionKind[];
    onKinds: (v: ConnectionKind[]) => void;
    onReset: () => void;
}) {
    const chip = (on: boolean) => `h-8 rounded-lg border px-3 text-xs font-medium ${on ? "border-d94-brand bg-d94-brand-soft text-d94-brand" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`;
    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-white p-2">
            <div className="flex gap-1" role="group" aria-label="카메라">
                {PRESETS.map((p) => (
                    <Button key={p.id} size="sm" variant="secondary" type="button" onClick={() => onPreset(p.id)}>{p.label}</Button>
                ))}
            </div>
            <Button variant="unstyled" type="button" aria-pressed={ghost} className={chip(ghost)} onClick={() => onGhost(!ghost)}>
                고스트
            </Button>
            <label className="flex items-center gap-2 text-xs text-slate-600">
                분해
                <input type="range" min={0} max={1} step={0.05} value={explode} aria-label="분해 보기" className="w-28 accent-d94-brand"
                       onChange={(e) => onExplode(Number(e.target.value))}/>
            </label>
            <div className="flex gap-1" role="group" aria-label="연결선">
                {KINDS.map((k) => {
                    const on = visibleKinds.includes(k);
                    return (
                        <Button key={k} variant="unstyled" type="button" aria-pressed={on} className={`${chip(on)} flex items-center gap-1.5`}
                                onClick={() => onKinds(on ? visibleKinds.filter((v) => v !== k) : [...visibleKinds, k])}>
                            {/* 연결선 색은 3D 색과 같은 동적 값 */}
                            <span className="h-2 w-2 rounded-full" style={{background: hex(CONNECTION_COLORS[k])}}/>
                            {KIND_LABEL[k]}
                        </Button>
                    );
                })}
            </div>
            <Button size="sm" variant="ghost" type="button" className="ml-auto" onClick={onReset}>기준정보 초기화</Button>
        </div>
    );
}
