import Image from 'next/image'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { getUserInitials } from '@/lib/school'
import { cn } from '@/lib/utils'

interface UserImageProps {
    photoUrl?: string
    fullName?: string
    className?: string
}

export function UserImage({ photoUrl, fullName, className }: UserImageProps) {
    const initials = getUserInitials(fullName)

    if (photoUrl) {
        return (
            <div
                className={cn(
                    'relative size-14 shrink-0 overflow-hidden rounded-full border border-border bg-muted shadow-2xs',
                    className,
                )}
            >
                <Image
                    src={photoUrl}
                    alt={fullName || 'Foto do usuário'}
                    width={56}
                    height={56}
                    className="size-full object-cover"
                />
            </div>
        )
    }

    return (
        <Avatar
            className={cn(
                'size-14 shrink-0 border border-primary/20 shadow-2xs',
                className,
            )}
        >
            <AvatarFallback className="bg-primary text-base font-semibold tracking-wide text-primary-foreground">
                {initials}
            </AvatarFallback>
        </Avatar>
    )
}
