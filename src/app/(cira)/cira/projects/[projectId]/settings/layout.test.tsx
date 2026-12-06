import {render, screen} from "@testing-library/react";
import {act} from "react";
import {describe, expect, it, vi} from "vitest";
import SettingsLayout from "./layout";

const st = vi.hoisted(() => ({pathname: "/cira/projects/p1/settings", role: "MEMBER", canManage: false}));
vi.mock("next/navigation", () => ({usePathname: () => st.pathname}));
vi.mock("next-auth/react", () => ({useSession: () => ({data: {user: {email: "a@x.test"}}})}));
vi.mock("@/hooks/useProjects", () => ({useProject: () => ({data: {name: "CIRA"}})}));
vi.mock("@/hooks/useProjectSettings", () => ({useProjectMembers: () => ({data: [{email: "a@x.test", role: st.role}]})}));
vi.mock("@/hooks/useSpaces", () => ({useCurrentSpace: () => ({space: {id: "hw", name: "HW팀", canManage: st.canManage}})}));

async function renderAt(pathname: string, role: string, canManage = false) {
    Object.assign(st, {pathname, role, canManage});
    await act(async () => {
        render(<SettingsLayout params={Promise.resolve({projectId: "p1"})}><input aria-label="이름"/></SettingsLayout>);
    });
}

describe("설정 레이아웃: 범위 제목 · 읽기 전용", () => {
    it("프로젝트 설정 + ADMIN 아님 → 제목 '프로젝트 설정', 입력 잠김", async () => {
        await renderAt("/cira/projects/p1/settings/members", "MEMBER");
        expect(screen.getByRole("heading", {name: "프로젝트 설정"})).toBeInTheDocument();
        expect(screen.getByLabelText("이름")).toBeDisabled();
        expect(screen.getByRole("status")).toHaveTextContent("읽기 전용");
    });

    it("공간 설정 → 제목에 팀 이름, 공간 관리자면 편집 가능 (프로젝트 ADMIN 아니어도)", async () => {
        await renderAt("/cira/projects/p1/settings/workflow", "MEMBER", true);
        expect(screen.getByRole("heading", {name: "HW팀 · 공간 설정"})).toBeInTheDocument();
        expect(screen.getByLabelText("이름")).toBeEnabled();
    });
});
