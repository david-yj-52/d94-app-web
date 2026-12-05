# L3 · 화면: 보드 (CIRA)

> 계층: [L1](../../../../../../../AGENTS.md) › [L2 app](../../../../../AGENTS.md) › [L3 projects](../../AGENTS.md) › **L3 boards**
> 컴포넌트 카드: [board](../../../../../../components/board/AGENTS.md)

## 개요
| URL | 파일 | 설명 |
|---|---|---|
| `/cira/projects/:projectId/boards` | `page.tsx` | 보드가 있으면 첫 보드로 `router.replace`, 없으면 빈 상태 + 생성 |
| `/cira/projects/:projectId/boards/:boardId` | `[boardId]/page.tsx` | 보드 선택 + 칸반 보드 |

## 화면 구성
```
boards/page.tsx
├── 빈 상태 "보드가 없습니다." + [+ 보드 생성]
└── {showCreate && <CreateBoardModal onSuccess={(id) => router.push(…/boards/id)}/>}

boards/[boardId]/page.tsx
├── 브레드크럼 + 보드 선택 <select> (useBoards 목록) + [+ 보드 생성]
├── KanbanBoard boardId projectId          → board 카드 (Column · Card · AddColumnModal 포함)
│   └── 빠른 필터: 보드 검색 · 내 이슈만 · Feature 필터 (filterColumns, useFeatures)
└── {showCreate && <CreateBoardModal/>}
```

## 데이터
- `useBoards(projectId, spaceId)` → `["boards", projectId, spaceId]` (지금 작업 공간 `useCurrentSpace`, 새 보드도 그 공간에 — `CreateBoardModal spaceId`), `useBoardDetail(boardId)` → `["board", boardId]`
- 쓰기: `useMoveIssue`, `useAdd/Update/DeleteColumn`, `useCreate/DeleteBoard`

## 기능 (L4)
### 이슈 드래그 앤 드롭
- 카드를 다른 컬럼이나 다른 위치로 끌어 놓으면 `useMoveIssue`가 호출됩니다. 컬럼 이동은 곧 상태 변경을 뜻합니다.
- 드래그 중에는 컬럼 하이라이트(`isDragOver`)와 삽입 위치선(`showDropBefore`)을 표시합니다.
- 카드를 들었다가 제자리(자기 카드 위)에 놓으면 아무 요청도 보내지 않고 순서도 바꾸지 않습니다.
### 컬럼 관리
- 컬럼 추가와 이름 편집은 AddColumnModal로, 삭제는 컬럼 메뉴에서 합니다. 컬럼·보드 삭제 확인은 `useConfirm`("컬럼 삭제"·"보드 삭제", 빨간 [삭제]).
### 작업 공간 (V650)
- 보드는 작업 공간 소유입니다. 목록은 지금 공간(`?space=`, `useCurrentSpace`)의 보드(`useBoards(projectId, spaceId)`)이고, 첫 보드로 넘길 때도 `?space=` 를 잇습니다(공간 목록을 받아 `spaceId` 가 정해진 뒤에만 이동 — 새로고침·공유 링크에서 다른 팀 보드로 튀지 않게). 보드 select·새 보드·보드 삭제 후 이동도 `withSpace` 로 `?space=` 를 유지합니다. 공간은 셸 사이드바의 팀 트리에서 바꿉니다. 보드·컬럼 추가·수정은 프로젝트 ADMIN 또는 공간 관리자만(백엔드 403).
### 보드 전환·생성
- select로 다른 보드를 고르면 URL이 바뀝니다. 새 보드를 만들면 생성된 보드로 이동합니다.

## 주의·예외
- DnD를 라이브러리 없이 HTML5 API로 구현했습니다. 모바일 터치는 DnD 대신 카드 "이동" 메뉴로 컬럼을 옮깁니다.
