# L2 · 라우트 · 화면 (`src/app/`)

> 계층: [L1 프로젝트](../../AGENTS.md) › **L2 app**
> 화면을 만들 때는 [컴포넌트 카탈로그](../components/AGENTS.md)를 먼저 보세요. 각 화면의 상세(L3)는 아래 표의 링크를 따라가세요.

## 1. 라우팅 구조

```
app/layout.tsx           <html>·<body>(bg-d94-bg) + Providers(Query+Session) + viewport(device-width, viewportFit cover)
├── page.tsx             "/" (로그인 시 /home, 아니면 /login 으로 redirect) ⚠️ (main)/page.tsx 와 경로 중복
├── (auth)/              비로그인 전용. layout: 가운데 정렬 + TshLogo + "CIRA"
│   ├── login/                 → LoginForm (+ 소셜 버튼)
│   ├── login/link-oauth/      → LinkOAuthForm (소셜 계정을 같은 이메일 기존 계정에 비밀번호로 연결)
│   ├── register/              → RegisterForm (이메일 회원가입 → 자동 로그인)
│   └── cira/register/         → /register 로 redirect (예전 경로)
├── (main)/              허브·실험 모듈. layout: 로그인 시 ApHeader + NotificationMount + <main py-6>
│   ├── page.tsx         "/" → 로그인 여부에 따라 /login 또는 /home 으로 redirect
│   ├── home/                                       허브
│   ├── docs/                                       Docs 개인 vault
│   ├── life-metric/                                Life Metric (삶의 수치화)
│   ├── infra/                                      인프라 통합 리소스·사용량
│   ├── oauth/authorize/                            외부 AI(Claude Web 등) OAuth 동의 → OAuthConsent
│   ├── smartfarm-poc/                              SmartFarm PoC (3d/ 뷰어, layout 서브 탭)
│   └── mpms/ solace/ todo/ interface-test/ study/  실험 모듈
├── (cira)/cira/         CIRA 전용 영역 (URL /cira/**). layout: CIRA 셸 (세션은 루트 Providers 공유)
│   └── projects/ dashboard/ search/ notifications/
└── api/
    ├── auth/[...nextauth]/    next-auth 핸들러
    ├── attachments/[id]/      CIRA 첨부 보기·다운로드. 백엔드에 Range 로 4MB씩 요청해 이어 보냄(UMD 응답 5MB 상한 우회)
    └── proxy/[...path]/       백엔드 투명 프록시 (GET/HEAD/POST/PUT/PATCH/DELETE, 서버에서 세션 쿠키의 토큰으로 Bearer 주입(ADR 0005), 상태·헤더·본문 그대로, 35초 타임아웃, DEV_MOCK_API 시 mock 응답)
```

- **접근 제어**는 `src/middleware.ts`가 담당합니다.
  - 보호 경로(비로그인 시 `/login?callbackUrl=…`으로, 판정은 쿠키를 읽기만 하는 `readSessionToken`): `/cira/**`(단 `/cira/register` 제외), `/interface-test`, `/study/**`, `/ayaan/**`, `/settings`, `/docs/**`, `/life-metric/**`, `/infra/**`, `/smartfarm-poc/**`, `/oauth/**`. 판정은 `src/lib/routeAccess.ts`
  - 예전 CIRA 경로(`/projects/**` 등)는 `next.config.mjs` redirect 로 `/cira/...` 에 갑니다 → [architecture](../../docs/architecture.md)
  - `/home`, `/todo`는 페이지에서 직접 `auth()`를 확인해 redirect합니다. `/mpms`, `/solace`는 **보호되지 않습니다**.

## 2. 화면 목록 (L3)

