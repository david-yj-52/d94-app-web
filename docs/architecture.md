# 아키텍처

## 개요

web-plate는 UI 학습과 웹 기능 실험장입니다. Next.js 16 App Router 단일 앱 안에 여러 실험 모듈([modules.md](modules.md))이 함께 있습니다.
아래 요청 흐름은 가장 큰 모듈인 **CIRA**의 표준 구조입니다. 비즈니스 데이터는 별도 백엔드(`BACKEND_URL`)에 있습니다.
브라우저는 백엔드를 직접 호출하지 않고 **Next 서버의 프록시 라우트**를 거칩니다. 예외는 없습니다(알림도 프록시로 폴링).
다른 모듈(todo의 Server Actions, Solace의 WebSocket)은 각자의 방식을 실험합니다.

## 요청 흐름

```
[Client Component]
   │  useIssues(projectId)                    src/hooks/useIssues.ts
   ▼
[lib/api/issues.ts]  apiClient.get("/v1/...") src/lib/api/client.ts (baseURL: /api/proxy)
   ▼
[/api/proxy/[...path]]                        src/app/api/proxy/[...path]/route.ts
   │  · getBackendAccessToken(request)로 세션 쿠키에서 토큰을 꺼내 Authorization: Bearer 주입 (서버에서만)
   │  · 메서드(GET/HEAD/POST/PUT/PATCH/DELETE)·쿼리·본문을 그대로 전달, 응답 상태·헤더·본문을 그대로 반환
   │  · DEV_MOCK_API=true 이면 src/lib/mock/router.ts 로 응답
   ▼
[UMD server]  ${BACKEND_URL}/v1/...  (AP-01 :8081, JWT 사전 확인)
   │  Redis Stream ↔ UMD local (Home PC) — 경로·헤더·본문·상태를 그대로 전달
   ▼
[Backend]  /v1/...   →  { success, data }
```

