import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Mono, IBM_Plex_Sans, Source_Serif_4 } from 'next/font/google'
import './globals.css'
import { PwaRegistrar } from '@/components/PwaRegistrar'
import { ThemeProvider } from '@/components/ThemeProvider'
import { SidebarProvider } from '@/components/ui/sidebar'
import { UserProvider } from '@/contexts/UserContext'
import { SCHOOL_INFO } from '@/lib/school'
import AuthLayout from './AuthLayout'

const ibmPlexSans = IBM_Plex_Sans({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    variable: '--font-ibm-plex-sans',
    display: 'swap',
})

const sourceSerif = Source_Serif_4({
    subsets: ['latin'],
    weight: ['500', '600', '700'],
    variable: '--font-source-serif',
    display: 'swap',
})

const ibmPlexMono = IBM_Plex_Mono({
    subsets: ['latin'],
    weight: ['400', '500'],
    variable: '--font-ibm-plex-mono',
    display: 'swap',
})

export const metadata: Metadata = {
    title: `${SCHOOL_INFO.shortName} · ${SCHOOL_INFO.name}`,
    description: `Portal oficial da ${SCHOOL_INFO.shortName} do ${SCHOOL_INFO.name}. Acompanhamento acadêmico, calendário, frequência e gestão escolar.`,
    manifest: '/manifest.webmanifest',
    appleWebApp: {
        capable: true,
        statusBarStyle: 'default',
        title: SCHOOL_INFO.shortName,
    },
}

export const viewport: Viewport = {
    themeColor: '#1b3158',
}

export default function RootLayout({
    children,
}: Readonly<{ children: React.ReactNode }>) {
    return (
        <html
            lang="pt-BR"
            suppressHydrationWarning
            className={`${ibmPlexSans.variable} ${sourceSerif.variable} ${ibmPlexMono.variable}`}
        >
            <body className="min-h-screen bg-background text-foreground font-sans antialiased">
                <UserProvider>
                    <ThemeProvider>
                        <SidebarProvider>
                            <PwaRegistrar />
                            <AuthLayout>{children}</AuthLayout>
                        </SidebarProvider>
                    </ThemeProvider>
                </UserProvider>
            </body>
        </html>
    )
}