| 화면 | URL | 모듈 | 한 줄 설명 | L3 문서 |
|---|---|---|---|---|
| 홈 | `/home` | 공통 | 첫 화면. 기능별 카드 대시보드 | [home](./(main)/home/AGENTS.md) |
| 대시보드 | `/cira/dashboard` | CIRA | 내 할당 이슈·오늘 마감·최근 활동·현재 스프린트 | [dashboard](./(cira)/cira/dashboard/AGENTS.md) |
| 검색 | `/cira/search`, `/cira/search/advanced` | CIRA | 키워드·필터 검색, 저장 필터, CQL 고급 검색 | [search](./(cira)/cira/search/AGENTS.md) |
| 프로젝트 | `/cira/projects` (+ 하위 공통) | CIRA | 프로젝트 목록·생성, 하위 탭 구조 | [projects](./(cira)/cira/projects/AGENTS.md) |
| 이슈 | `/cira/projects/:id/issues[/:issueId]` | CIRA | 목록·필터·생성, 상세(인라인 편집·댓글·첨부·연결 문서) | [issues](./(cira)/cira/projects/[projectId]/issues/AGENTS.md) |
| 보드 | `/cira/projects/:id/boards[/:boardId]` | CIRA | 칸반 보드 DnD | [boards](./(cira)/cira/projects/[projectId]/boards/AGENTS.md) |
| 스프린트 | `/cira/projects/:id/sprints` | CIRA | 스프린트 CRUD·시작·완료·이슈 할당 | [sprints](./(cira)/cira/projects/[projectId]/sprints/AGENTS.md) |
| 리포트 | `/cira/projects/:id/reports/*` | CIRA | 번다운·CFD·Velocity 차트 | [reports](./(cira)/cira/projects/[projectId]/reports/AGENTS.md) |
| 설정 | `/cira/projects/:id/settings/*` | CIRA | 기본정보·필드·문서 관리·멤버·워크플로우·Git·자동화 | [settings](./(cira)/cira/projects/[projectId]/settings/AGENTS.md) |
| 버전 | `/cira/projects/:id/versions` | CIRA | 버전·마일스톤 탭 | [versions](./(cira)/cira/projects/[projectId]/versions/AGENTS.md) |
| 위키 | `/cira/projects/:id/wiki` | CIRA | 트리·뷰어·Tiptap 편집·이력 | [wiki](./(cira)/cira/projects/[projectId]/wiki/AGENTS.md) |
| 종합 현황 | `/cira/projects/:id/overview` | CIRA | Feature × 팀 매트릭스(진행률·미지정 행), 셀 → Task 목록 창 | [overview](./(cira)/cira/projects/[projectId]/overview/AGENTS.md) |
| Feature | `/cira/projects/:id/features` | CIRA | 2단계 Feature 트리(공통 최상위·단위·참여 팀 편집), 작업 공간 필터 | [features](./(cira)/cira/projects/[projectId]/features/AGENTS.md) |
| MPMS | `/mpms` | 🧪 | 플랫폼·제품 마스터-디테일 | [mpms](./(main)/mpms/AGENTS.md) |
| Solace | `/solace` | 🧪 | WebSocket 메시징 테스트 | [solace](./(main)/solace/AGENTS.md) |
| Todo | `/todo` | 🧪 | Server Actions | [todo](./(main)/todo/AGENTS.md) |
| 인터페이스 테스트 | `/interface-test` | 🧪 | REST 메서드별 UI→UMD→백엔드→DB 통신 확인 | [interface-test](./(main)/interface-test/AGENTS.md) |
| Docs | `/docs`, `/docs/[noteId]` | 공통 | 다중 vault(Private·Team): 폴더 트리·Markdown 노트·[[링크]]·백링크·버전·Cmd+K | [docs](./(main)/docs/AGENTS.md) |
| Docs 계보 | `/docs/[noteId]/lineage` | 공통 | 루트 아이디어 기준 stream(트랙)별 열 계보 | [docs/lineage](./(main)/docs/[noteId]/lineage/AGENTS.md) |
| Docs 그래프 | `/docs/graph[?noteId=&depth=]` | 공통 | 노트·[[링크]]·파생 그래프 (전체 또는 노트 주변) | [docs/graph](./(main)/docs/graph/AGENTS.md) |
| Docs Task | `/docs/tasks` | 공통 | 모든 노트의 체크박스 줄 상태별 모아보기·필터·상태 변경 | [docs/tasks](./(main)/docs/tasks/AGENTS.md) |
| Life Metric | `/life-metric` | 🧪 | 지표 카드 대시보드 · 템플릿/커스텀 수식으로 지표 생성 | [life-metric](./(main)/life-metric/AGENTS.md) |
| Life Metric 상세 | `/life-metric/[metricId]` | 🧪 | 현재 값·수식 편집·기준값·기록(추이 차트) | [[metricId]](./(main)/life-metric/[metricId]/AGENTS.md) |
| 인프라 | `/infra` | 🧪 | 노드 카드 종합 현황 · 위치 필터 · 메모리 유휴 요약 · 노드 등록(ADMIN) | [infra](./(main)/infra/AGENTS.md) |
| 인프라 노드 상세 | `/infra/[nodeKey]` | 🧪 | 스펙·접속 가이드·사용률 추이·프로세스/컨테이너 Top-N·서비스 문서 | [[nodeKey]](./(main)/infra/[nodeKey]/AGENTS.md) |
| SmartFarm PoC | `/smartfarm-poc` → `/smartfarm-poc/3d` | 🧪 | 스마트팜 본체 3D 뷰어 (계층 트리 · 3D · 기준정보 편집, 백엔드 없음) | [smartfarm-poc](./(main)/smartfarm-poc/AGENTS.md) |
| PDF 학습 | `/study` | 🧪 | 문서 목록·PDF 분할 업로드 | [study](./(main)/study/AGENTS.md) |
| PDF 학습 뷰어 | `/study/[documentId]` | 🧪 | 목차·본문·이 페이지 내용 3단 뷰어, 마킹·단어장 | [viewer](./(main)/study/[documentId]/AGENTS.md) |
| 노트 모아보기 | `/study/notes` | 🧪 | 모든 문서의 마킹·노트, 클릭하면 해당 문장으로 | [notes](./(main)/study/notes/AGENTS.md) |
| 기준정보 | `/settings?group=` | 공통 | Mac 설정형 그룹 목록 + 그룹별 설정 (General: 헤더 로고 글자·폰트, ADMIN 만 변경 · Ayaan: 전역 정책·Tool·작업공간) | [settings](./(main)/settings/AGENTS.md) |
| Ayaan 대시보드 | `/ayaan` | 🧪 | Tool 한도 막대·진행/중단 작업 요약 | [ayaan](./(main)/ayaan/AGENTS.md) |
| Ayaan 작업 | `/ayaan/tasks`, `/ayaan/tasks/[taskId]` | 🧪 | 작업 목록·새 작업·상세(실행 이력·로그·재개·취소) | [ayaan](./(main)/ayaan/AGENTS.md) |
| Ayaan 셋업 | `/ayaan/setup` | 🧪 | 6단계 체크리스트·자동 점검·테스트 알림 | [ayaan](./(main)/ayaan/AGENTS.md) |

