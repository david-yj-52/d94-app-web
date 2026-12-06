import {describe, expect, it} from "vitest";
import {getNavContext, onProjectSettings, onTeamRoute, TEAM_LINKS, teamActive} from "./navContext";

describe("cira/shell getNavContext", () => {
    it("프로젝트 밖", () => {
        expect(getNavContext("/cira/projects")).toEqual({});
        expect(getNavContext("/cira/search")).toEqual({});
    });

    it("프로젝트 안 (설정 화면도 같은 프로젝트 트리)", () => {
        expect(getNavContext("/cira/projects/p1/boards/b1")).toEqual({projectId: "p1"});
        expect(getNavContext("/cira/projects/p1/settings/workflow")).toEqual({projectId: "p1"});
    });

    it("TEAM_LINKS = 보드 · Task (공간 설정은 펼침 묶음)", () => {
        expect(TEAM_LINKS.map((l) => l.suffix)).toEqual(["/boards", "/issues"]);
    });

    it("프로젝트 설정 vs 공간 설정 경로 구분", () => {
        const b = "/cira/projects/p1";
        expect(onProjectSettings(`${b}/settings`, b)).toBe(true);
        expect(onProjectSettings(`${b}/settings/members`, b)).toBe(true);
        expect(onProjectSettings(`${b}/settings/workflow`, b)).toBe(false); // 공간 설정
        expect(onTeamRoute(`${b}/settings/workflow`, b, "hw", "hw", false)).toBe(true);
        expect(onTeamRoute(`${b}/settings/workflow`, b, "def", "hw", false)).toBe(false);
    });

    it("teamActive — 기본 팀 Task 와 통합 Task 구분, 옛 /boards 링크는 기본 팀", () => {
        const b = "/cira/projects/p1";
        expect(teamActive(`${b}/issues`, b, "/issues", "def", "def", true)).toBe(false);   // 통합
        expect(teamActive(`${b}/issues`, b, "/issues", "def", "def", false)).toBe(true);   // ?space=def
        expect(teamActive(`${b}/boards`, b, "/boards", "def", "def", true)).toBe(true);    // 옛 링크
        expect(teamActive(`${b}/boards/x`, b, "/boards", "hw", "def", false)).toBe(false); // 다른 팀
        expect(teamActive(`${b}/boards/x`, b, "/boards", "hw", "hw", false)).toBe(true);   // 하위 경로
    });
});
