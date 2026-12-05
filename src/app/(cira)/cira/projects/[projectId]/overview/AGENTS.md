# L3 · 프로젝트 종합 현황 (`/cira/projects/[projectId]/overview`)

> 계층: [L1](../../../../../../../AGENTS.md) › [L2 app](../../../../../AGENTS.md) › [L3 projects](../../AGENTS.md) › **L3 overview**

## 화면 구성
```
ProjectOverviewPage
├── PageHeader(title "종합 현황")
├── Skeleton | EmptyState | OverviewMatrix(overview, onSelect)
└── Dialog(셀 제목) › IssueTable(그 Feature·팀 Task)
```

## 데이터
- `useProjectOverview(projectId)` → `["project-overview", projectId]` — d94-query `GET /v1/projects/{id}/overview`
- `useIssues(projectId, {spaceId, size: 200})` → `["issues", projectId, filters]` — 셀을 고른 뒤에만

## 기능
- 행 = 최상위 Feature(공통 먼저, 공통에 안 묶인 단위) + Feature 없는 Task 가 있으면 `미지정`. 열 = 팀(작업 공간). 셀 = 진행률 바(완료/전체) + 진행 중 수. 단위 Feature 아래 Task 는 상위 공통 행으로 합산(서버).
- 공통 Feature 에 참여한 팀인데 Task 가 없으면 "Task 없음", 참여하지 않은 팀은 빈 칸.
- 셀을 누르면 그 팀 Task 를 받아 화면에서 Feature(공통 행은 공통 + 그 아래 단위)로 거른 목록을 창으로 보여 준다. Docs 연결은 Task 상세에서.
- 진입: 사이드바 프로젝트 메뉴 맨 위 `종합 현황`.

## 주의·예외
- 진행률 바 너비는 동적 수치라 인라인 style(`OverviewMatrix`).
- 드로어 목록은 팀당 200건까지(`ponytail:` 주석). 넘으면 이슈 목록 API 의 `featureId` 필터로 바꿀 것.