**L3 문서 없이 여기서만 설명하는 화면**
- `/login`, `/register`, `/login/link-oauth`: 폼 컴포넌트 하나만 렌더링합니다([카탈로그 §5](../components/AGENTS.md)). `/login?reason=expired` 면 "로그인 정보가 만료되었거나 유효하지 않습니다" 안내를 띄웁니다(만료된 세션 쿠키로 보호 경로에 들어오면 미들웨어가 붙임). `?callbackUrl=` 이 있으면 로그인 뒤 그 내부 경로로 돌아갑니다(`safeCallbackUrl`, 이미 로그인 상태여도 그 경로로 redirect). API 401 은 페이지를 떠나지 않고 재로그인 모달로 처리합니다 → [ADR 0007](../../docs/decisions/0007-cira-session-expiry-and-resume-plan.md)
- 로그인·회원가입 자격 증명은 브라우저에서 암호화되어 `{enc}` 봉투로만 나갑니다(`/api/auth/callback/credentials`·`/api/proxy/v1/auth/register` 모두). [ADR 0004](../../docs/decisions/0004-credential-encryption.md)
- `/cira/register`: `/register` 로 redirect 합니다.
- `/login`·`/register` 소셜 버튼(Google·GitHub, `AUTH_GOOGLE_ID`·`AUTH_GITHUB_ID` 있을 때만). 실패하면 `/login?error={d94-query 코드}`. 같은 이메일 계정이 있으면 `/login/link-oauth?token=&email=` 에서 비밀번호(암호화 봉투)로 연결 후 로그인(`signIn("oauth-link")`).
- `/oauth/authorize`: 외부 AI OAuth 동의(보호 경로 — 미로그인이면 로그인 후 복귀). `OAuthConsent` 가 앱 이름·스코프를 보여 주고 승인 → `redirect_uri?code=&state=`, 거부 → `error=access_denied`. redirect_uri 가 등록값과 다르면 이동하지 않습니다.
- `/cira/notifications`: 알림 목록(페이지네이션)입니다.
  - 클릭하면 읽음 처리한 뒤 `/cira/search?q={issueKey}`로 이동합니다. "모두 읽음"도 있습니다.
  - ⚠️ 페이지 안에서 `useQuery`와 `lib/api/notifications`를 직접 사용합니다(규칙 예외).
