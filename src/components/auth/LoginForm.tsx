"use client";

import {useLogin} from "@/hooks/useAuth";
import {zodResolver} from "@hookform/resolvers/zod";
import Link from "next/link";
import {useState} from "react";
import {useForm} from "react-hook-form";
import {z} from "zod";

import {SESSION_EXPIRED_REASON} from "@/lib/routeAccess";
import type {SocialProviderId} from "@/lib/auth/socialProviders";
import Button from "@/components/ui/Button";
import SocialLoginButtons from "./SocialLoginButtons";

/** /login?reason=… 로 들어왔을 때 보여 줄 안내 */
const LOGIN_NOTICES: Record<string, string> = {
    [SESSION_EXPIRED_REASON]: "로그인 정보가 만료되었거나 유효하지 않습니다. 다시 로그인해 주세요.",
};

/** /login?error=… (소셜 로그인 실패 시 d94-query 오류 코드) */
const SOCIAL_ERRORS: Record<string, string> = {
    EMAIL_NOT_VERIFIED: "소셜 계정의 이메일이 확인되지 않았습니다. 제공자에서 이메일을 확인한 뒤 다시 시도하세요.",
    EMAIL_REQUIRED: "소셜 계정에서 이메일을 받을 수 없습니다. 이메일 공개 설정을 확인하세요.",
    OAUTH_LINK_VIA_SETTINGS: "이미 다른 소셜 계정으로 가입된 이메일입니다. 그 계정으로 로그인한 뒤 설정 > 계정 연동에서 연결하세요.",
    USER_DISABLED: "사용할 수 없는 계정입니다.",
};

const schema = z.object({
    email: z.string().email("올바른 이메일 형식을 입력해주세요."),
    password: z.string().min(8, "비밀번호는 최소 8자 이상이어야 합니다."),
});

type FormData = z.infer<typeof schema>;

interface LoginFormProps {
    /** /login?reason=… (LOGIN_NOTICES 키) */
    reason?: string;
    /** 로그인 성공 뒤 이동할 내부 경로 (호출하는 쪽이 safeCallbackUrl 로 검증한 값). 기본 /home */
    callbackUrl?: string;
    /** 있으면 이동하지 않고 이것만 부른다 — 화면을 떠나지 않는 재로그인(ReauthModal) */
    onSuccess?: () => void;
    /** /login?error=… 소셜 로그인 실패 코드 */
    error?: string;
    /** 켜진 소셜 제공자 (서버가 환경 변수로 판단). 없으면 버튼 없음 */
    socialProviders?: SocialProviderId[];
}

export default function LoginForm({reason, callbackUrl = "/home", onSuccess, error, socialProviders = []}: LoginFormProps) {
    const notice = (reason ? LOGIN_NOTICES[reason] : undefined)
        ?? (error ? SOCIAL_ERRORS[error] ?? "소셜 로그인에 실패했습니다. 잠시 후 다시 시도해주세요." : undefined);
    const [showPassword, setShowPassword] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        formState: {errors, isSubmitting},
    } = useForm<FormData>({resolver: zodResolver(schema)});

    const {mutateAsync: login} = useLogin();

    const onSubmit = async (data: FormData) => {
        setServerError(null);
        let success: boolean;
        try {
            // 비밀번호는 브라우저에서 암호화한 뒤에만 전송된다 (ADR 0004)
            success = await login({email: data.email, password: data.password});
        } catch {
            setServerError("서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.");
            return;
        }
        if (!success) {
            setServerError("이메일 또는 비밀번호가 올바르지 않습니다.");
        } else if (onSuccess) {
            onSuccess();
        } else {
            window.location.href = callbackUrl;
        }
    };

    return (
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 px-8 py-10">
            <h1 className="text-2xl font-bold text-slate-900 mb-1">로그인</h1>
            <p className="text-sm text-slate-500 mb-8">
                CIRA에 오신 것을 환영합니다.
            </p>

            {notice && (
                <p role="alert" className="-mt-4 mb-6 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
                    {notice}
                </p>
            )}

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                        이메일
                    </label>
                    <input
                        {...register("email")}
                        type="email"
                        placeholder="example@company.com"
                        className="w-full h-11 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-d94-brand focus:border-transparent"
                    />
                    {errors.email && (
                        <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                        비밀번호
                    </label>
                    <div className="relative">
                        <input
                            {...register("password")}
                            type={showPassword ? "text" : "password"}
                            placeholder="••••••••"
                            className="w-full h-11 rounded-lg border border-slate-200 bg-slate-50 px-3 pr-10 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-d94-brand focus:border-transparent"
                        />
                        <Button variant="unstyled"
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                        >
                            {showPassword ? "숨기기" : "보기"}
                        </Button>
                    </div>
                    {errors.password && (
                        <p className="mt-1 text-xs text-red-500">
                            {errors.password.message}
                        </p>
                    )}
                </div>

                {serverError && (
                    <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">
                        {serverError}
                    </p>
                )}

                <Button variant="unstyled"
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-11 rounded-lg bg-d94-brand text-white text-sm font-semibold hover:bg-d94-brand-hover disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {isSubmitting ? (
                        <>
                            <svg
                                className="animate-spin h-4 w-4"
                                viewBox="0 0 24 24"
                                fill="none"
                            >
                                <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                />
                                <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                                />
                            </svg>
                            로그인 중...
                        </>
                    ) : (
                        "로그인"
                    )}
                </Button>
            </form>

            <SocialLoginButtons providers={socialProviders} callbackUrl={callbackUrl}/>

            <p className="mt-6 text-center text-sm text-slate-500">
                계정이 없으신가요?{" "}
                <Link
                    href="/register"
                    className="text-d94-brand font-medium hover:underline"
                >
                    회원가입
                </Link>
            </p>
        </div>
    );
}
