// 외부 AI OAuth 2.1 동의·연결된 앱, 소셜 계정 연동 (d94-query OAuthAppController·SocialAuthController)

/** d94-query OAuthServerService.ClientView */
export interface OAuthClientInfo {
    clientId: string;
    clientName: string;
    scopes: string[];
}

/** 연결된 AI 앱 (계보 = 한 번의 동의로 이어지는 토큰들) */
export interface OAuthConnection {
    familyId: string;
    clientId: string;
    clientName: string;
    scope: string;
    connectedAt: string;
    lastUsedAt: string | null;
}

export interface AuthorizeParams {
    clientId: string;
    redirectUri: string;
    scope?: string;
    codeChallenge: string;
    codeChallengeMethod: string;
    state?: string;
}

export interface SocialLinks {
    hasPassword: boolean;
    links: { provider: "GOOGLE" | "GITHUB"; providerEmail: string | null; linkedAt: string }[];
}

/** 스코프 → 화면 문구 */
export const SCOPE_LABELS: Record<string, string> = {
    "docs:read": "DOCS 노트·폴더·Task 읽기",
    "docs:write": "DOCS 노트·폴더·Task 읽기·쓰기",
    "cira:read": "CIRA 프로젝트·이슈·위키 읽기",
    "cira:write": "CIRA 프로젝트·이슈·위키 읽기·쓰기",
    offline_access: "로그아웃 상태에서도 계속 접근 (최대 30일, 언제든 연결 해제 가능)",
};
