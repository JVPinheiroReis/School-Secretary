import {
    ArrowUpRight,
    BookOpen,
    Calendar,
    ClipboardList,
    Clock,
    GraduationCap,
    Home,
    Mail,
    MapPin,
    Package,
    Phone,
    User,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { PageHeader } from '@/components/school/PageHeader'
import { Badge } from '@/components/ui/badge'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { NAVIGATION } from '@/config'
import { SCHOOL_INFO } from '@/lib/school'

const PORTAL_SHORTCUTS = [
    {
        title: 'Painel Inicial',
        description: 'Resumo de indicadores, dados cadastrais e ações rápidas.',
        href: NAVIGATION.DASHBOARD,
        icon: Home,
    },
    {
        title: 'Atividades e Agenda',
        description: 'Calendário de provas, trabalhos e entregas pedagógicas.',
        href: NAVIGATION.AGENDA,
        icon: ClipboardList,
    },
    {
        title: 'Grade de Aulas',
        description: 'Horários semanais organizados por turma e disciplina.',
        href: NAVIGATION.LESSONS,
        icon: Clock,
    },
    {
        title: 'Meu Perfil',
        description: 'Consulta de dados pessoais e ficha oficial imprimível.',
        href: NAVIGATION.PROFILE,
        icon: User,
    },
    {
        title: 'Eventos e Calendário',
        description: 'Datas comemorativas, reuniões e eventos institucionais.',
        href: NAVIGATION.EVENTS,
        icon: Calendar,
    },
    {
        title: 'Recursos da Escola',
        description: 'Disponibilidade de livros, computadores e equipamentos.',
        href: NAVIGATION.RESOURCES,
        icon: Package,
    },
]

export default function About() {
    return (
        <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
            <PageHeader
                eyebrow="Institucional"
                badge={`Ano Letivo ${SCHOOL_INFO.academicYear}`}
                title={`${SCHOOL_INFO.shortName} · ${SCHOOL_INFO.name}`}
                description="Portal oficial da secretaria escolar com informações institucionais, canais de atendimento e acesso integrado aos serviços acadêmicos."
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Card variant="institutional" className="lg:col-span-2">
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white p-0.5 shadow-2xs">
                                <Image
                                    src={SCHOOL_INFO.logoPath}
                                    alt={SCHOOL_INFO.name}
                                    width={48}
                                    height={48}
                                    className="size-full scale-125 object-contain"
                                />
                            </div>
                            <div>
                                <CardTitle className="font-serif text-xl">
                                    Sobre a Instituição
                                </CardTitle>
                                <CardDescription>
                                    Ensino Fundamental e Médio · Formação
                                    integral
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4 text-sm leading-relaxed text-foreground/90">
                        <p>
                            O <strong>{SCHOOL_INFO.name}</strong> é uma
                            instituição de ensino comprometida com a excelência
                            acadêmica e a formação cidadã de seus estudantes.
                            Oferecemos Ensino Fundamental e Médio apoiados por
                            corpo docente qualificado, planejamento pedagógico
                            estruturado e comunicação transparente com as
                            famílias.
                        </p>
                        <p>
                            Por meio da <strong>{SCHOOL_INFO.shortName}</strong>
                            , estudantes, responsáveis, professores e equipe
                            administrativa acompanham em tempo real horários,
                            atividades, eventos, comunicados oficiais e recursos
                            escolares.
                        </p>
                        <div className="flex flex-wrap gap-2 pt-2">
                            <Badge variant="institutional">
                                <GraduationCap className="size-3" />
                                Ensino Fundamental & Médio
                            </Badge>
                            <Badge variant="approved">
                                <BookOpen className="size-3" />
                                Gestão Pedagógica Integrada
                            </Badge>
                        </div>
                    </CardContent>
                </Card>

                <Card variant="institutional">
                    <CardHeader>
                        <CardTitle className="font-serif text-lg">
                            Atendimento da Secretaria
                        </CardTitle>
                        <CardDescription>
                            Canais oficiais e horário de funcionamento
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3.5 text-sm">
                        <div className="flex items-start gap-2.5">
                            <MapPin
                                className="mt-0.5 size-4 shrink-0 text-primary"
                                strokeWidth={1.75}
                            />
                            <span className="text-foreground/90">
                                {SCHOOL_INFO.address}
                            </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <Phone
                                className="size-4 shrink-0 text-primary"
                                strokeWidth={1.75}
                            />
                            <span className="tabular-nums text-foreground/90">
                                {SCHOOL_INFO.phone}
                            </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <Mail
                                className="size-4 shrink-0 text-primary"
                                strokeWidth={1.75}
                            />
                            <span className="break-all text-foreground/90">
                                {SCHOOL_INFO.email}
                            </span>
                        </div>
                        <div className="rounded-md border border-border/80 bg-muted/35 p-3 text-xs text-muted-foreground">
                            <p className="font-semibold uppercase tracking-wider text-foreground">
                                Horário de Atendimento
                            </p>
                            <p className="mt-1">{SCHOOL_INFO.serviceHours}</p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <section className="space-y-4">
                <div>
                    <h2 className="font-serif text-xl font-semibold text-foreground">
                        Serviços do Portal
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Acesse diretamente as principais áreas da secretaria
                        escolar.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {PORTAL_SHORTCUTS.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="group block"
                        >
                            <Card className="h-full transition-colors group-hover:border-primary/40 group-hover:bg-accent/30">
                                <CardContent className="flex h-full flex-col justify-between gap-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex size-9 items-center justify-center rounded-md border border-border/80 bg-muted/50 text-primary">
                                            <item.icon
                                                className="size-4"
                                                strokeWidth={1.75}
                                            />
                                        </div>
                                        <ArrowUpRight
                                            className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                                            strokeWidth={1.75}
                                        />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-foreground group-hover:text-primary">
                                            {item.title}
                                        </h3>
                                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                            {item.description}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </Link>
                    ))}
                </div>
            </section>
        </div>
    )
}
