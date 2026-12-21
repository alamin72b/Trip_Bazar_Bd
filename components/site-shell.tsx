"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

const authPaths = [
    "/register",
    "/login",
    "/verify-email",
];

export function SiteShell({ children }: {children: ReactNode}){
    const pathname = usePathname();

    const isAuthPage = authPaths.some(
        (path) => pathname ===path || pathname.startsWith(`${path}/`)
    );

    if (isAuthPage) {
        return <main>{children}</main>
    }

    return (
        <>
        <SiteHeader/>
        <main>{children}</main>
        <SiteFooter />
        </>
    );
}
