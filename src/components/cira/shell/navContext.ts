import {Columns3, SquareKanban, type LucideIcon} from "lucide-react";

// 현재 경로 → 사이드바가 펼칠 프로젝트. 설정 화면도 메뉴를 갈아끼우지 않고 같은 트리의 하위 메뉴로 연다
export function getNavContext(pathname: string): { projectId?: string } {
    const m = pathname.match(/^\/cira\/projects\/([^/]+)/);
    return m ? {projectId: decodeURIComponent(m[1])} : {};
}

/** 프로젝트 설정 하위 메뉴 (프로젝트 ADMIN). href = base + suffix */
export const PROJECT_SETTINGS = [
    {suffix: "/settings", label: "기본 정보"},
    {suffix: "/settings/members", label: "멤버"},
    {suffix: "/settings/git", label: "Git 연동"},
    {suffix: "/settings/automation", label: "자동화"},
];

/** 팀 › 공간 설정 하위 메뉴 (프로젝트 ADMIN 또는 그 공간 관리자, 설계 7.2). href = base + suffix + ?space=<팀> */
export const SPACE_SETTINGS = [
    {suffix: "/settings/space", label: "공간 정보"},
    {suffix: "/settings/workflow", label: "워크플로"},
    {suffix: "/settings/fields", label: "필드"},
    {suffix: "/settings/boards", label: "보드 · 뷰"},
    {suffix: "/settings/docs", label: "산출물 규칙"},
];

/** 프로젝트 설정 화면인가 (기본 정보는 /settings 정확히, 나머지는 하위 경로 포함) */
export function onProjectSettings(pathname: string, base: string): boolean {
    return PROJECT_SETTINGS.some((s) => s.suffix === "/settings"
        ? pathname === base + s.suffix
        : pathname === base + s.suffix || pathname.startsWith(base + s.suffix + "/"));
}

export const SIDEBAR_COOKIE = "cira_sidebar_collapsed";

/** 사이드바 팀(작업 공간) 아래 메뉴. href = base + suffix + ?space=<팀>. 공간 설정은 그 아래 펼침 묶음(SPACE_SETTINGS) */
export const TEAM_LINKS: { suffix: string; label: string; icon: LucideIcon }[] = [
    {suffix: "/boards", label: "보드", icon: SquareKanban},
    {suffix: "/issues", label: "Task", icon: Columns3},
];

/** 팀 메뉴 활성: 경로가 맞고 지금 공간이 그 팀. `?space=` 없는 Task 목록은 통합(Task (전체))이라 팀 Task 가 아니다 */
export function teamActive(pathname: string, base: string, suffix: string, teamId: string,
                           currentSpaceId: string | undefined, isAll: boolean): boolean {
    const href = base + suffix;
    const onPath = pathname === href || pathname.startsWith(href + "/");
    return onPath && currentSpaceId === teamId && !(suffix === "/issues" && isAll);
}

/** 지금 그 팀의 공간 설정 화면인가 — 팀의 [공간 설정] 묶음을 저절로 펼치는 기준 */
export function onTeamSettings(pathname: string, base: string, teamId: string, currentSpaceId: string | undefined): boolean {
    return SPACE_SETTINGS.some((l) => teamActive(pathname, base, l.suffix, teamId, currentSpaceId, false));
}

/** 지금 그 팀 화면(보드·Task·공간 설정)에 있나 — 팀을 저절로 펼치고 접힘 배지를 강조하는 기준 */
export function onTeamRoute(pathname: string, base: string, teamId: string,
                            currentSpaceId: string | undefined, isAll: boolean): boolean {
    return TEAM_LINKS.some((l) => teamActive(pathname, base, l.suffix, teamId, currentSpaceId, isAll))
        || onTeamSettings(pathname, base, teamId, currentSpaceId);
}
