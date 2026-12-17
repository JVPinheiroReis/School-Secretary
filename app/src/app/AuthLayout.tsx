'use client'

import { getCookie } from 'cookies-next'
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
    const [isClient, setIsClient] = useState(false)
    const [hasAccessToken, setHasAccessToken] = useState(false)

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

    if (isClient && !hasAccessToken) {
        return <main className="flex flex-1 flex-col">{children}</main>
    }

    return (
        <>
            <AppSidebar />
            <SidebarInset>
                <SiteHeader />
                <main className="flex flex-1 flex-col gap-4 p-4">
                    {children}
                </main>
                <Toaster />
            </SidebarInset>
        </>
    )
}
