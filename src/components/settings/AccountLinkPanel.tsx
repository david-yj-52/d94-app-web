"use client";

import {isAxiosError} from "axios";
import {useState} from "react";

import Button from "@/components/ui/Button";
import {useConfirm} from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import {SkeletonCard} from "@/components/ui/Skeleton";
import {useToast} from "@/components/ui/Toast";
import {
    useDisconnectOAuth,
    useOAuthConnections,
    useSetInitialPassword,
    useSocialLinks,
    useUnlinkSocial,
} from "@/hooks/useOAuth";
import {SCOPE_LABELS} from "@/types/oauth";

const cardCls = "rounded-xl border border-slate-200 bg-white p-6";
const PROVIDERS = [{id: "google", code: "GOOGLE", label: "Google"}, {id: "github", code: "GITHUB", label: "GitHub"}] as const;

/** ?result= (소셜 연결 결과, signIn 콜백이 붙임) */
const RESULTS: Record<string, string> = {
    linked: "소셜 계정을 연결했습니다.",
    OAUTH_ALREADY_LINKED_TO_OTHER: "이 소셜 계정은 다른 사용자에게 연결되어 있습니다.",
    OAUTH_PROVIDER_ALREADY_LINKED: "같은 제공자의 다른 계정이 이미 연결되어 있습니다.",
    OAUTH_UNSUPPORTED: "이 제공자는 아직 설정되지 않았습니다.",
};

const errorMessage = (e: unknown, fallback: string) => (isAxiosError(e) && e.response?.data?.message) || fallback;
const minute = (s: string | null) => (s ? s.slice(0, 16).replace("T", " ") : "-");

/** 설정 > 계정 연동: 소셜 계정 연결·해제, 소셜 전용 가입자 비밀번호 설정, 연결된 AI 앱(외부 OAuth) 해제 */
export default function AccountLinkPanel({result, onConnect}: {
    result: string | null;
    /** 서버 액션: 표시 쿠키를 남기고 소셜 인증 시작 (돌아오면 현재 세션 유지한 채 연계) */
    onConnect: (provider: "google" | "github") => Promise<void>;
}) {
    const {show, ToastComponent} = useToast();
    const notice = result ? RESULTS[result] ?? "소셜 계정 연결에 실패했습니다." : null;
    return (
        <>
            {notice && <p role="status" className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">{notice}</p>}
            <SocialCard onConnect={onConnect} onToast={show}/>
            <AppsCard onToast={show}/>
            {ToastComponent}
        </>
    );
}

type Toast = (msg: string, type?: "success" | "error") => void;

function SocialCard({onConnect, onToast}: { onConnect: (p: "google" | "github") => Promise<void>; onToast: Toast }) {
    const {data} = useSocialLinks();
    const unlink = useUnlinkSocial();
    const setPassword = useSetInitialPassword();
    const [password, setPw] = useState("");
    if (!data) return <SkeletonCard/>;

    return (
        <section className={cardCls}>
            <h3 className="mb-1 text-sm font-semibold text-slate-900">소셜 로그인</h3>
            <p className="mb-4 text-xs text-slate-500">연결한 계정으로도 로그인할 수 있습니다. 마지막 로그인 수단은 해제할 수 없습니다.</p>
            <ul className="divide-y divide-slate-100">
                {PROVIDERS.map((p) => {
                    const link = data.links.find((l) => l.provider === p.code);
                    return (
                        <li key={p.id} className="flex items-center justify-between py-2">
                            <span className="text-sm text-slate-700">
                                <b className="font-medium">{p.label}</b>
                                {link && <span className="ml-2 text-xs text-slate-500">{link.providerEmail ?? ""} · {minute(link.linkedAt)}</span>}
                            </span>
                            {link ? (
                                <Button variant="secondary" size="sm" disabled={unlink.isPending}
                                        onClick={() => unlink.mutate(p.code, {
                                            onSuccess: () => onToast(`${p.label} 연결을 해제했습니다.`),
                                            onError: (e) => onToast(errorMessage(e, "해제하지 못했습니다."), "error"),
                                        })}>해제</Button>
                            ) : (
                                <Button variant="secondary" size="sm" onClick={() => onConnect(p.id)}>연결</Button>
                            )}
                        </li>
                    );
                })}
            </ul>
            {!data.hasPassword && (
                <form className="mt-4 flex gap-2" onSubmit={(e) => {
                    e.preventDefault();
                    setPassword.mutate(password, {
                        onSuccess: () => {
                            setPw("");
                            onToast("비밀번호를 설정했습니다. 이제 이메일로도 로그인할 수 있습니다.");
                        },
                        onError: (err) => onToast(errorMessage(err, "비밀번호를 설정하지 못했습니다."), "error"),
                    });
                }}>
                    <input type="password" value={password} onChange={(e) => setPw(e.target.value)} autoComplete="new-password"
                           placeholder="비밀번호 설정 (8자 이상, 영문+숫자)" aria-label="새 비밀번호"
                           className="h-10 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-d94-brand"/>
                    <Button type="submit" disabled={password.length < 8 || setPassword.isPending}>설정</Button>
                </form>
            )}
        </section>
    );
}

function AppsCard({onToast}: { onToast: Toast }) {
    const {data} = useOAuthConnections();
    const disconnect = useDisconnectOAuth();
    const {confirm, ConfirmComponent} = useConfirm();
    if (!data) return <SkeletonCard/>;

    return (
        <section className={cardCls}>
            <h3 className="mb-1 text-sm font-semibold text-slate-900">연결된 AI 앱</h3>
            <p className="mb-4 text-xs text-slate-500">Claude Web 등에서 D94 MCP(https://api.tongsung.site/mcp)를 연결하면 여기에 보입니다. 해제하면 즉시 접근이 끊깁니다.</p>
            {data.length === 0 ? <EmptyState>연결된 앱이 없습니다</EmptyState> : (
                <ul className="divide-y divide-slate-100">
                    {data.map((c) => (
                        <li key={c.familyId} className="flex items-center justify-between gap-4 py-3">
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-800">{c.clientName}</p>
                                <p className="text-xs text-slate-500">
                                    {c.scope.split(" ").map((s) => SCOPE_LABELS[s] ?? s).join(" · ")}
                                </p>
                                <p className="text-xs text-slate-400">연결 {minute(c.connectedAt)} · 마지막 사용 {minute(c.lastUsedAt)}</p>
                            </div>
                            <Button variant="secondary" size="sm" disabled={disconnect.isPending}
                                    onClick={async () => {
                                        if (!await confirm(`'${c.clientName}' 연결을 해제할까요? 이 앱의 모든 토큰이 즉시 폐기됩니다.`, {confirmLabel: "해제", danger: true})) return;
                                        disconnect.mutate(c.familyId, {
                                            onSuccess: () => onToast("연결을 해제했습니다."),
                                            onError: (e) => onToast(errorMessage(e, "해제하지 못했습니다."), "error"),
                                        });
                                    }}>해제</Button>
                        </li>
                    ))}
                </ul>
            )}
            {ConfirmComponent}
        </section>
    );
}
