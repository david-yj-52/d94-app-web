// 서버 전용. 켜진 소셜 제공자 (auth.ts 와 같은 조건) — 화면에 버튼을 보일지 정한다
export type SocialProviderId = "google" | "github";

export function enabledSocialProviders(): SocialProviderId[] {
    return [
        ...(process.env.AUTH_GOOGLE_ID ? ["google" as const] : []),
        ...(process.env.AUTH_GITHUB_ID ? ["github" as const] : []),
    ];
}
