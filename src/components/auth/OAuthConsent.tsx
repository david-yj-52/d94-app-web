"use client";

import {isAxiosError} from "axios";
import {useState} from "react";

import Button from "@/components/ui/Button";
import {SkeletonCard} from "@/components/ui/Skeleton";
import {useApproveOAuth, useOAuthClient} from "@/hooks/useOAuth";
import {SCOPE_LABELS} from "@/types/oauth";

interface Props {
    clientId: string;
    redirectUri: string;
    responseType: string;
    scope?: string;
    state?: string;
    codeChallenge: string;
    codeChallengeMethod: string;
}

const card = "mx-auto max-w-md rounded-2xl border border-slate-200 bg-white px-8 py-10 shadow-sm";

/** 앱 이름 + 요청 권한을 보여 주고 승인·거부. redirect_uri 가 등록값과 다르면 redirect 하지 않는다 (open redirect 방지) */
export default function OAuthConsent(p: Props) {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const valid = !!(p.clientId && p.redirectUri && p.responseType === "code" && p.codeChallenge
        && p.codeChallengeMethod === "S256");
    const client = useOAuthClient(p.clientId, p.redirectUri, valid);
    const approveMutation = useApproveOAuth();

    if (!valid) {
        return <div className={card}><p className="text-sm text-red-500">잘못된 인가 요청입니다 (client_id·redirect_uri·PKCE S256 필요).</p></div>;
    }
    if (client.isPending) return <div className="mx-auto max-w-md"><SkeletonCard/></div>;
    if (client.isError) {
        return <div className={card}><p className="text-sm text-red-500">알 수 없는 앱이거나 등록되지 않은 redirect_uri 입니다.</p></div>;
    }

    const scopes = (p.scope?.trim() ? p.scope.trim().split(/\s+/) : client.data.scopes);
    const back = (params: Record<string, string>) => {
        const url = new URL(p.redirectUri);
        Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
        if (p.state) url.searchParams.set("state", p.state);
        window.location.href = url.toString();
    };

    const approve = async () => {
        setPending(true);
        setError(null);
        try {
            window.location.href = await approveMutation.mutateAsync({
                clientId: p.clientId, redirectUri: p.redirectUri, scope: p.scope,
                codeChallenge: p.codeChallenge, codeChallengeMethod: p.codeChallengeMethod, state: p.state,
            });
        } catch (e) {
            setError((isAxiosError(e) && e.response?.data?.message) || "승인에 실패했습니다.");
            setPending(false);
        }
    };

    return (
        <div className={card}>
            <h1 className="mb-1 text-xl font-bold text-slate-900">{client.data.clientName}</h1>
            <p className="mb-6 text-sm text-slate-500">이 앱이 내 D94 계정으로 다음 작업을 하도록 허용할까요?</p>
            <ul className="mb-6 space-y-2">
                {scopes.map((s) => (
                    <li key={s} className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{SCOPE_LABELS[s] ?? s}</li>
                ))}
            </ul>
            <p className="mb-6 text-xs text-slate-400">
                허용 후 이동: {new URL(p.redirectUri).host} · 설정 &gt; 계정 연동에서 언제든 연결을 해제할 수 있습니다.
            </p>
            {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-500">{error}</p>}
            <div className="flex gap-2">
                <Button variant="unstyled" type="button" disabled={pending} onClick={() => back({error: "access_denied"})}
                        className="h-11 flex-1 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50">
                    거부
                </Button>
                <Button variant="unstyled" type="button" disabled={pending} onClick={approve}
                        className="h-11 flex-1 rounded-lg bg-d94-brand text-sm font-semibold text-white hover:bg-d94-brand-hover disabled:opacity-60">
                    {pending ? "처리 중..." : "허용"}
                </Button>
            </div>
        </div>
    );
}
