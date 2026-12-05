"use client";

import {useState} from "react";
import SmartFarmInspector from "@/components/smartfarm/SmartFarmInspector";
import SmartFarmToolbar from "@/components/smartfarm/SmartFarmToolbar";
import SmartFarmTree from "@/components/smartfarm/SmartFarmTree";
import SmartFarmViewport, {type CameraPreset} from "@/components/smartfarm/SmartFarmViewport";
import {DEFAULT_CONFIG} from "@/lib/smartfarm/defaultConfig";
import type {ConnectionKind} from "@/types/smartfarm";

const ALL_KINDS: ConnectionKind[] = ["fluid", "air", "power", "signal"];

export default function SmartFarm3dPage() {
    // ponytail: 기준정보는 화면 메모리에만 둔다(새로고침하면 기본값). 저장이 필요해지면 d94-query API + useSmartFarm 훅으로.
    const [config, setConfig] = useState(DEFAULT_CONFIG);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [ghost, setGhost] = useState(false);
    const [explode, setExplode] = useState(0);
    const [visibleKinds, setVisibleKinds] = useState<ConnectionKind[]>(ALL_KINDS);
    const [view, setView] = useState<{ preset: CameraPreset; n: number }>({preset: "all", n: 0});

    return (
        <div className="space-y-3 pb-4">
            <SmartFarmToolbar onPreset={(preset) => setView((v) => ({preset, n: v.n + 1}))}
                              ghost={ghost} onGhost={setGhost}
                              explode={explode} onExplode={setExplode}
                              visibleKinds={visibleKinds} onKinds={setVisibleKinds}
                              onReset={() => setConfig(DEFAULT_CONFIG)}/>
            <div className="grid grid-cols-1 gap-3 lg:h-[calc(100vh-230px)] lg:grid-cols-[220px_minmax(0,1fr)_300px]">
                <aside className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 lg:max-h-none">
                    <SmartFarmTree zones={config.zones} selectedId={selectedId} onSelect={setSelectedId}/>
                </aside>
                <div className="h-[60vh] lg:h-auto">
                    <SmartFarmViewport config={config} selectedId={selectedId} onSelect={setSelectedId}
                                       ghost={ghost} explode={explode} visibleKinds={visibleKinds} view={view}/>
                </div>
                <aside className="overflow-y-auto rounded-xl border border-slate-200 bg-white p-4">
                    <SmartFarmInspector config={config} selectedId={selectedId} onSelect={setSelectedId}
                                        onChangeParams={(params) => setConfig((c) => ({...c, params}))}/>
                </aside>
            </div>
        </div>
    );
}
