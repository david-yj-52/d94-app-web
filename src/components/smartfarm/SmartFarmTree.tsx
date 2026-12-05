"use client";

import Button from "@/components/ui/Button";
import {flattenNodes} from "@/lib/smartfarm/defaultConfig";
import type {FarmNode} from "@/types/smartfarm";

const INDENT = ["pl-2", "pl-6", "pl-10"];

/** Zone → Component → Part 계층 트리 (모두 펼침) */
export default function SmartFarmTree({zones, selectedId, onSelect}: {
    zones: FarmNode[];
    selectedId: string | null;
    onSelect: (id: string) => void;
}) {
    return (
        <ul className="space-y-0.5" aria-label="스마트팜 계층">
            {flattenNodes(zones).map(({node, depth}) => (
                <li key={node.id}>
                    <Button variant="unstyled" type="button" onClick={() => onSelect(node.id)}
                            aria-current={node.id === selectedId}
                            className={`w-full rounded-md py-1 pr-2 text-left text-sm ${INDENT[depth] ?? "pl-12"} ${
                                node.id === selectedId ? "bg-d94-brand-soft font-semibold text-d94-brand"
                                    : depth === 0 ? "font-semibold text-slate-800 hover:bg-slate-50" : "text-slate-600 hover:bg-slate-50"}`}>
                        {node.name}
                    </Button>
                </li>
            ))}
        </ul>
    );
}