- **`BACKEND_URL`은 현재 UMD(server) 주소입니다.** UMD 는 투명 프록시라서 백엔드를 서버에 직접 올리면 `BACKEND_URL`만 백엔드 주소로 바꾸면 됩니다.
- UMD 자체 오류는 HTTP 상태(401/413/502/503/504)와 진단용 `X-Umd-Error` 헤더로 옵니다. UI 는 상태코드로 처리하고 `X-Umd-Error`에 의존하지 않습니다.
- 통신 규칙(상태코드별 처리, 재시도, 타임아웃, 프록시 라우트 정비 사항): [UMD ui-guide](https://github.com/david-yj-52/d94-app-umd/blob/main/docs/integration/ui-guide.md)

### 프록시 라우트 동작 (`src/app/api/proxy/[...path]/route.ts`)

UMD ui-guide §5 정비안을 따른 투명 프록시입니다.

| 항목 | 동작 |
|---|---|
| 메서드 | `GET`, `HEAD`, `POST`, `PUT`, `PATCH`, `DELETE` |
| 요청 헤더 | `accept`, `accept-language`, `content-type`, `if-none-match`, `if-modified-since`, `idempotency-key`, `x-forwarded-for` 전달 + 세션 토큰으로 `authorization` |
| 요청 본문 | 원본 스트림 그대로 (`duplex: "half"`) |
| 응답 | 상태·헤더(`X-Trace-Id`, `Location` 등)·본문 그대로. hop-by-hop·`content-length`·`content-encoding` 은 제거. 204·205·304·HEAD 는 본문 없음 |
| 타임아웃 | 35초 (`AbortSignal.timeout`) → 504. 연결 실패 → 502 |
| mock | `DEV_MOCK_API=true` 이면 mock 결과를 반환 (204 등 본문 없는 상태 지원) |

- 백엔드 오류 응답(4xx·5xx)도 상태와 본문을 바꾸지 않고 그대로 전달합니다.
- **로그인·회원가입 자격 증명은 브라우저에서 암호화됩니다** (RSA-OAEP-256 + AES-256-GCM, [ADR 0004](decisions/0004-credential-encryption.md)). 브라우저가 `GET /v1/auth/public-key`로 d94-query 공개키를 받아 `{enc}` 봉투만 보내고, 복호화는 d94-query 만 합니다. 따라서 DevTools·Next 서버·UMD·Redis 구간에 평문 비밀번호가 남지 않습니다. d94-query 는 평문 본문을 400 `AUTH_CREDENTIAL_INVALID`로 거절합니다(`AUTH_CREDENTIAL_ALLOW_PLAINTEXT=true` 일 때만 예외).
- **로그인도 `BACKEND_URL`(UMD) 을 거칩니다.** UMD(server)는 토큰 없는 요청을 401 로 막으므로, UMD 의 `umd.server.public-paths` 에 로그인 경로(예 `/tsh/api/v1/auth/**`)가 있어야 로그인할 수 있습니다.

- 401 응답을 받으면 axios 인터셉터가 세션 refresh(`refreshSession`) 후 원래 요청을 한 번 다시 보내고, 그래도 안 되면 화면을 떠나지 않고 재로그인 모달(`ReauthModal`)을 띄운 뒤 로그인하면 기다리던 요청을 다시 보냅니다 (`src/lib/api/client.ts`·`session.ts`, [ADR 0007](decisions/0007-cira-session-expiry-and-resume-plan.md)). `/v1/auth/*` 요청의 401 은 제외(화면이 직접 처리).
- 프록시는 accessToken 이 만료된 세션이면 백엔드에 보내지 않고 401(`TOKEN_EXPIRED`)을 줍니다(토큰 없는 요청에 d94-query 는 403 을 주기 때문).
- QueryClient 기본값은 `staleTime` 30초, `retry` 1입니다 (`src/components/Providers.tsx`).
- **큰 파일(UMD 상한 요청 1MB·응답 5MB)**: 업로드는 768KB 조각으로 나눠 보내고(Study·CIRA 첨부), CIRA 첨부 다운로드는 `src/app/api/attachments/[id]/route.ts` 가 백엔드에 `Range` 로 4MB씩 요청해 하나의 응답으로 잇습니다. 이 라우트도 `getBackendAccessToken` 으로 토큰을 붙입니다.
- 알림은 SSE 가 아니라 `/api/proxy/v1/notifications`를 30초마다 폴링합니다 (`src/hooks/useNotifications.ts`). 백엔드 토큰을 브라우저에 내리지 않기 위해서이고, UMD 도 스트리밍을 지원하지 않습니다 ([ADR 0005](decisions/0005-backend-token-server-only.md)).

## 인증

| 파일 | 역할 |
|---|---|
| `src/auth.ts` | next-auth v5 설정. Credentials provider는 브라우저가 암호화한 봉투(`enc`)만 받아 **복호화하지 않고** `POST ${BACKEND_URL}/v1/auth/login`에 `{enc}`로 전달하고, 받은 `accessToken`과 응답 `Set-Cookie` 의 `refreshToken`을 JWT에 저장. `jwt` 콜백이 유휴·절대 만료를 검사하고, 세션 update 때 만료가 가까우면 `POST /v1/auth/refresh`(본문 `{refreshToken}` — UMD 가 요청 Cookie 를 버림)로 회전. 로그아웃하면 `POST /v1/auth/logout` 으로 refreshToken 폐기. 평문 email·password 는 받지 않는다(ADR 0004). 표시 이름·이메일은 accessToken 의 `sub`(d94-query 는 이메일). mock 모드(`DEV_MOCK_API`)면 로그인도 mock 이 복호화한다. 로그인·가입 실패 이유(상태, `x-umd-error`, 오류 코드)는 `[auth]` 로 Vercel 런타임 로그에 남긴다 |
| 소셜 로그인 (`src/auth.ts`) | Google·GitHub provider(환경 변수 있을 때만). `signIn` 콜백이 프로필을 `OAUTH_BRIDGE_SECRET` 으로 서명해 `POST /v1/auth/oauth/login` → 성공 토큰을 세션에, 409 `OAUTH_LINK_REQUIRED` 면 `/login/link-oauth`, 미확인 이메일 등은 `/login?error=`. 링크 쿠키(`SOCIAL_LINK_COOKIE`)가 있으면 현재 세션을 유지한 채 `POST /v1/account/oauth-links` 만 하고 설정으로 돌아간다. Credentials `oauth-link` 는 `POST /v1/auth/oauth/link-confirm`(암호화 봉투) |
| `src/next-auth.d.ts` | 세션·JWT 타입 확장. `Session`에는 표시용 `user`만, `JWT`(암호화된 쿠키)에 `accessToken`·`accessTokenExpiresAt`·`refreshToken`·`loginAt`·`lastActiveAt` |
| `src/lib/auth/accessToken.ts` | **서버 전용** `readSessionToken(request)`: 세션 쿠키(JWE)를 **읽기만** 해서 JWT 반환(만료 정책상 끝난 세션이면 null, https·http 쿠키 이름 둘 다 시도). 미들웨어·`/api/proxy`가 사용. `getBackendAccessToken(request)`: accessToken(만료면 undefined), `/api/attachments/[id]`가 사용 |
| `src/lib/auth/sessionPolicy.ts` | 만료 정책 순수 함수. 유휴 30분·절대 12시간·refresh 2분 전 상수, `isSessionExpired`·`isAccessTokenExpired`·`needsRefresh` |

- **백엔드 토큰은 브라우저에 내리지 않습니다** ([ADR 0005](decisions/0005-backend-token-server-only.md)). `GET /api/auth/session` 응답에는 `user.name`·`user.email`·`expires`만 있습니다.
- **세션은 활동 중에는 이어지고, 유휴 30분·로그인 12시간이 지나면 끝납니다** ([ADR 0007](decisions/0007-cira-session-expiry-and-resume-plan.md)). `SessionActivity` 가 키보드·포인터 입력이 있으면 1분에 한 번 세션 update(`{active: true}`)를 보내 `lastActiveAt` 을 갱신하고, 그때 accessToken(15분) 만료가 가까우면 refresh 합니다. 폴링은 활동이 아닙니다. refreshToken 이 없는 세션(UMD 가 쿠키를 넘기지 않을 때)은 예전처럼 accessToken 만료와 함께 끝납니다. `exp`가 없는 mock 토큰은 유휴·절대 만료만 따릅니다.
| `src/app/api/auth/[...nextauth]/` | next-auth 라우트 핸들러 |
| `src/middleware.ts` | 로그인 여부에 따른 리다이렉트. next-auth `auth()` 래퍼를 쓰지 않고 `readSessionToken` 으로 판정(쿠키를 다시 쓰지 않음 — refresh 로 회전된 쿠키를 덮지 않도록) |

`src/middleware.ts` 규칙 (판정은 `src/lib/routeAccess.ts`의 `classifyPath`, 테스트 `routeAccess.test.ts`):
- **보호 경로**: `/cira/**`, `/interface-test`, `/study/**`, `/ayaan/**`, `/settings`, `/docs/**`, `/life-metric/**`, `/infra/**`, `/smartfarm-poc/**`, `/oauth/**`(외부 AI 동의). 비로그인 상태면 `/login?callbackUrl={경로+쿼리}`로 보내고, 세션 쿠키가 남아 있었으면(만료) `reason=expired` 도 붙입니다. 로그인 뒤 `safeCallbackUrl`(내부 경로만)로 검증한 경로로 돌아갑니다. 단 `/cira/register`(예전 가입 경로)는 열어 둡니다.
- **비로그인 전용**: `/login`, `/register`. 로그인 상태면 `/home`으로 보냅니다.
- **예전 CIRA 경로**(`/projects/**`, `/dashboard`, `/search/**`, `/notifications`)는 `next.config.mjs`의 `redirects()`가 미들웨어보다 먼저 `/cira/...`로 영구 redirect합니다(쿼리 유지). d94-query 위키가 만드는 `/issues/{key}` 링크는 `/cira/search?q={key}`로 보냅니다.
- 정적 확장자(png, svg, css, js 등)는 통과시킵니다. `public/` 이미지가 리다이렉트되지 않게 하기 위함입니다.
- `/home`, `/mpms`, `/solace`, `/todo`는 보호되지 않습니다.

## 라우트 구조

- `src/app/(auth)/`: 로그인 화면 계열(`login`, `register` 이메일 회원가입, `cira/register` → `/register` redirect)
- `src/app/(main)/`: 공통 레이아웃(헤더·사이드바)이 적용되는 서비스 화면
  - `projects/[projectId]/` 아래:
    - `issues/[issueId]`
    - `boards/[boardId]`
    - `sprints`
    - `reports/{burndown,cfd,velocity}`
    - `settings/{automation,git,members,workflow}`
    - `versions`
    - `wiki`
  - `dashboard`, `home`, `notifications`, `search`, `search/advanced`(CQL)
  - `interface-test` (통신 확인용 실험 화면)
  - `study`, `study/[documentId]`, `study/notes` (PDF 학습 뷰어 실험 화면)
- `src/app/page.tsx`, `src/app/actions.ts`: todo 실험 모듈 ([modules.md](modules.md))
- 화면별 상세는 [src/app/AGENTS.md](../src/app/AGENTS.md)의 화면 목록(L3)을 보세요.

## 레이어별 책임

| 레이어 | 위치 | 책임 | 하지 않는 것 |
|---|---|---|---|
| 페이지 | `src/app/**/page.tsx` | 라우트 파라미터 해석, 컴포넌트 조립 | API 직접 호출, 큰 비즈니스 로직 |
| 컴포넌트 | `src/components/{domain}/` | UI, 로컬 상태, 훅 호출 | HTTP 호출 |
| 훅 | `src/hooks/use{Domain}.ts` | queryKey, 캐시 무효화, 로딩·에러 상태 | UI |
| API 함수 | `src/lib/api/{domain}.ts` | HTTP 호출 1회 + `res.data.data` 반환 | 캐싱, 상태 |
| 타입 | `src/types/{domain}.ts` | 백엔드 DTO 타입 | 로직 |
| 프록시 | `src/app/api/proxy/[...path]/route.ts` | 토큰 주입, 요청·응답 그대로 전달, 타임아웃(504)·연결 실패(502), mock 분기 | 도메인 로직, 응답 가공 |

## 배포

Vercel 배포를 전제로 합니다. [vercel.json](../vercel.json)의 `git.deploymentEnabled`로 **`deploy` 브랜치만 자동 배포**하고, 다른 브랜치는 push해도 배포하지 않습니다. Production 브랜치는 Vercel 대시보드(Settings → Environments → Production → Branch Tracking)에서 `deploy`로 지정해야 합니다. HTTPS로 배포된 사이트에서 로컬 HTTP 에이전트를 호출할 때 생기는 mixed-content 문제는 [LOCAL_AGENT_HTTPS_GUIDE.md](../LOCAL_AGENT_HTTPS_GUIDE.md)를 참고하세요.
