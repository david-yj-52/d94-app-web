// SmartFarm PoC 기준정보 → src/app/(main)/smartfarm-poc/AGENTS.md

/** 연결 종류: 유체 배관 · 공기 덕트 · 전력선 · 제어 신호선 */
export type ConnectionKind = "fluid" | "air" | "power" | "signal";

/** 형상을 바꾸는 파라미터 (단위: m, 도) */
export interface SmartFarmParams {
    width: number;
    depth: number;
    height: number;
    tiers: number;
    portsPerTier: number;
    /** 갠트리 X 위치 (본체 중심 기준, m) */
    gantryX: number;
    /** 갠트리 Z(수직) 캐리지 높이 (바닥 기준, m) */
    gantryZ: number;
    /** AR4 MK5 관절 각도 J1~J6 (도) */
    armJoints: [number, number, number, number, number, number];
}

/** 계층 노드. 깊이 0 = 구역(Zone), 1 = 컴포넌트, 2 = 부품 */
export interface FarmNode {
    id: string;
    name: string;
    role?: string;
    spec?: string;
    children?: FarmNode[];
}

export interface FarmConnection {
    id: string;
    kind: ConnectionKind;
    from: string;
    to: string;
    label?: string;
}

export interface SmartFarmConfig {
    params: SmartFarmParams;
    zones: FarmNode[];
    connections: FarmConnection[];
}
