// CIRA 작업 공간(Space) · 2단계 Feature — d94-query SpaceDto / IssueService.FeatureNode 와 필드명이 같다 (V650).
import type {IssueResponse} from "@/types/issue";

export interface Space {
    id: string;
    projectId: string;
    name: string;
    key: string;
    description: string | null;
    /** 만들 때 고른 프리셋(기준정보 작업 공간 프리셋) ID. 이름이 바뀌어도 이 ID 로 이어진다 */
    presetTypeId: string | null;
    adminUserId: string;
    adminNm: string | null;
    isDefault: boolean;
    sortOrd: number;
    /** 현재 사용자가 프로젝트 ADMIN 이거나 이 공간 관리자 */
    canManage: boolean;
    /** 프리셋 최신 이름 (원본 삭제 시 "원본 프리셋 삭제됨", 빈 공간 null) — V680 */
    presetName: string | null;
    presetVersion: number | null;
    appliedPresetVersion: number | null;
    /** 마지막 반영 뒤 프리셋 상태·보드 유형·필드 세트가 바뀌었다 → syncPreset */
    hasPresetUpdate: boolean;
}

/** 프리셋 반영 결과: 새로 붙인 상태 이름·필드 수 */
export interface PresetSyncResult {
    space: Space;
    addedStatuses: string[];
    addedFields: number;
}

/** presetTypeId 없음 = 빈 공간(To Do → In Progress → Done). adminUserId 없음 = 만든 사람 */
export interface SaveSpace {
    name?: string;
    key?: string;
    description?: string;
    presetTypeId?: string | null;
    adminUserId?: string | null;
    sortOrd?: number;
}

export type FeatureScope = "COMMON" | "UNIT";

/** COMMON 이 항상 먼저. children = 그 공통 Feature 아래 단위 Feature. spaceIds = 공통 Feature 에 참여하는 팀 (V680) */
export interface FeatureNode {
    feature: IssueResponse;
    taskCount: number;
    children: FeatureNode[];
    spaceIds: string[];
}

/** featureId null = Feature 미지정. 단위 Feature 아래 Task 는 상위 공통 Feature 로 합산 */
export interface OverviewCell {
    featureId: string | null;
    spaceId: string;
    todoCount: number;
    inProgressCount: number;
    doneCount: number;
    totalCount: number;
}

/** 프로젝트 종합 뷰: Feature × 팀 매트릭스 */
export interface ProjectOverview {
    spaces: Space[];
    features: FeatureNode[];
    cells: OverviewCell[];
}
