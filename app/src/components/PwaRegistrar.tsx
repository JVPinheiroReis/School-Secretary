'use client'

import { useEffect } from 'react'

export function PwaRegistrar() {
    useEffect(() => {
        if (
            typeof window === 'undefined' ||
            !('serviceWorker' in navigator) ||
            process.env.NODE_ENV === 'test'
        ) {
            return
        }

        void navigator.serviceWorker.register('/sw.js').catch(() => {})
    }, [])

    return null
}
