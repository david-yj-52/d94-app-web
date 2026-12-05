"use client";

import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import type {FeatureNode, OverviewCell, ProjectOverview} from "@/types/space";

/** 셀 선택: featureId null = Feature 미지정 행, childIds = 그 공통 Feature 아래 단위 Feature (Task 목록 필터용) */
export interface OverviewSelection {
    featureId: string | null;
    childIds: string[];
    spaceId: string;
    title: string;
}

/**
 * 프로젝트 종합 뷰 매트릭스 (V680): 행 = 최상위 Feature(공통 먼저) + `미지정`, 열 = 팀(작업 공간), 셀 = 진행률 바 + 완료/전체.
 * 공통 Feature 에 참여하지 않은 팀 칸은 비워 둔다(Task 가 있으면 보임). 표현 컴포넌트 — 셀을 누르면 onSelect.
 */
export default function OverviewMatrix({overview, onSelect}: {
    overview: ProjectOverview;
    onSelect: (s: OverviewSelection) => void;
}) {
    const {spaces, features, cells} = overview;
    const cellOf = (featureId: string | null, spaceId: string): OverviewCell | undefined =>
        cells.find((c) => c.featureId === featureId && c.spaceId === spaceId);
    const hasUnassigned = cells.some((c) => c.featureId === null);
    const rows: { node: FeatureNode | null; title: string }[] = [
        ...features.map((n) => ({node: n, title: `${n.feature.issueKey} ${n.feature.title}`})),
        ...(hasUnassigned ? [{node: null, title: "미지정"}] : []),
    ];

    return (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                <tr>
                    <th scope="col" className="w-72 px-3 py-2">Feature</th>
                    {spaces.map((s) => <th key={s.id} scope="col" className="px-3 py-2">{s.name}</th>)}
                </tr>
                </thead>
                <tbody>
                {rows.map(({node, title}) => {
                    const featureId = node?.feature.id ?? null;
                    const isCommon = node?.feature.featureScope === "COMMON";
                    return (
                        <tr key={featureId ?? "unassigned"} className="border-t border-slate-100">
                            <th scope="row" className="px-3 py-2 text-left font-normal">
                                <span className="flex items-center gap-2">
                                    {node
                                        ? <Badge className={`shrink-0 ${isCommon ? "bg-d94-brand-soft text-d94-brand" : ""}`}>{isCommon ? "공통" : "단위"}</Badge>
                                        : <Badge className="shrink-0">-</Badge>}
                                    <span className="truncate text-slate-800">{title}</span>
                                </span>
                            </th>
                            {spaces.map((s) => {
                                const c = cellOf(featureId, s.id);
                                const joined = !isCommon || node!.spaceIds.includes(s.id);
                                if (!c) {
                                    return <td key={s.id} className="px-3 py-2 text-xs text-slate-300">{joined && node ? "Task 없음" : ""}</td>;
                                }
                                const pct = Math.round((c.doneCount / c.totalCount) * 100);
                                return (
                                    <td key={s.id} className="px-3 py-2">
                                        <Button variant="unstyled" className="w-full text-left"
                                                aria-label={`${title} · ${s.name}: 완료 ${c.doneCount} / 전체 ${c.totalCount}`}
                                                onClick={() => onSelect({featureId, childIds: node?.children.map((x) => x.feature.id) ?? [], spaceId: s.id, title: `${title} · ${s.name}`})}>
                                            <span className="block h-1.5 overflow-hidden rounded-full bg-slate-100">
                                                {/* 진행률은 동적 수치라 인라인 style */}
                                                <span className="block h-full rounded-full bg-emerald-500" style={{width: `${pct}%`}}/>
                                            </span>
                                            <span className="mt-1 block text-xs text-slate-600">
                                                {c.doneCount}/{c.totalCount}
                                                {c.inProgressCount > 0 && <span className="ml-1 text-blue-600">진행 {c.inProgressCount}</span>}
                                            </span>
                                        </Button>
                                    </td>
                                );
                            })}
                        </tr>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}
