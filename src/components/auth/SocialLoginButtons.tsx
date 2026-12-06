"use client";

import {signIn} from "next-auth/react";

import Button from "@/components/ui/Button";
import type {SocialProviderId} from "@/lib/auth/socialProviders";

export const SOCIAL_LABELS: Record<SocialProviderId, string> = {google: "Google", github: "GitHub"};

/** 소셜 로그인·가입 버튼. 같은 이메일 계정이 있으면 서버가 /login/link-oauth 로 보낸다 */
export default function SocialLoginButtons({providers, callbackUrl}: {
    providers: SocialProviderId[];
    callbackUrl: string;
}) {
    if (providers.length === 0) return null;
    return (
        <div className="mt-6 space-y-2">
            <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="h-px flex-1 bg-slate-200"/>또는<span className="h-px flex-1 bg-slate-200"/>
            </div>
            {providers.map((p) => (
                <Button key={p} variant="unstyled" type="button"
                        onClick={() => signIn(p, {redirectTo: callbackUrl})}
                        className="w-full h-11 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50">
                    {SOCIAL_LABELS[p]}로 계속하기
                </Button>
            ))}
        </div>
    );
}
