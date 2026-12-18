'use client'

import { getCookie } from 'cookies-next'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AppSidebar } from '@/components/AppSidebar'
import SiteHeader from '@/components/SiteHeader'
import { SidebarInset } from '@/components/ui/sidebar'
import { Toaster } from '@/components/ui/sonner'

export default function AuthLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const pathname = usePathname()
    const [isClient, setIsClient] = useState(false)
    const [hasAccessToken, setHasAccessToken] = useState(false)

    const isStandaloneRoute =
        pathname?.startsWith('/forgot-password') ||
        pathname?.startsWith('/reset-password') ||
        pathname?.startsWith('/verify/')

    useEffect(() => {
        setIsClient(true)
        const accessToken = getCookie('access')
        setHasAccessToken(!!accessToken)

        const syncAuthState = () => {
            const newToken = getCookie('access')
            setHasAccessToken(!!newToken)
        }

        window.addEventListener('storage', syncAuthState)
        window.addEventListener('loginCompleted', syncAuthState)
        window.addEventListener('logoutCompleted', syncAuthState)
        window.addEventListener('tokenRefreshed', syncAuthState)

        return () => {
            window.removeEventListener('storage', syncAuthState)
            window.removeEventListener('loginCompleted', syncAuthState)
            window.removeEventListener('logoutCompleted', syncAuthState)
            window.removeEventListener('tokenRefreshed', syncAuthState)
        }
    }, [])

    if (
        isStandaloneRoute ||
        (pathname === '/' && (!isClient || !hasAccessToken)) ||
        (isClient && !hasAccessToken)
    ) {
        return (
            <div className="flex min-h-screen w-full flex-1 flex-col bg-background">
                <main className="flex flex-1 flex-col">{children}</main>
                <Toaster />
            </div>
        )
    }

    return (
        <>
            <AppSidebar />
            <SidebarInset className="bg-background">
                <SiteHeader />
                <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                    {children}
                </main>
                <Toaster />
            </SidebarInset>
        </>
    )
}
