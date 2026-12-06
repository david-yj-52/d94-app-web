import LinkOAuthForm from "@/components/auth/LinkOAuthForm";

/** 소셜 계정과 같은 이메일의 기존 계정: 비밀번호로 본인 확인 후 연결 (signIn 콜백이 ?token=&email= 로 보낸다) */
export default async function LinkOAuthPage({searchParams}: {
    searchParams: Promise<{ token?: string; email?: string }>;
}) {
    const {token, email} = await searchParams;
    return <LinkOAuthForm linkToken={token ?? ""} email={email ?? ""}/>;
}
