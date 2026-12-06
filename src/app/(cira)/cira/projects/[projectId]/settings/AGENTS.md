# L3 · 화면: 프로젝트 설정 (CIRA)

> 계층: [L1](../../../../../../../AGENTS.md) › [L2 app](../../../../../AGENTS.md) › [L3 projects](../../AGENTS.md) › **L3 settings**
> 컴포넌트 카드: [project (settings, automation)](../../../../../../components/project/AGENTS.md)

## 개요
| URL | 파일 | 설명 |
|---|---|---|
| `/cira/projects/:id/settings` | `page.tsx` | 기본 정보 (이름·설명 수정, 키는 변경 불가) |
| `…/settings/fields` | `fields/page.tsx` | 지금 작업 공간의 필드 세트 — 고정 필드(잠김) · 공간 필드(프리셋에서 온 것 포함, 순서·제거·출처) · 프로젝트 필드 생성·라이브러리 가져오기·수정·삭제 |
| `…/settings/docs` | `docs/page.tsx` | 산출물 규칙(화면 제목 "산출물 규칙 · 프로젝트 공통" / "· {팀} 공간"): 🔒 기준정보에서 가져온 공통 규칙 · 프로젝트 공통 슬롯 · (`?space=` 면) 공간 슬롯 — 이름·기본 종류·트랙·템플릿·Task 생성 때 폴더 만들기 |
| `…/settings/members` | `members/page.tsx` | 멤버 목록·추가·역할 변경·제거 |
| `…/settings/workflow` | `workflow/page.tsx` (335줄) | 상태 추가·삭제, 상태 전이 매트릭스 |
| `…/settings/git` | `git/page.tsx` (329줄) | Git 저장소 연동·Webhook 정보·최근 활동 |
| `…/settings/automation` | `automation/page.tsx` | 자동화 규칙 목록·생성·편집 |
| `…/settings/space` | `space/page.tsx` | **작업 공간 설정 › 공간 정보**: 이름·설명(공간 관리자도) · 작업 공간 프리셋(최신 이름, 원본 삭제 시 "원본 프리셋 삭제됨" — `hasPresetUpdate` 면 "원본 프리셋(이름) 업데이트 있음" 배지 + [변경사항 반영] 버튼 — `canManage` 만, 결과 토스트: 추가된 상태·필드 수 (V680), 프리셋이 있으면 "원본 프리셋 보기" → `/settings?group=cira` · 공간 관리자 임명(프로젝트 ADMIN, 멤버 select) · 공간 삭제(프로젝트 ADMIN, 기본 공간 불가, Task 남으면 409 사유 토스트) |
| `…/settings/boards` | `boards/page.tsx` | **작업 공간 설정 › 보드·뷰**: 이 공간 보드 목록(이름·유형)·"+ 보드 추가" → `CreateBoardModal`(spaceId)·삭제(확인 창). 컬럼은 보드 화면 |

- 진입: 셸 사이드바의 펼침 묶음(설계 7.2). **프로젝트 설정**(모든 멤버에게 보임, 편집은 프로젝트 ADMIN) → 기본 정보·멤버·Git 연동·자동화, 팀 아래 **공간 설정**(`space.canManage` = 프로젝트 ADMIN 또는 그 공간 관리자) → 공간 정보·워크플로·필드·보드·뷰·산출물 규칙(링크에 `?space=`). 설정 화면에서도 사이드바는 같은 트리(메뉴를 갈아끼우지 않음) — 다른 팀 설정·팀 보드·Task 로 바로 이동. URL 직접 진입은 막지 않고 권한은 백엔드가 검사합니다. 지금 공간 = URL `?space=`(없으면 기본 공간).

## 화면 구성
```
settings/layout.tsx
├── PageHeader (프로젝트 / {이름}(→ 종합 현황) · 제목 = 범위: "프로젝트 설정" 또는 "{팀} · 공간 설정")
├── 권한 없으면 "읽기 전용입니다…" 안내 + 본문을 <fieldset disabled> 로 감쌈 (프로젝트 설정 = ADMIN 아님, 공간 설정 = canManage 아님. 불러오는 동안은 잠그지 않음, layout.test.tsx)
├── (설정 메뉴는 CIRA 셸 사이드바의 펼침 묶음: [프로젝트 설정] 기본 정보 / 멤버 / Git 연동 / 자동화 · 팀 › [공간 설정] 공간 정보 / 워크플로 / 필드 / 보드 · 뷰 / 산출물 규칙)
└── {children}
    ├── (기본)     폼: 이름·설명 + [저장]  (react-hook-form)
    ├── space      이름·설명·프리셋(업데이트 배지·[변경사항 반영])·공간 관리자 select · [저장] · 삭제 카드(ConfirmDialog)
    ├── boards     보드 행(링크·유형·삭제) · [+ 보드 추가] → board/CreateBoardModal
    ├── fields     고정 필드 칩(모든 공간 공통) · "{공간 이름} 작업 공간의 필드" 목록 · [+ 제공 필드 추가] select(기본 필드만) · [+ 라이브러리에서 가져오기] → issue/FieldLibraryDialog · [+ 새 필드 만들기] → settings/CustomFieldModal · 삭제 Dialog
    ├── docs       Task 타입 select · 슬롯 행(폴더 이름·종류·트랙·자동 생성·위/아래·삭제·템플릿) · [+ 슬롯 추가] [저장]
    ├── members    MemberTable + {showAdd && <AddMemberModal/>}           → project 카드
    ├── workflow   AddStatusForm · 상태 목록 · TransitionMatrix (페이지 내부 컴포넌트)
    ├── git        저장소 목록 · 등록 폼 · WebhookModal · CopyButton · 최근 활동 (페이지 내부 컴포넌트)
    └── automation AutomationRuleCard × n + {modalOpen && <AutomationRuleModal/>}  → project 카드
```
**layout에 사이드 내비를 두는 패턴**입니다(reports는 상단 서브탭, settings는 좌측 사이드).

## 데이터
| 화면 | 훅 | queryKey |
|---|---|---|
| 기본 | `useProject`, `useUpdateProject` | `["projects", projectId]` |
| space | `useCurrentSpace`, `useProjectMembers`, `useUpdateSpace`, `useDeleteSpace`, `useSyncPreset` | `["spaces", projectId]`, `["projects", projectId, "members"]` |
| boards | `useCurrentSpace`, `useBoards(projectId, spaceId)`, `useDeleteBoard` | `["boards", projectId, spaceId]` |
| fields | `useCurrentSpace`, `useProjectFields`, `useFieldCatalog`, `useReplaceProjectFields`, `useSave/DeleteProjectField`, `useFieldLibrary`, `useImportToProject` (spaceId 전달) | `["project-fields", projectId, spaceId]`, `["field-catalog"]`, `["field-library", projectId]` |
| docs | `useIssueTypes`, `useDocRules`, `useSaveDocRules`, `useCurrentSpace`, `useSpaceDocRules`, `useSaveSpaceDocRules`, `useImportDocRules` | `["issueTypes"]`, `["docRules", projectId]`, `["space-doc-rules", spaceId]` |
| members | `useProjectMembers`, `useAdd/UpdateRole/RemoveProjectMember` | `["projects", projectId, "members"]` |
| workflow | `useCurrentSpace`, `useWorkflowStatuses`, `useCreate/DeleteWorkflowStatus`, `useWorkflowTransitions`, `useUpdateWorkflowTransitions` (spaceId 전달) | `[…, "workflow", "statuses" \| "transitions", spaceId]` |
| git | `useGitRepos`, `useRegister/DeleteGitRepo`, `useGitActivity` | `["git-repos", projectId]`, `["git-activity", projectId]` |
| automation | `useAutomationRules`, `useCreate/UpdateAutomationRule`, (카드) `useDeleteAutomationRule`, `useRuleExecutions` | `["automation-rules", projectId]` |

## 기능 (L4)
### 기본 정보
- 이름(필수)·설명을 수정합니다. 프로젝트 키는 읽기 전용입니다. 프로젝트에는 타입이 없습니다(V660) — 워크플로·필드·보드는 작업 공간마다, 프리셋은 공간을 만들 때만 고릅니다. 저장 결과는 토스트로 알립니다. 테스트 `page.test.tsx`.
### 필드
- 고정 4개만 끌 수 없습니다. 프리셋에서 복사된 필드도 공간 필드라 빼고 순서를 바꿀 수 있습니다(V650, 기준정보 프리셋을 바꿔도 이 공간에는 반영되지 않음). 목록에서 숨기는 것은 각자 Task 목록의 [컬럼]입니다.
- 추가 필드: 기본 필드를 고르거나(`replaceProjectFields`, 전체 교체), 라이브러리(전역 + 이 타입의 필드)에서 가져오거나(복사본 생성), 프로젝트 필드를 새로 만듭니다(만들면 바로 추가 필드). 위/아래로 순서, 기본 필드는 [제거], 사용자 정의 필드는 `canEdit`(만든 사람·프로젝트 ADMIN)일 때만 [수정]·[삭제] — 모든 Task 의 값도 삭제, 확인 다이얼로그. 가져온 필드는 "'원본'에서 가져옴"(원본이 지워졌으면 "원본 삭제됨"). 서버 오류 메시지는 토스트로.
### 문서 관리
- 3단계(V650): [기준정보에서 가져오기] → `POST /v1/projects/{id}/doc-rules/import` 로 전사 공통 규칙을 🔒 잠금 복사(이미 가져온 것·같은 폴더 이름은 건너뜀). 잠금·상위 범위 규칙은 위에 읽기 전용으로 보이고 같은 폴더 이름으로 덮을 수 없습니다. `?space=` 로 기본 공간이 아닌 공간을 골랐으면 그 공간 슬롯을 편집합니다(`PUT /v1/spaces/{spaceId}/doc-rules/{issueTypeId}`, 프로젝트 ADMIN 또는 공간 관리자).
- 타입을 고르고 슬롯을 편집한 뒤 [저장] → `PUT /v1/projects/{id}/doc-rules/{issueTypeId}` 로 그 타입 목록을 통째로 바꿉니다(프로젝트 ADMIN, 아니면 403 토스트). 같은 폴더 이름 두 번·빈 이름은 저장 불가. 자동 생성을 끈 슬롯은 첫 파생 때 폴더가 생깁니다. 슬롯은 Task 상세 "연결 문서 & 계보"의 `+ 폴더` 버튼이 됩니다.
### 멤버
- 현재 사용자가 ADMIN일 때만 역할 변경과 제거를 할 수 있습니다(`isAdmin` prop). MemberTable은 결과 메시지를 `onSuccess`/`onError`로 페이지에 넘기고, 페이지가 토스트를 띄웁니다.
### 워크플로우
- **상태:** 이름과 카테고리로 추가하고, `useConfirm` 확인 창으로 확인한 뒤 삭제합니다.
- **전이 매트릭스:** from 상태 × to 상태 체크박스로 허용할 전이를 정하고 한 번에 저장합니다(`enabledPairs`). 여기서 정한 규칙이 [이슈 상세](../issues/AGENTS.md)의 상태 버튼을 결정합니다.
- 지금 작업 공간의 상태·전이입니다. 프로젝트 ADMIN 또는 그 공간 관리자만 편집할 수 있습니다(다른 공간의 상태로 전이를 만들면 400).
### Git 연동
- 저장소를 등록합니다. 입력은 provider(GITHUB/GITLAB), 저장소 이름, URL, access token입니다.
- 등록한 저장소의 Webhook URL과 secret을 모달로 보여 주고, 복사 버튼을 제공합니다. 최근 커밋과 PR 활동 목록도 보여 줍니다.
### 자동화
- 규칙은 트리거와 액션으로 이루어집니다(`TRIGGER_LABEL`, `ACTION_LABEL`). 카드에서 편집, 삭제, 실행 이력을 확인할 수 있습니다.
- 생성과 편집은 같은 모달에서 하며, mutation은 페이지가 `onSubmit`으로 처리합니다.

## 주의·예외
- automation과 git 페이지는 `lib/api`를 직접 import합니다(타입·상수 목적 포함).
- 삭제 확인은 `ui/ConfirmDialog` 의 `useConfirm`(git, workflow, MemberTable, AutomationRuleCard).
- 행 단위 동작(상태·보드·자동화 규칙의 삭제·수정·이력)은 `Button variant="ghost" size="sm"`, 삭제는 hover 때만 빨강(`hover:bg-red-50 hover:text-red-600`). 도움말 작은 글씨는 `text-slate-500`(AA 대비).
- git과 workflow 페이지는 300줄이 넘고 내부 컴포넌트를 여러 개 가지고 있습니다. 분리 대상입니다.
