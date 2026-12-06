# L3 · 화면: 프로젝트 목록 + 프로젝트 공통 구조 (CIRA)

> 계층: [L1](../../../../../AGENTS.md) › [L2 app](../../../AGENTS.md) › **L3 projects**
> 하위 화면: [issues](./[projectId]/issues/AGENTS.md) · [boards](./[projectId]/boards/AGENTS.md) · [sprints](./[projectId]/sprints/AGENTS.md) · [reports](./[projectId]/reports/AGENTS.md) · [settings](./[projectId]/settings/AGENTS.md) · [versions](./[projectId]/versions/AGENTS.md) · [wiki](./[projectId]/wiki/AGENTS.md)

## 개요
- **URL:** `/cira/projects` · **파일:** `page.tsx` (클라이언트)
- **목적:** CIRA의 진입점입니다. 프로젝트 목록과 생성 기능이 있습니다. 홈 대시보드(`/home`)의 "프로젝트" 카드로 들어옵니다.

## 화면 구성
```
projects/page.tsx
├── PageHeader "프로젝트" + [+ 프로젝트 생성]          → cira 카드
├── 로딩: SkeletonCard × n                          → ui 카드
├── 그리드(1/2/3열): ProjectCard                    → project 카드
├── 빈 상태 "프로젝트가 없습니다."
└── {showCreate && <CreateProjectModal/>}          → project 카드
```

## 프로젝트 하위 공통 구조 (`[projectId]/`)
```
[projectId]/
├── issues/   boards/   sprints/        page 만
└── reports/  settings/ versions/ wiki/  layout.tsx 에서 제목/서브탭
```
- 프로젝트 안은 전용 워크스페이스입니다: 사이드바에 다른 프로젝트 목록이 없고 "← 모든 프로젝트"(이 허브로) · 현재 프로젝트만 보입니다. 다른 프로젝트로 가려면 허브를 거칩니다.
- 프로젝트 하위 메뉴는 CIRA 셸 사이드바(`cira/shell/CiraSidebar`)가 그립니다: 통합 메뉴(Feature (전체 통합) · Task (전체) · 백로그(sprints) · 리포트 · 릴리스(versions) · 위키 · 프로젝트 설정 펼침 묶음(모든 멤버, 편집은 ADMIN)) + 작업 공간(팀)마다 접고 펴는 묶음(보드 · Task · 공간 설정, 링크에 `?space=<팀>`). 설정도 같은 트리의 펼침 하위 메뉴입니다 → [shell 카드](../../../../components/cira/AGENTS.md)
- 화면 상단은 `cira/ui/PageHeader`(브레드크럼 `프로젝트 / {이름}` · 제목 · 버튼)입니다. reports·settings·versions 는 layout 에서, issues·sprints·이슈 상세는 page 에서 그립니다.
- `/cira/projects/:id`(index) 페이지는 없습니다. ProjectCard를 클릭하면 `/issues`로 이동합니다.
- **새 하위 탭을 추가할 때:**
  1. `[projectId]/{탭}/` 폴더를 만듭니다.
  2. `CiraSidebar`의 `projectMenu`(프로젝트 통합) 또는 `navContext.ts` 의 `TEAM_LINKS`(팀별, `?space=`)·`PROJECT_SETTINGS`·`SPACE_SETTINGS`(설정) 에 메뉴를 추가합니다.
  3. 필요하면 `layout.tsx`에서 공통 헤더를 렌더링합니다.
  4. L3 문서를 작성합니다.

## 데이터
- `useProjects()` → `GET /v1/projects` (`["projects"]`), `useCreateProject`
- 하위 화면 공통: `useProject(projectId)` (`["projects", projectId]`)로 프로젝트 이름을 표시합니다.

## 기능 (L4)
### 프로젝트 생성
- CreateProjectModal의 필드는 키, 이름, 설명, 작업 공간 구성(공간마다 이름 + 프리셋 또는 빈 공간, 첫 공간 = 기본, `spaces`)입니다. 프로젝트에는 타입이 남지 않습니다(V660). 생성에 성공하면 "프로젝트가 생성되었습니다." 토스트를 띄우고 `["projects"]`를 무효화합니다.
