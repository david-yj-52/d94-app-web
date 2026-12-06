import {auth} from "@/auth";
import RegisterForm from "@/components/auth/RegisterForm";
import {enabledSocialProviders} from "@/lib/auth/socialProviders";
import {redirect} from "next/navigation";

/** 이메일 회원가입 + 소셜(Google·GitHub, 켜진 것만) 가입 */
export default async function RegisterPage() {
    const session = await auth();
    if (session) redirect("/home");

    return <RegisterForm socialProviders={enabledSocialProviders()}/>;
}
