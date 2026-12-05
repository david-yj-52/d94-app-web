"use client";

import {StatusLozenge} from "@/components/cira/ui/Badges";
import type {Space, FeatureNode} from "@/types/space";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import {useUpdateFeatureSpaces} from "@/hooks/useSpaces";
import {isAxiosError} from "axios";
import Link from "next/link";
import {useState} from "react";

/**
 * 2단계 Feature 트리. 서버가 COMMON 을 먼저 주므로 순서를 바꾸지 않는다. 공통 = "공통" 배지 + 참여 팀 칩, 단위 = 공간 이름 배지.
 * 공통 Feature 의 [팀] 에서 참여 팀을 켜고 끈다 — 내가 관리하는 팀만(프로젝트 ADMIN 은 전부). V680
 */
export default function FeatureTree({projectId, nodes, spaces, onError}: {
    projectId: string;
    nodes: FeatureNode[];
    spaces: Space[];
    onError?: (message: string) => void;
}) {
    const spaceNm = (id?: string | null) => spaces.find((s) => s.id === id)?.name ?? "-";
    const update = useUpdateFeatureSpaces(projectId);
    const [editing, setEditing] = useState<string | null>(null);

    const toggle = (n: FeatureNode, spaceId: string, on: boolean) => update.mutate(
        {featureId: n.feature.id, spaceIds: on ? [...n.spaceIds, spaceId] : n.spaceIds.filter((id) => id !== spaceId)},
        {onError: (e) => onError?.((isAxiosError(e) && e.response?.data?.message) || "참여 팀을 바꾸지 못했습니다.")},
    );

    const row = (n: FeatureNode, child: boolean) => {
        const f = n.feature;
        const isCommon = f.featureScope === "COMMON";
        return (
            <li key={f.id} className={child ? "border-l-2 border-slate-200 pl-4" : ""}>
                <div className="flex min-h-10 items-center gap-2 rounded-md px-2 hover:bg-slate-50">
                    <Link href={`/cira/projects/${projectId}/issues/${f.id}`}
                          className="flex min-w-0 flex-1 items-center gap-2 text-sm no-underline">
                        <Badge className={`shrink-0 ${isCommon ? "bg-d94-brand-soft text-d94-brand" : ""}`}>
                            {isCommon ? "공통" : spaceNm(f.spaceId)}
                        </Badge>
                        <span className="shrink-0 font-mono text-xs text-slate-500">{f.issueKey}</span>
                        <span className="min-w-0 flex-1 truncate text-slate-800">{f.title}</span>
                    </Link>
                    {isCommon && (
                        <span className="flex shrink-0 flex-wrap gap-1" aria-label="참여 팀">
                            {n.spaceIds.length === 0
                                ? <span className="text-xs text-slate-400">참여 팀 없음</span>
                                : n.spaceIds.map((id) => <Badge key={id} className="text-[11px]">{spaceNm(id)}</Badge>)}
                        </span>
                    )}
                    <span className="shrink-0 text-xs text-slate-400">Task {n.taskCount}</span>
                    <StatusLozenge label={f.statusNm}/>
                    {isCommon && (
                        <Button type="button" size="sm" variant="ghost" aria-expanded={editing === f.id}
                                onClick={() => setEditing(editing === f.id ? null : f.id)}>
                            팀
                        </Button>
                    )}
                </div>
                {isCommon && editing === f.id && (
                    <fieldset className="ml-2 mt-1 flex flex-wrap gap-3 rounded-md bg-slate-50 px-3 py-2 text-sm">
                        <legend className="sr-only">{f.title} 참여 팀</legend>
                        {spaces.map((s) => (
                            <label key={s.id} className={`flex items-center gap-1.5 ${s.canManage ? "" : "text-slate-400"}`}
                                   title={s.canManage ? undefined : "이 팀의 관리자만 바꿀 수 있습니다"}>
                                <input type="checkbox" checked={n.spaceIds.includes(s.id)}
                                       disabled={!s.canManage || update.isPending}
                                       onChange={(e) => toggle(n, s.id, e.target.checked)}/>
                                {s.name}
                            </label>
                        ))}
                    </fieldset>
                )}
                {n.children.length > 0 && <ul className="ml-4 mt-1 space-y-1">{n.children.map((c) => row(c, true))}</ul>}
            </li>
        );
    };
    return <ul className="space-y-1">{nodes.map((n) => row(n, false))}</ul>;
}
