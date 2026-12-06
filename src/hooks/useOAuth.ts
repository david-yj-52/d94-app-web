"use client";

import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";

import {
    approveOAuth,
    disconnectOAuth,
    getOAuthClient,
    getOAuthConnections,
    getSocialLinks,
    setInitialPassword,
    unlinkSocial,
} from "@/lib/api/oauth";
import {getCredentialPublicKey} from "@/lib/api/auth";
import {encryptCredential} from "@/lib/crypto/credential";
import type {AuthorizeParams} from "@/types/oauth";

/** 동의 화면: 앱 정보. redirect_uri 가 등록값과 다르면 error (redirect 하지 않는다) */
export function useOAuthClient(clientId: string, redirectUri: string, enabled: boolean) {
    return useQuery({
        queryKey: ["oauth", "client", clientId, redirectUri],
        queryFn: () => getOAuthClient(clientId, redirectUri),
        enabled,
        retry: false,
    });
}

/** 승인 → 성공 값은 브라우저를 보낼 redirect_uri?code=&state= */
export function useApproveOAuth() {
    return useMutation({mutationFn: (p: AuthorizeParams) => approveOAuth(p)});
}

export function useOAuthConnections() {
    return useQuery({queryKey: ["oauth", "connections"], queryFn: getOAuthConnections});
}

export function useDisconnectOAuth() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (familyId: string) => disconnectOAuth(familyId),
        onSuccess: () => qc.invalidateQueries({queryKey: ["oauth", "connections"]}),
    });
}

export function useSocialLinks() {
    return useQuery({queryKey: ["oauth", "social-links"], queryFn: getSocialLinks});
}

export function useUnlinkSocial() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (provider: string) => unlinkSocial(provider),
        onSuccess: (data) => qc.setQueryData(["oauth", "social-links"], data),
    });
}

/** 소셜 전용 가입자 비밀번호 최초 설정. 비밀번호는 암호화 봉투로만 나간다 (ADR 0004, purpose=register) */
export function useSetInitialPassword() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (password: string) =>
            setInitialPassword(await encryptCredential(await getCredentialPublicKey(), "register", {password})),
        onSuccess: (data) => qc.setQueryData(["oauth", "social-links"], data),
    });
}
