"use client";

import Button from "@/components/ui/Button";
import {Input} from "@/components/ui/Input";
import {flattenNodes} from "@/lib/smartfarm/defaultConfig";
import type {ConnectionKind, SmartFarmConfig, SmartFarmParams} from "@/types/smartfarm";

export const KIND_LABEL: Record<ConnectionKind, string> = {fluid: "유체", air: "공기", power: "전력", signal: "제어"};

type NumKey = Exclude<keyof SmartFarmParams, "armJoints">;
const FIELDS: { key: NumKey; label: string; min: number; max: number; step: number }[] = [
    {key: "width", label: "가로 (m)", min: 1.2, max: 2.4, step: 0.05},
    {key: "depth", label: "깊이 (m)", min: 1.0, max: 2.0, step: 0.05},
    {key: "height", label: "높이 (m)", min: 1.6, max: 2.6, step: 0.05},
    {key: "tiers", label: "재배단 수", min: 1, max: 8, step: 1},
    {key: "portsPerTier", label: "단당 포트 수", min: 1, max: 16, step: 1},
    {key: "gantryX", label: "갠트리 X (m)", min: -1.2, max: 1.2, step: 0.05},
    {key: "gantryZ", label: "갠트리 Z (m)", min: 0.5, max: 2.5, step: 0.05},
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 선택 요소 상세 + 기준정보 파라미터 편집 */
export default function SmartFarmInspector({config, selectedId, onSelect, onChangeParams}: {
    config: SmartFarmConfig;
    selectedId: string | null;
    onSelect: (id: string) => void;
    onChangeParams: (params: SmartFarmParams) => void;
}) {
    const flat = flattenNodes(config.zones);
    const byId = new Map(flat.map((f) => [f.node.id, f]));
    const sel = selectedId ? byId.get(selectedId) : undefined;
    const path: string[] = [];
    for (let f = sel; f; f = f.parentId ? byId.get(f.parentId) : undefined) path.unshift(f.node.name);
    const links = sel ? config.connections.filter((c) => c.from === sel.node.id || c.to === sel.node.id) : [];
    const p = config.params;

    const set = (key: NumKey, raw: string, min: number, max: number) => {
        const v = Number(raw);
        if (raw === "" || Number.isNaN(v)) return;
        onChangeParams({...p, [key]: clamp(v, min, max)});
    };
    const setJoint = (i: number, v: number) => {
        const armJoints = [...p.armJoints] as SmartFarmParams["armJoints"];
        armJoints[i] = v;
        onChangeParams({...p, armJoints});
    };

    return (
        <div className="space-y-5">
            <section>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">선택 요소</h2>
                {!sel ? (
                    <p className="text-sm text-slate-500">트리나 3D 화면에서 요소를 고르세요.</p>
                ) : (
                    <div className="space-y-2 text-sm">
                        <p className="text-xs text-slate-400">{path.join(" › ")}</p>
                        <p className="text-base font-semibold text-slate-900">{sel.node.name}</p>
                        <p className="font-mono text-xs text-slate-400">{sel.node.id}</p>
                        {sel.node.spec && <p className="text-slate-700">{sel.node.spec}</p>}
                        {sel.node.children && <p className="text-slate-500">하위 {sel.node.children.length}개</p>}
                        {links.length > 0 && (
                            <ul className="space-y-1 border-t border-slate-100 pt-2">
                                {links.map((c) => {
                                    const out = c.from === sel.node.id;
                                    const other = byId.get(out ? c.to : c.from)!.node;
                                    return (
                                        <li key={c.id} className="flex items-center gap-2">
                                            <span className="w-8 text-xs text-slate-400">{out ? "출력" : "입력"}</span>
                                            <span className="text-xs text-slate-500">{KIND_LABEL[c.kind]}</span>
                                            <Button variant="link" size="none" type="button" className="text-sm" onClick={() => onSelect(other.id)}>
                                                {other.name}
                                            </Button>
                                            {c.label && <span className="text-xs text-slate-400">{c.label}</span>}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                )}
            </section>

            <section>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">기준정보</h2>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                    {FIELDS.map((f) => (
                        <label key={f.key} className="block">
                            <span className="text-xs font-medium text-slate-600">{f.label}</span>
                            {/* key 에 값을 넣어 범위 밖 입력을 고정값으로 되돌린다 */}
                            <Input key={p[f.key]} type="number" className="h-8" defaultValue={p[f.key]}
                                   min={f.min} max={f.max} step={f.step}
                                   onBlur={(e) => set(f.key, e.target.value, f.min, f.max)}
                                   onKeyDown={(e) => e.key === "Enter" && set(f.key, e.currentTarget.value, f.min, f.max)}/>
                        </label>
                    ))}
                </div>
                <div className="mt-3 space-y-1.5">
                    <p className="text-xs font-medium text-slate-600">AR4 관절 (도)</p>
                    {p.armJoints.map((v, i) => (
                        <label key={i} className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="w-6">J{i + 1}</span>
                            <input type="range" min={-180} max={180} value={v} aria-label={`J${i + 1} 각도`}
                                   className="flex-1 accent-d94-brand" onChange={(e) => setJoint(i, Number(e.target.value))}/>
                            <span className="w-10 text-right font-mono">{v}</span>
                        </label>
                    ))}
                </div>
            </section>
        </div>
    );
}
