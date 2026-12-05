"use server";

import {cookies} from "next/headers";

import {redirect} from "next/navigation";

import {signIn} from "@/auth";
import {SOCIAL_LINK_COOKIE} from "@/lib/auth/socialLink";
import {enabledSocialProviders} from "@/lib/auth/socialProviders";

/** 설정 > 계정 연동: 표시 쿠키를 남기고 소셜 인증 시작. 돌아오면 signIn 콜백이 현재 세션을 유지한 채 연계한다 */
export async function startSocialLink(provider: "google" | "github") {
    if (!enabledSocialProviders().includes(provider)) redirect("/settings?group=account&result=OAUTH_UNSUPPORTED");
    (await cookies()).set(SOCIAL_LINK_COOKIE, "1", {
        httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 300, path: "/",
    });
    await signIn(provider, {redirectTo: "/settings?group=account"});
}
