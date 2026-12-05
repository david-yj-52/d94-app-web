# L2 · smartfarm 컴포넌트 🧪

> 계층: [L1](../../../AGENTS.md) › [L2 components](../AGENTS.md) › **smartfarm**
> 사용 화면: [smartfarm-poc](../../app/(main)/smartfarm-poc/AGENTS.md). 이 모듈 밖에서 import 하지 않습니다. 형상·좌표는 `src/lib/smartfarm/buildScene.ts`.

### SmartFarmViewport — `@/components/smartfarm/SmartFarmViewport`
```ts
{ config: SmartFarmConfig; selectedId: string | null; onSelect: (id: string | null) => void; ghost: boolean;
  explode: number /* 0~1 */; visibleKinds: ConnectionKind[]; view: { preset: CameraPreset; n: number } }
type CameraPreset = "all" | "front" | "side" | "top" | "robot"
```
- 마운트 때 한 번 `WebGLRenderer`·`PerspectiveCamera`·`OrbitControls`(`three/addons`)·그리드·조명을 만들고, 언마운트 때 모두 `dispose()`. 크기는 `ResizeObserver`.
- `config` 가 바뀌면 `buildScene` 으로 본체 Group 만 교체. `explode`·`ghost`·`selectedId`·`visibleKinds` 는 같은 effect 에서 위치·재질·연결선(`buildConnections`)에 반영.
- `view` 객체가 바뀔 때만 카메라 이동(같은 프리셋을 다시 누르려면 `n` 증가). `selectedId` 가 바뀌면 회전 중심 이동.
- 왼쪽 위에 FPS · `renderer.info.render.calls` (0.5초마다).

### SmartFarmTree — `@/components/smartfarm/SmartFarmTree`
```ts
{ zones: FarmNode[]; selectedId: string | null; onSelect: (id: string) => void }
```
- `flattenNodes` 로 펼친 계층을 깊이별 들여쓰기 버튼 목록으로(모두 펼침). 선택 줄 `aria-current`.

### SmartFarmInspector — `@/components/smartfarm/SmartFarmInspector`
```ts
{ config: SmartFarmConfig; selectedId: string | null; onSelect: (id: string) => void; onChangeParams: (params: SmartFarmParams) => void }
export const KIND_LABEL: Record<ConnectionKind, string>   // 유체·공기·전력·제어
```
- 선택 요소: 경로 · id · 규격 · 하위 개수 · 연결 입출력(상대 이름 클릭 → `onSelect`).
- 기준정보: 숫자 입력 7개(`FIELDS` 의 min·max 로 고정, blur·Enter 반영, `key` 로 고정값 표시), AR4 관절 슬라이더 6개.

### SmartFarmToolbar — `@/components/smartfarm/SmartFarmToolbar`
```ts
{ onPreset: (p: CameraPreset) => void; ghost: boolean; onGhost: (v: boolean) => void; explode: number; onExplode: (v: number) => void;
  visibleKinds: ConnectionKind[]; onKinds: (v: ConnectionKind[]) => void; onReset: () => void }
```
- 카메라 프리셋 5개 · 고스트 토글(`aria-pressed`) · 분해 슬라이더(0~1) · 연결선 종류 칩 4개 · 기준정보 초기화.
