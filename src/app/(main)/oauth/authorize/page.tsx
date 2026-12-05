import OAuthConsent from "@/components/auth/OAuthConsent";

/**
 * 외부 AI(Claude Web·ChatGPT 등) OAuth 동의 화면. 미로그인이면 미들웨어가 /login?callbackUrl= 로 보낸다(/oauth 는 protected).
 * 쿼리는 RFC 6749 + PKCE 그대로: client_id, redirect_uri, response_type=code, code_challenge(_method=S256), scope, state
 */
export default async function OAuthAuthorizePage({searchParams}: {
    searchParams: Promise<Record<string, string | undefined>>;
}) {
    const q = await searchParams;
    return (
        <OAuthConsent
            clientId={q.client_id ?? ""}
            redirectUri={q.redirect_uri ?? ""}
            responseType={q.response_type ?? ""}
            scope={q.scope}
            state={q.state}
            codeChallenge={q.code_challenge ?? ""}
            codeChallengeMethod={q.code_challenge_method ?? ""}
        />
    );
}
