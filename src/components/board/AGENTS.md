# L2 · board 컴포넌트

> 계층: [L1](../../../AGENTS.md) › [L2 components](../AGENTS.md) › **board**
> 사용 화면: [boards](../../app/(cira)/cira/projects/[projectId]/boards/AGENTS.md)

구성: `KanbanBoard` → `KanbanColumn` → `KanbanCard`. 드래그 앤 드롭은 라이브러리 없이 **HTML5 Drag and Drop API**로 직접 구현했습니다.

### KanbanBoard — `@/components/board/KanbanBoard`
```ts
{ boardId: string; projectId: string }
```
- 상단 빠른 필터: "보드 검색"(키·제목)과 "내 이슈만"(세션 이메일 = 담당자 이메일, 대소문자 무시), "Feature 필터" select(V680, `useFeatures(projectId, 지금 공간)` — 이 팀이 참여한 공통 + 이 팀 단위. 공통을 고르면 그 아래 단위 Feature 카드도). 계산은 `boardFilters.ts`의 `filterColumns(columns, {mineEmail, keyword, featureIds})` 이고 빈 컬럼도 남깁니다(`boardFilters.test.ts`).
- 모바일: 컬럼 폭 85vw + 가로 snap. HTML5 DnD 는 터치에서 동작하지 않으므로 카드의 "이동" 메뉴(`md:hidden`)가 `useMoveIssue({issueId, data: {targetColumnId}})` 를 부릅니다.
- 보드 상세를 조회하고(`useBoardDetail`), 이슈 이동(`useMoveIssue`), 컬럼 삭제(`useDeleteColumn`), 보드 삭제(`useDeleteBoard`)를 처리합니다. 두 삭제 모두 `ui/ConfirmDialog` 의 `useConfirm` 으로 먼저 확인합니다(보드 삭제 성공 시 지금 작업 공간의 보드 목록으로 — `useCurrentSpace().withSpace`). 보드 `···`(aria-label "보드 메뉴")는 `ui/DropdownMenu`.
- 드래그 상태(드래그 중인 이슈, 드롭 대상 컬럼, 삽입 위치)를 이 컴포넌트가 들고 있다가 하위 컬럼에 props로 내려 줍니다.
- 컬럼 추가·편집 시 `AddColumnModal`을 엽니다.
- 드롭 규칙: 카드 위 dragover → `beforeIssueId` = 그 카드, 컬럼 빈 곳 → 기준 없음(끝에 붙음). `afterIssueId` 는 보내지 않습니다. 순서 계산은 `useMoveIssue` 의 낙관적 갱신입니다(`KanbanBoard.test.tsx`, `useBoards.test.ts`).
- 카드를 제자리에 놓으면(`beforeIssueId` 가 자기 자신) 이동 요청을 보내지 않습니다 → [test-report](../../../docs/test-report.md)
```tsx
<KanbanBoard boardId={boardId} projectId={projectId}/>
```

### KanbanColumn — `@/components/board/KanbanColumn` (KanbanBoard 내부 전용)
```ts
{ column: BoardColumnResponse; projectId: string; isDragOver: boolean; draggingIssueId: string | null; dropBeforeIssueId: string | null;
  onDrop; onDragOver; onDragLeave; onIssueDragStart; onIssueDragOver;   // (e: React.DragEvent, ...) => void
  onEditColumn?: (column) => void; onDeleteColumn?: (columnId: string) => void;
  moveTargets?: {id: string; columnNm: string}[]; onMoveTo?: (issueId: string, targetColumnId: string) => void }
```
- 표현(presentational) 컴포넌트입니다. 상태가 없고 이벤트만 위로 전달합니다.

### KanbanCard — `@/components/board/KanbanCard` (KanbanColumn 내부 전용)
```ts
{ issue: BoardIssueResponse; projectId: string; isDragging: boolean; showDropBefore: boolean;
  onDragStart: (e) => void; onDragOver: (e, issueId: string) => void;
  moveTargets?: {id: string; columnNm: string}[]; onMoveTo?: (targetColumnId: string) => void }
```
- 이슈 카드입니다(제목 → 유형 아이콘·키·우선순위·담당자 아바타, `cira/ui/Badges`). 공통 Feature 에 연결된 카드는 제목 위에 `CommonFeatureBadge`("공통 · KEY", `useCommonFeatures`) — 순서(rank)는 바꾸지 않습니다. 제목을 누르면 이슈 상세로 이동합니다. `onMoveTo` 가 있으면 모바일에서 "이동" 메뉴(`ui/DropdownMenu`)를 보여 줍니다. `showDropBefore`가 true면 카드 위에 삽입 위치선이 표시됩니다.

### CreateBoardModal — `@/components/board/CreateBoardModal`
```ts
{ projectId: string; spaceId?: string; onClose: () => void; onSuccess?: (boardId: string) => void }
```
- `ui/Dialog` + `FormField`. 이름 + 보드 유형(칸반·스크럼) select. `spaceId` 의 작업 공간에 만듭니다(없으면 기본 공간 — 화면은 지금 공간을 넘깁니다).
- 생성에 성공하면 `onSuccess(newBoardId)`를 호출하고, 부모가 새 보드로 이동합니다.
- 사용처: `boards/page.tsx`(보드가 없을 때), `boards/[boardId]/page.tsx`, `settings/boards`

### AddColumnModal — `@/components/board/AddColumnModal`
```ts
{ boardId: string; editingColumn?: BoardColumnResponse; onClose: () => void; onSuccess?: () => void }
```
- `editingColumn`이 있으면 편집, 없으면 추가합니다(겸용 모달). 사용처는 KanbanBoard입니다.

**재사용 메모:** DnD 로직(드래그 상태와 드롭 위치 계산)이 KanbanBoard에 묶여 있습니다. 다른 화면에서 DnD 정렬이 필요하면 `useDragSort` 같은 훅으로 추출하는 것을 검토하세요.
