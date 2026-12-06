import apiClient from "./client";
import type {AuthorizeParams, OAuthClientInfo, OAuthConnection, SocialLinks} from "@/types/oauth";

/** redirect_uri 가 등록값과 다르면 400 (그때는 redirect 하지 않고 오류를 보여야 한다) */
export async function getOAuthClient(clientId: string, redirectUri: string): Promise<OAuthClientInfo> {
    const res = await apiClient.get(`/v1/oauth/clients/${encodeURIComponent(clientId)}`, {params: {redirect_uri: redirectUri}});
    return res.data.data;
}

/** 승인 → 브라우저를 보낼 redirect_uri?code=&state= */
export async function approveOAuth(p: AuthorizeParams): Promise<string> {
    const res = await apiClient.post("/v1/oauth/authorize", p);
    return res.data.data.redirectUrl;
}

export async function getOAuthConnections(): Promise<OAuthConnection[]> {
    const res = await apiClient.get("/v1/oauth/tokens");
    return res.data.data ?? [];
}

export async function disconnectOAuth(familyId: string): Promise<void> {
    await apiClient.delete(`/v1/oauth/tokens/${encodeURIComponent(familyId)}`);
}

// ---------------------------------------------------------------- 계정 연동 (소셜)

export async function getSocialLinks(): Promise<SocialLinks> {
    const res = await apiClient.get("/v1/account/oauth-links");
    return res.data.data;
}

export async function unlinkSocial(provider: string): Promise<SocialLinks> {
    const res = await apiClient.delete(`/v1/account/oauth-links/${provider}`);
    return res.data.data;
}

/** 소셜 전용 가입자 비밀번호 최초 설정. 본문은 암호화 봉투 (purpose=register) */
export async function setInitialPassword(enc: unknown): Promise<SocialLinks> {
    const res = await apiClient.post("/v1/account/password", {enc});
    return res.data.data;
}
