import { User } from 'lucide-react'
import Image from 'next/image'
import { cn } from '@/lib/utils'

interface UserImageProps {
    photoUrl?: string
    fullName?: string
    className?: string
}

export function UserImage({ photoUrl, fullName, className }: UserImageProps) {
    return (
        <div className={cn('flex items-center justify-center', className)}>
            {photoUrl ? (
                <Image
                    src={photoUrl}
                    alt={fullName || 'Foto do usuário'}
                    width={160}
                    height={160}
                    className="size-36 rounded-lg border border-border object-cover shadow-xs"
                />
            ) : (
                <div className="flex size-36 items-center justify-center rounded-lg border border-border bg-muted/60 text-primary/70">
                    <User className="size-16" strokeWidth={1.5} />
                </div>
            )}
        </div>
    )
}
