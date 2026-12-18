import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'Secretaria Escolar · Colégio Exemplo',
        short_name: 'Secretaria Escolar',
        description:
            'Portal acadêmico e administrativo para estudantes, responsáveis, professores e secretaria escolar.',
        start_url: '/dashboard',
        display: 'standalone',
        background_color: '#f8fafc',
        theme_color: '#1b3158',
        lang: 'pt-BR',
        icons: [
            {
                src: '/logo-4.png',
                sizes: '192x192',
                type: 'image/png',
            },
            {
                src: '/logo-7.png',
                sizes: '512x512',
                type: 'image/png',
            },
        ],
    }
}
