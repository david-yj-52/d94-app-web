"use client";

import Link from "next/link";
import {signIn} from "next-auth/react";
import {useState} from "react";

import Button from "@/components/ui/Button";
import {getCredentialPublicKey} from "@/lib/api/auth";
import {encryptCredential} from "@/lib/crypto/credential";

/** 기존 계정 비밀번호 확인 → 소셜 계정 연결 + 로그인. 비밀번호는 암호화 봉투로만 나간다 (ADR 0004) */
export default function LinkOAuthForm({linkToken, email}: { linkToken: string; email: string }) {
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);

    if (!linkToken) {
        return (
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white px-8 py-10 text-sm text-slate-600">
                연결 요청이 없거나 만료되었습니다. <Link href="/login" className="text-d94-brand hover:underline">다시 로그인</Link>하세요.
            </div>
        );
    }

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setPending(true);
        try {
            const enc = JSON.stringify(await encryptCredential(await getCredentialPublicKey(), "login", {linkToken, password}));
            const result = await signIn("oauth-link", {enc, redirect: false});
            if (result?.error) {
                setError("비밀번호가 올바르지 않거나 연결 요청이 만료되었습니다.");
            } else {
                window.location.href = "/home";
            }
        } catch {
            setError("서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.");
        } finally {
            setPending(false);
        }
    };

    return (
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white px-8 py-10 shadow-sm">
            <h1 className="mb-1 text-2xl font-bold text-slate-900">기존 계정에 연결</h1>
            <p className="mb-6 text-sm text-slate-500">
                이미 <b className="text-slate-700">{email}</b> 계정이 있습니다. 기존 비밀번호를 입력하면 소셜 계정을 연결하고 로그인합니다.
            </p>
            <form onSubmit={submit} className="space-y-4">
                <label className="block text-sm font-medium text-slate-700">
                    비밀번호
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
                           autoComplete="current-password"
                           className="mt-1 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-d94-brand"/>
                </label>
                {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-500">{error}</p>}
                <Button variant="unstyled" type="submit" disabled={pending || !password}
                        className="h-11 w-full rounded-lg bg-d94-brand text-sm font-semibold text-white hover:bg-d94-brand-hover disabled:opacity-60">
                    {pending ? "연결 중..." : "연결하고 로그인"}
                </Button>
            </form>
            <p className="mt-6 text-center text-sm text-slate-500">
                <Link href="/login" className="text-d94-brand hover:underline">취소</Link>
            </p>
        </div>
    );
}
