"use client";

import PageHeader from "@/components/cira/ui/PageHeader";
import {onProjectSettings, SPACE_SETTINGS} from "@/components/cira/shell/navContext";
import {useProjectMembers} from "@/hooks/useProjectSettings";
import {useProject} from "@/hooks/useProjects";
import {useCurrentSpace} from "@/hooks/useSpaces";
import {useSession} from "next-auth/react";
import {usePathname} from "next/navigation";
import {use} from "react";

/**
 * 설정 공통 머리: 지금 범위(프로젝트 설정 / {팀} · 공간 설정)를 제목·경로로 보여 준다.
 * 권한이 없으면 본문을 <fieldset disabled> 로 감싸 모든 입력·버튼을 읽기 전용으로 (권한 검사는 백엔드가 그대로 한다).
 */
export default function SettingsLayout({
                                           children,
                                           params,
                                       }: {
    children: React.ReactNode;
    params: Promise<{ projectId: string }>;
}) {
    const {projectId} = use(params);
    const {data: project} = useProject(projectId);
    const pathname = usePathname();
    const {space} = useCurrentSpace(projectId);
    const {data: members} = useProjectMembers(projectId);
    const {data: session} = useSession();
    const base = `/cira/projects/${projectId}`;
    const inSpace = SPACE_SETTINGS.some((s) => pathname === base + s.suffix || pathname.startsWith(base + s.suffix + "/"));
    const isAdmin = members?.some((m) => m.email === session?.user?.email && m.role === "ADMIN");
    // 불러오는 동안은 잠그지 않는다 (members·space 가 오면 결정)
    const readOnly = inSpace ? space !== undefined && !space.canManage : onProjectSettings(pathname, base) && members !== undefined && !isAdmin;
    const scope = inSpace ? `${space?.name ?? "작업 공간"} · 공간 설정` : "프로젝트 설정";

    return (
        <div className="max-w-6xl mx-auto px-4">
            <PageHeader breadcrumbs={[{label: "프로젝트", href: "/cira/projects"}, {label: project?.name ?? "...", href: `${base}/overview`}]}
                        title={scope}/>
            {readOnly && (
                <p role="status" className="mb-4 rounded-md bg-slate-100 px-3 py-2 text-sm text-slate-600">
                    읽기 전용입니다. {inSpace ? "이 공간의 관리자나 프로젝트 관리자" : "프로젝트 관리자"}만 바꿀 수 있습니다.
                </p>
            )}
            <fieldset disabled={readOnly} className="min-w-0">{children}</fieldset>
        </div>
    );
}
