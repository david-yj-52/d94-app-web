"use client";

import IssueTable from "@/components/issue/IssueTable";
import OverviewMatrix, {type OverviewSelection} from "@/components/issue/OverviewMatrix";
import PageHeader from "@/components/cira/ui/PageHeader";
import Dialog from "@/components/ui/Dialog";
import EmptyState from "@/components/ui/EmptyState";
import {SkeletonRow} from "@/components/ui/Skeleton";
import {useIssues} from "@/hooks/useIssues";
import {useProject} from "@/hooks/useProjects";
import {useProjectOverview} from "@/hooks/useSpaces";
import {use, useState} from "react";

/** 프로젝트 종합 현황: Feature × 팀 매트릭스, 셀 → 그 Feature·팀의 Task 목록 (설계 3.3, V680) */
export default function ProjectOverviewPage({params}: { params: Promise<{ projectId: string }> }) {
    const {projectId} = use(params);
    const {data: project} = useProject(projectId);
    const {data: overview, isLoading} = useProjectOverview(projectId);
    const [selected, setSelected] = useState<OverviewSelection | null>(null);
    // ponytail: 팀 Task 를 한 번에 받아 화면에서 Feature 로 거른다(공통 행 = 공통 + 그 아래 단위). 팀당 200건 넘으면 서버 필터로
    const {data: page, isLoading: tasksLoading} = useIssues(projectId, selected ? {spaceId: selected.spaceId, size: 200} : undefined);
    const ids = selected ? new Set([selected.featureId, ...selected.childIds]) : null;
    const tasks = (page?.content ?? []).filter((i) => !i.featureScope && ids?.has(i.featureId ?? null));

    return (
        <div className="mx-auto max-w-6xl px-4">
            <PageHeader
                breadcrumbs={[{label: "프로젝트", href: "/cira/projects"}, {label: project?.name ?? "..."}]}
                title="종합 현황"
            />
            {isLoading ? (
                <div className="space-y-2"><SkeletonRow/><SkeletonRow/><SkeletonRow/></div>
            ) : !overview || (!overview.features.length && !overview.cells.length) ? (
                <EmptyState>아직 Feature 와 Task 가 없습니다. Feature 를 만들고 참여 팀을 정하면 여기서 팀별 진행을 봅니다.</EmptyState>
            ) : (
                <OverviewMatrix overview={overview} onSelect={setSelected}/>
            )}
            <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)} title={selected?.title ?? ""}>
                <div className="p-4">
                    {tasksLoading
                        ? <div className="space-y-2"><SkeletonRow/><SkeletonRow/></div>
                        : <IssueTable issues={tasks} projectId={projectId} emptyText="Task 가 없습니다."/>}
                    <p className="mt-2 text-xs text-slate-400">Task 를 누르면 상세에서 연결된 Docs(메인 문서·파생 문서)를 봅니다.</p>
                </div>
            </Dialog>
        </div>
    );
}
