// 외부 AI OAuth 동의·연결된 앱, 소셜 계정 연동 mock — router.ts 가 registerOAuthMock(on) 으로 등록한다. dev 서버 재시작 시 초기화.
// 동의 화면 확인용: 어떤 client_id 든 "Mock AI App" 으로 보이고, 승인하면 redirect_uri?code=mock-code 로 보낸다
import type {MockResult} from "./router";
import type {OAuthConnection, SocialLinks} from "@/types/oauth";

type Ctx = { params: Record<string, string>; query: URLSearchParams; body: Record<string, unknown> };
type On = (method: string, pattern: string, h: (ctx: Ctx) => MockResult | Promise<MockResult>) => void;

const ok = (data: unknown): MockResult => ({status: 200, body: {success: true, data}});
const SCOPES = ["docs:read", "docs:write", "cira:read", "cira:write", "offline_access"];

let connections: OAuthConnection[] = [];
const links: SocialLinks = {hasPassword: true, links: []};

export function registerOAuthMock(on: On) {
    on("GET", "/v1/oauth/clients/:clientId", ({params}) =>
        ok({clientId: params.clientId, clientName: "Mock AI App", scopes: SCOPES}));
    on("POST", "/v1/oauth/authorize", ({body}) => {
        const url = new URL(String(body.redirectUri));
        url.searchParams.set("code", "mock-code");
        if (body.state) url.searchParams.set("state", String(body.state));
        connections = [{
            familyId: `fam-${connections.length + 1}`, clientId: String(body.clientId), clientName: "Mock AI App",
            scope: String(body.scope ?? SCOPES.join(" ")), connectedAt: new Date().toISOString().slice(0, 19), lastUsedAt: null,
        }, ...connections];
        return ok({redirectUrl: url.toString()});
    });
    on("GET", "/v1/oauth/tokens", () => ok(connections));
    on("DELETE", "/v1/oauth/tokens/:familyId", ({params}) => {
        connections = connections.filter((c) => c.familyId !== params.familyId);
        return {status: 204};
    });
    on("GET", "/v1/account/oauth-links", () => ok(links));
    on("DELETE", "/v1/account/oauth-links/:provider", ({params}) => {
        links.links = links.links.filter((l) => l.provider !== params.provider);
        return ok(links);
    });
    on("POST", "/v1/account/password", () => {
        links.hasPassword = true;
        return ok(links);
    });
}
