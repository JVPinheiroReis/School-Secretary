'use client'

import { Search } from 'lucide-react'
import type React from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface SearchFieldProps {
    placeholder?: string
    onSearch: (value: string) => void
}

export default function SearchField({
    placeholder = 'Procurar...',
    onSearch,
}: SearchFieldProps) {
    const [value, setValue] = useState('')

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setValue(e.target.value)
    }

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        onSearch(value)
    }

    return (
        <div className="w-full max-w-md">
            <form
                className="flex w-full items-center gap-2"
                onSubmit={handleSubmit}
            >
                <div className="relative flex-1">
                    <Search
                        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                        strokeWidth={1.75}
                    />
                    <Input
                        type="text"
                        name="search"
                        placeholder={placeholder}
                        value={value}
                        onChange={handleChange}
                        aria-label="Campo de busca"
                        className="bg-card pl-8"
                    />
                </div>
                <Button type="submit" variant="default" size="default">
                    Buscar
                </Button>
            </form>
        </div>
    )
}
