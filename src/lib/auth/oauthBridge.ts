// 서버 전용 (NextAuth 콜백). 소셜 프로필을 OAUTH_BRIDGE_SECRET 으로 서명해 d94-query 로 보낸다 — 브라우저가 프로필을 위조하지 못하게
// 서명 = hex(HMAC-SHA256(secret, "bridge:" + timestamp + "." + body)). d94-query SocialAuthService.verifyBridge 와 짝
import {createHmac} from "node:crypto";

export type SocialProvider = "GOOGLE" | "GITHUB";

export interface SocialProfile {
    provider: SocialProvider;
    providerUserId: string;
    email: string | null;
    /** 제공자가 확인한 이메일인지. false 면 d94-query 가 가입·연계를 거절한다 */
    emailVerified: boolean;
    name?: string | null;
    avatarUrl?: string | null;
}

export function bridgeHeaders(body: string, secret: string, now = Date.now()): Record<string, string> {
    const ts = String(Math.floor(now / 1000));
    return {
        "Content-Type": "application/json",
        "X-OAuth-Bridge-Timestamp": ts,
        "X-OAuth-Bridge-Signature": createHmac("sha256", secret).update(`bridge:${ts}.${body}`).digest("hex"),
    };
}

/** 서명한 POST. secret 이 없으면 소셜 로그인 비활성 → null */
export async function bridgePost(path: string, profile: SocialProfile, accessToken?: string): Promise<Response | null> {
    const secret = process.env.OAUTH_BRIDGE_SECRET;
    if (!secret) return null;
    const body = JSON.stringify(profile);
    const headers = bridgeHeaders(body, secret);
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return fetch(`${process.env.BACKEND_URL}${path}`, {method: "POST", headers, body, cache: "no-store"});
}

/** GitHub 은 프로필에 확인 여부가 없다 → /user/emails 에서 primary && verified 이메일 */
export async function githubVerifiedEmail(accessToken: string | undefined): Promise<string | null> {
    if (!accessToken) return null;
    const res = await fetch("https://api.github.com/user/emails", {
        headers: {Authorization: `Bearer ${accessToken}`, Accept: "application/vnd.github+json"},
        cache: "no-store",
    });
    if (!res.ok) return null;
    const emails = await res.json() as { email: string; primary: boolean; verified: boolean }[];
    return emails.find((e) => e.primary && e.verified)?.email ?? null;
}
