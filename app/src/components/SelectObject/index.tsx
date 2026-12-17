'use client'

import type React from 'react'
import { useState } from 'react'
import type { SelectOptionProps } from '@/types/routeObject'

export default function SelectObject({
    options,
    onSelect,
}: {
    options: SelectOptionProps[] | undefined
    onSelect: (value: number | undefined) => void
}) {
    const [selected, setSelected] = useState<string>('')

    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setSelected(e.target.value)
        onSelect(Number(e.target.value))
    }

    return (
        <div className="flex w-full max-w-xs items-center">
            <select
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1.5 text-sm text-foreground shadow-2xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
                value={selected}
                onChange={handleChange}
                required
            >
                <option value="" disabled>
                    Selecione uma opção
                </option>
                {(options ?? []).map((elm) => (
                    <option key={elm.id} value={elm.id}>
                        {elm.short_name}
                    </option>
                ))}
            </select>
        </div>
    )
}
