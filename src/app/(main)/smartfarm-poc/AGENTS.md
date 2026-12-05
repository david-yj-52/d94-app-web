# L3 · 화면: SmartFarm PoC (3D 뷰어)

> 계층: [L1](../../../../AGENTS.md) › [L2 app](../../AGENTS.md) › **L3 smartfarm-poc**

## 개요
- **URL:** `/smartfarm-poc` → `/smartfarm-poc/3d` redirect · **파일:** `layout.tsx`(헤더 + 서브 탭, 클라이언트), `page.tsx`(redirect), `3d/page.tsx`(클라이언트, 조립)
- **목적:** 스마트팜 본체(약 1.7 × 1.55 × 2.05 m)의 구역 → 컴포넌트 → 부품 계층과 연결(유체·공기·전력·제어)을 3D 디지털 트윈으로 보고, 기준정보(치수·재배단·포트·갠트리 위치·AR4 관절)를 바꿔 형상 변화를 확인합니다. 화장실·방 등 주변 공간은 그리지 않습니다. 계획: d94 Docs `SmartFarm PoC 모델서비스 기획 및 개발 계획서 (3D 모델링 프로토타입)` · `SmartFarm PoC 개발 방향 (3D 모델링 프로토타입)`.
- **진입:** 홈 대시보드 "실험 모듈 › SmartFarm PoC" 카드 (`ApHeader` 메뉴에는 없음)
- **접근:** 보호 경로 (`routeAccess.ts` `PROTECTED_PREFIXES`)
- **서브 탭:** `layout.tsx` 의 `TABS` 배열. 화면을 추가하면 항목만 늘립니다(현재 `3D 뷰어` 1개).

## 화면 구성
```
smartfarm-poc/layout.tsx  제목 + TABS
└── 3d/page.tsx   (config · selectedId · ghost · explode · visibleKinds · view 상태, 조립)
    ├── SmartFarmToolbar     카메라 프리셋 · 고스트 · 분해 슬라이더 · 연결선 종류 · 기준정보 초기화
    └── grid (lg: 220px · 1fr · 300px, 높이 100vh-230px / 모바일은 세로로 쌓고 뷰포트 60vh)
        ├── SmartFarmTree        좌측 계층 트리
        ├── SmartFarmViewport    중앙 3D (FPS · draw calls 표시)
        └── SmartFarmInspector   우측 선택 요소 상세 + 기준정보 편집
```
컴포넌트 카드: [smartfarm](../../../components/smartfarm/AGENTS.md)

## 데이터
- 백엔드·훅·API 없음. 기준정보는 `src/lib/smartfarm/defaultConfig.ts` 의 `DEFAULT_CONFIG` 를 `3d/page.tsx` 의 `useState` 에 둡니다. **새로고침하면 기본값으로 돌아갑니다**(저장 안 함).
- 형상은 `src/lib/smartfarm/buildScene.ts` `buildScene(config)` 가 만듭니다(순수 함수, 테스트 `smartfarm.test.ts`). 타입 `src/types/smartfarm.ts`.
- 저장이 필요해지면(계획): d94-query 기준정보 API + `lib/api/smartfarm.ts` + `hooks/useSmartFarm.ts` + mock 라우트를 만들고 `page.tsx` 의 `useState` 를 훅으로 바꿉니다.

## 기능 (L4)
### 선택 (트리 ↔ 3D)
- 트리 줄 클릭 또는 3D 클릭(드래그 4px 이하) → `selectedId`. 3D 클릭은 맞은 메시에서 부모로 올라가 처음 만나는 `userData.nodeId`(`nodeIdOf`).
- 구역·컴포넌트를 고르면 그 아래 메시 전체가 파랗게 강조되고(`meshesByNode`), 회전 중심이 그 묶음의 중심으로 옮겨집니다. 빈 곳 클릭 → 선택 해제.
- 인스펙터에 경로·id·규격·하위 개수·연결 입출력 목록. 연결 상대 이름을 누르면 그쪽을 선택합니다.

### 기준정보 편집
- 숫자 7개(가로·깊이·높이·재배단 수·단당 포트 수·갠트리 X·Z)는 포커스를 벗어나거나 Enter 때 반영, 범위 밖이면 범위로 고정. AR4 관절 J1~J6 는 슬라이더(-180~180°) 즉시 반영.
- 바뀌면 본체 Group 만 새로 만들고 이전 geometry·material 을 `dispose()` 합니다(카메라 유지). 갠트리는 레일 범위로 다시 제한됩니다.
- "기준정보 초기화" → `DEFAULT_CONFIG`.

### 보기 도구
- 카메라 프리셋: 전체·정면·측면·상단·로봇(갠트리 캐리지 쪽). 세로로 긴 화면은 거리를 늘려 본체가 잘리지 않게 합니다.
- 고스트: 선택 안 된 메시를 투명(0.2)하게. 분해: 구역별 방향(`ZONE_EXPLODE_DIR`)으로 최대 0.6 m 이동, 연결선도 다시 계산. 연결선 종류별 표시 토글(색은 `CONNECTION_COLORS`, 본체에 가려지지 않게 depthTest 끔).

## 주의·예외
- 부품은 일반 Mesh(~110 draw calls). 60 FPS 아래로 떨어지면 포트·노즐만 `InstancedMesh` 로(그때 `instanceId → nodeId` 매핑 필요).
- 툴바 연결선 색 점은 3D 색과 같은 동적 값이라 인라인 style 을 씁니다(예외, 주석 있음).
