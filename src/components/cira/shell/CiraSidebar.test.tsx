import {spaceHref} from "@/hooks/useSpaces";
import type {Space} from "@/types/space";
import {render, screen} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {beforeEach, describe, expect, it, vi} from "vitest";
import CiraSidebar from "./CiraSidebar";

const nav = vi.hoisted(() => ({pathname: "/cira/projects/p1/boards", search: "space=def"}));
vi.mock("next/navigation", () => ({
    usePathname: () => nav.pathname,
    useSearchParams: () => new URLSearchParams(nav.search),
    useRouter: () => ({push: vi.fn()}),
}));
vi.mock("next/link", () => ({
    default: ({href, children, onClick, ...rest}: {href: string; children: React.ReactNode; onClick?: () => void}) =>
        <a href={href} onClick={(e) => { e.preventDefault(); onClick?.(); }} {...rest}>{children}</a>,
}));
vi.mock("next-auth/react", () => ({useSession: () => ({data: {user: {email: "a@x.test"}}})}));
vi.mock("@/hooks/useProjects", () => ({useProject: () => ({data: {id: "p1", key: "CI", name: "CIRA"}})}));
vi.mock("@/hooks/useProjectSettings", () => ({useProjectMembers: () => ({data: [{email: "a@x.test", role: "ADMIN"}]})}));
vi.mock("@/components/project/CreateSpaceModal", () => ({default: () => null}));

const sp = (id: string, name: string, isDefault = false): Space =>
    ({id, projectId: "p1", name, key: id, description: null, presetTypeId: null, adminUserId: "u", adminNm: null, isDefault, sortOrd: 0, canManage: true,
        presetName: null, presetVersion: null, appliedPresetVersion: null, hasPresetUpdate: false});
const spaces = [sp("def", "General", true), sp("hw", "HW팀")];
vi.mock("@/hooks/useSpaces", async (orig) => {
    const actual = await orig<typeof import("@/hooks/useSpaces")>();
    return {
        ...actual,
        useCurrentSpace: () => {
            const requested = new URLSearchParams(nav.search).get("space");
            const space = spaces.find((s) => s.id === requested) ?? spaces[0];
            return {space, spaces, spaceId: space.id, isAll: !requested, setSpace: vi.fn(),
                withSpace: (href: string, id: string | undefined = space.id) => actual.spaceHref(href, id)};
        },
    };
});

describe("CiraSidebar 팀 트리", () => {
    beforeEach(() => {
        nav.pathname = "/cira/projects/p1/boards";
        nav.search = "space=def";
    });

    it("프로젝트 메뉴 맨 위에 종합 현황", () => {
        render(<CiraSidebar/>);
        const links = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
        expect(links).toContain("/cira/projects/p1/overview");
        expect(links.indexOf("/cira/projects/p1/overview")).toBeLessThan(links.indexOf("/cira/projects/p1/features"));
    });

    it("설정 화면에서도 메뉴를 갈아끼우지 않는다: 프로젝트 메뉴·팀 트리 유지, 그 팀의 [공간 설정] 만 펼침", () => {
        nav.pathname = "/cira/projects/p1/settings/workflow";
        nav.search = "space=hw";
        render(<CiraSidebar/>);
        expect(screen.getByRole("link", {name: "종합 현황"})).toBeInTheDocument();
        expect(screen.getByRole("button", {name: "HW팀"}).getAttribute("aria-expanded")).toBe("true");
        const links = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
        expect(links).toContain(spaceHref("/cira/projects/p1/issues", "hw")); // 팀 Task 로 바로 이동
        expect(screen.getByRole("link", {name: "워크플로"}).getAttribute("href")).toBe(spaceHref("/cira/projects/p1/settings/workflow", "hw"));
        expect(screen.getByRole("button", {name: "프로젝트 설정"}).getAttribute("aria-expanded")).toBe("false");
    });

    it("프로젝트 설정은 펼치면 하위 메뉴", async () => {
        render(<CiraSidebar/>);
        expect(screen.queryByRole("link", {name: "멤버"})).toBeNull();
        await userEvent.click(screen.getByRole("button", {name: "프로젝트 설정"}));
        expect(screen.getByRole("link", {name: "멤버"}).getAttribute("href")).toBe("/cira/projects/p1/settings/members");
    });

    it("팀 링크를 누르면 onNavigate (모바일 서랍 닫기 — 쿼리만 바뀌어도)", async () => {
        const onNavigate = vi.fn();
        render(<CiraSidebar onNavigate={onNavigate}/>);
        await userEvent.click(screen.getByRole("button", {name: "HW팀"}));
        const links = screen.getAllByRole("link").filter((a) => a.getAttribute("href") === "/cira/projects/p1/issues?space=hw");
        await userEvent.click(links[0]);
        expect(onNavigate).toHaveBeenCalled();
    });

    it("통합 화면(Task (전체))에서는 기본 팀을 강제로 펼치지 않는다", () => {
        nav.pathname = "/cira/projects/p1/issues";
        nav.search = "";
        render(<CiraSidebar/>);
        expect(screen.getByRole("button", {name: "General"}).getAttribute("aria-expanded")).toBe("false");
    });

    it("지금 팀도 꺾쇠를 누르면 접힌다", async () => {
        render(<CiraSidebar/>);
        const general = screen.getByRole("button", {name: "General"});
        expect(general.getAttribute("aria-expanded")).toBe("true");
        await userEvent.click(general);
        expect(general.getAttribute("aria-expanded")).toBe("false");
    });

    it("접힘 배지: ?space= 없는 옛 보드 링크면 기본 팀 배지를 강조", () => {
        nav.pathname = "/cira/projects/p1/boards/b1";
        nav.search = "";
        render(<CiraSidebar collapsed/>);
        expect(screen.getByTitle("General").className).toContain("text-cira-brand");
        expect(screen.getByTitle("HW팀").className).not.toContain("text-cira-brand");
    });
});