- `/cira/projects/:id/reports`: `/reports/burndown`으로 redirect합니다.

## 3. 이 폴더의 규칙

- `page.tsx`는 **조립만** 담당합니다. 라우트 파라미터를 해석하고, 훅으로 데이터를 가져와 컴포넌트에 넘기고, 모달 열림 상태를 관리합니다.
- 클라이언트 페이지는 `params: Promise<{…}>`를 `use(params)`로 풉니다. 서버 페이지는 `await params`를 씁니다.
- 프로젝트 하위 메뉴는 CIRA 셸 사이드바(`components/cira/shell/CiraSidebar`)가 그립니다. 화면 상단 공통 헤더(제목·서브탭)가 필요하면 `layout.tsx`에 둡니다(reports, settings, versions, wiki 방식).
- 새 화면을 추가할 때:
  1. 폴더에 `AGENTS.md`(L3 템플릿)와 `CLAUDE.md`를 만듭니다.
  2. 위 표와 L1 §0 지도에 등록합니다.
  3. 보호가 필요하면 `middleware.ts`에 경로를 추가합니다.
  4. 헤더 메뉴에 노출하려면 `ApHeader`의 `NAV_ITEMS`에, 홈 대시보드에 노출하려면 `home`의 `FEATURE_GROUPS`에 추가합니다.
  5. `npm run docs:check`로 누락이 없는지 확인합니다([L1 §10](../../AGENTS.md)).

### L3 화면 문서 템플릿
```md
# L3 · 화면: {이름}
> 계층: [L1](…) › [L2 app](…) › **L3 {이름}**
## 개요        URL, 파일, 목적, 진입 경로, layout
## 화면 구성    컴포넌트 조립 트리 (카탈로그 카드 링크)
## 데이터      훅 → API 엔드포인트, mock 여부
## 기능 (L4)
### {기능명}   사용자 동작 → 처리 흐름 → 관련 컴포넌트/훅 → 성공·실패 피드백
## 주의·예외
```

## 4. 알려진 예외 (따라 하지 말 것)

- **페이지에서 `lib/api`를 직접 import하는 곳:** notifications, search, wiki, settings/automation, settings/git
- **400줄이 넘는 페이지:** `search/page.tsx`(567), `issues/[issueId]/page.tsx`(398). 내부에 컴포넌트를 함께 정의하고 있습니다(`InlineText`, `SaveFilterModal` 등).
- ~~브라우저 `confirm()`~~ → 2026-11-26 모두 `ui/ConfirmDialog`(`useConfirm`)로 교체했습니다. 새 코드도 [useConfirm](../components/ui/AGENTS.md)을 쓰세요.
- **`/` 경로 중복:** `app/page.tsx`와 `app/(main)/page.tsx`가 같은 URL을 가집니다 → [known-issues](../../docs/known-issues.md)
