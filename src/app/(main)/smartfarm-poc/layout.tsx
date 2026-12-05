"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";

// 화면을 추가하면 여기에 탭 한 줄
const TABS = [{href: "/smartfarm-poc/3d", label: "3D 뷰어"}];

export default function SmartFarmPocLayout({children}: { children: React.ReactNode }) {
    const pathname = usePathname();
    return (
        <div className="mx-auto max-w-[1600px] space-y-4 px-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">SmartFarm PoC</h1>
                    <p className="mt-1 text-sm text-slate-500">스마트팜 본체의 구역 · 부품 · 연결을 3D 디지털 트윈으로 보고 기준정보를 바꿔 봅니다.</p>
                </div>
                <nav className="flex gap-1 rounded-lg bg-slate-100 p-1">
                    {TABS.map((t) => (
                        <Link key={t.href} href={t.href}
                              className={`rounded-md px-3 py-1.5 text-sm font-medium no-underline ${
                                  pathname.startsWith(t.href) ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
                            {t.label}
                        </Link>
                    ))}
                </nav>
            </div>
            {children}
        </div>
    );
}
