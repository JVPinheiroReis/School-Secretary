'use client'

import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CalendarIcon, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import { PageHeader } from '@/components/school/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useGroups } from '@/hooks/useGroup'
import { useLessons } from '@/hooks/useLesson'
import { useUser } from '@/hooks/useUser'
import { useWeeklyLessonPlans } from '@/hooks/useWeeklyLessonPlan'
import { getLocalDateIso } from '@/lib/formatters'
import { SCHOOL_INFO } from '@/lib/school'
import { cn } from '@/lib/utils'
import type { LessonProps } from '@/types/lesson'
import type {
    WeeklyLessonPlanPostProps,
    WeeklyLessonPlanProps,
} from '@/types/weeklyLessonPlan'

const DAY_OPTIONS = [
    { id: 0, label: 'Domingo' },
    { id: 1, label: 'Segunda-feira' },
    { id: 2, label: 'Terça-feira' },
    { id: 3, label: 'Quarta-feira' },
    { id: 4, label: 'Quinta-feira' },
    { id: 5, label: 'Sexta-feira' },
    { id: 6, label: 'Sábado' },
]

const planItemSchema = z.object({
    professor: z.number().positive(),
    lesson: z.number().positive(),
    week_start_date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, 'Selecione uma data de semana válida.'),
    planning_content: z
        .string()
        .min(1, 'Preencha o conteúdo planejado antes de salvar.'),
    objectives: z.string().optional(),
    resources_needed: z.string().optional(),
    notes: z.string().optional(),
})

function getThisWeekStartDate(): string {
    const today = new Date()
    const dayOfWeek = today.getDay()
    const diff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1)
    const monday = new Date(today.setDate(diff))
    return getLocalDateIso(monday)
}

export default function WeekPlanningPage() {
    const [selectedGroup, setSelectedGroup] = useState<number>()
    const [selectedWeek, setSelectedWeek] = useState<string>(
        getThisWeekStartDate(),
    )
    const [lessonPlans, setLessonPlans] = useState<
        Record<number, WeeklyLessonPlanProps>
    >({})
    const [lessons, setLessons] = useState<LessonProps[]>([])
    const [saving, setSaving] = useState(false)

    const { data: userInfo, loading: loadingUser } = useUser()
    const { groups, loading: loadingGroups, error: errorGroups } = useGroups()
    const { data: allLessons, loading: loadingLessons } = useLessons()
    const {
        data: weeklyPlans,
        loading: loadingPlans,
        createWeeklyLessonPlan,
        updateWeeklyLessonPlan,
        refetch,
    } = useWeeklyLessonPlans()

    useEffect(() => {
        if (selectedGroup && allLessons && userInfo?.profile_details) {
            let professorId: number | undefined
            const profile = userInfo.profile_details
            if (userInfo.role === 'PROFESSOR' && 'id' in profile) {
                professorId = (profile as { id: number }).id
            }

            if (professorId) {
                const filteredLessons = allLessons.filter(
                    (lesson) =>
                        lesson.group === selectedGroup &&
                        lesson.professor === professorId,
                )
                setLessons(filteredLessons)
            }
        } else {
            setLessons([])
        }
    }, [selectedGroup, allLessons, userInfo])

    useEffect(() => {
        if (selectedGroup && selectedWeek && weeklyPlans) {
            const weekPlans = weeklyPlans.filter(
                (plan) =>
                    plan.lesson_details?.group === selectedGroup &&
                    plan.week_start_date === selectedWeek,
            )

            const newLessonPlans: Record<number, WeeklyLessonPlanProps> = {}
            weekPlans.forEach((plan) => {
                if (plan.lesson) {
                    newLessonPlans[plan.lesson] = plan
                }
            })

            setLessonPlans(newLessonPlans)
        }
    }, [selectedGroup, selectedWeek, weeklyPlans])

    function getDayLabel(day: number) {
        return DAY_OPTIONS.find((opt) => opt.id === day)?.label || ''
    }

    const handlePlanChange = (
        lessonId: number,
        field: keyof WeeklyLessonPlanPostProps,
        value: string,
    ) => {
        if (!userInfo?.profile_details) {
            toast.error('Informações do professor não carregadas.')
            return
        }

        let professorId: number | undefined
        const profile = userInfo.profile_details
        if (userInfo.role === 'PROFESSOR' && 'id' in profile) {
            professorId = (profile as { id: number }).id
        }

        if (!professorId) {
            toast.error('Não foi possível identificar o professor.')
            return
        }

        setLessonPlans((prev) => {
            const existingPlan = prev[lessonId]

            if (existingPlan) {
                return {
                    ...prev,
                    [lessonId]: {
                        ...existingPlan,
                        [field]: value,
                    },
                }
            }

            return {
                ...prev,
                [lessonId]: {
                    id: -1,
                    professor: professorId,
                    lesson: lessonId,
                    week_start_date: selectedWeek,
                    planning_content: field === 'planning_content' ? value : '',
                    objectives: field === 'objectives' ? value : '',
                    resources_needed: field === 'resources_needed' ? value : '',
                    notes: field === 'notes' ? value : '',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                } as unknown as WeeklyLessonPlanProps,
            }
        })
    }

    const handleSave = async () => {
        if (!userInfo?.profile_details) {
            toast.error('Informações do professor não carregadas.')
            return
        }

        let professorId: number | undefined
        const profile = userInfo.profile_details
        if (userInfo.role === 'PROFESSOR' && 'id' in profile) {
            professorId = (profile as { id: number }).id
        }

        if (!professorId) {
            toast.error('Não foi possível identificar o professor.')
            return
        }

        const entries = Object.values(lessonPlans)
        if (entries.length === 0) {
            toast.error('Preencha ao menos uma aula antes de salvar.')
            return
        }

        setSaving(true)
        try {
            for (const plan of entries) {
                const planData: WeeklyLessonPlanPostProps = {
                    professor: professorId,
                    lesson: plan.lesson,
                    week_start_date: selectedWeek,
                    planning_content: plan.planning_content || '',
                    objectives: plan.objectives || '',
                    resources_needed: plan.resources_needed || '',
                    notes: plan.notes || '',
                }

                const parsed = planItemSchema.safeParse(planData)
                if (!parsed.success) {
                    toast.error(
                        parsed.error.issues[0]?.message ||
                            'Verifique os campos preenchidos.',
                    )
                    setSaving(false)
                    return
                }

                if (plan.id === -1 || !plan.id) {
                    await createWeeklyLessonPlan(planData)
                } else {
                    await updateWeeklyLessonPlan(plan.id, planData)
                }
            }

            toast.success('Planejamento salvo com sucesso!')
            refetch()
        } catch (error) {
            console.error('Error saving planning:', error)
            toast.error('Erro ao salvar o planejamento. Tente novamente.')
        } finally {
            setSaving(false)
        }
    }

    if (loadingUser || loadingGroups || loadingLessons || loadingPlans)
        return <FullScreenLoading />

    if (errorGroups) return <FullScreenError error={errorGroups} />

    const selectedDateObj = selectedWeek ? parseISO(selectedWeek) : undefined

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Área Docente"
                badge={`${SCHOOL_INFO.academicYear} · ${SCHOOL_INFO.currentTerm}`}
                title="Planejamento Semanal"
                description="Registre conteúdos programáticos, objetivos pedagógicos e recursos das aulas por turma e semana."
                actions={
                    selectedGroup && lessons.length > 0 ? (
                        <Button
                            onClick={() => void handleSave()}
                            disabled={saving}
                        >
                            <Save className="size-4" strokeWidth={1.75} />
                            <span>
                                {saving ? 'Salvando...' : 'Salvar Planejamento'}
                            </span>
                        </Button>
                    ) : undefined
                }
            />

            <Card variant="institutional">
                <CardHeader>
                    <CardTitle className="text-base">
                        Parâmetros da Semana Letiva
                    </CardTitle>
                    <CardDescription>
                        Selecione a turma e a data de início da semana.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="group">Turma</Label>
                            <Select
                                value={
                                    selectedGroup ? String(selectedGroup) : ''
                                }
                                onValueChange={(value) =>
                                    setSelectedGroup(
                                        value ? Number(value) : undefined,
                                    )
                                }
                            >
                                <SelectTrigger id="group" className="w-full">
                                    <SelectValue placeholder="Selecione uma turma" />
                                </SelectTrigger>
                                <SelectContent>
                                    {groups.map((group) => (
                                        <SelectItem
                                            key={group.id}
                                            value={String(group.id)}
                                        >
                                            {group.full_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="week-start">Semana de</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        id="week-start"
                                        type="button"
                                        variant="outline"
                                        className={cn(
                                            'w-full justify-start text-left font-normal tabular-nums',
                                            !selectedDateObj &&
                                                'text-muted-foreground',
                                        )}
                                    >
                                        <CalendarIcon className="size-4 text-primary" />
                                        {selectedDateObj
                                            ? format(
                                                  selectedDateObj,
                                                  "dd 'de' MMMM 'de' yyyy",
                                                  { locale: ptBR },
                                              )
                                            : 'Selecione a data'}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                    className="w-auto p-0"
                                    align="start"
                                >
                                    <Calendar
                                        mode="single"
                                        selected={selectedDateObj}
                                        onSelect={(date) => {
                                            if (date) {
                                                setSelectedWeek(
                                                    format(date, 'yyyy-MM-dd'),
                                                )
                                            }
                                        }}
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {selectedGroup && lessons.length > 0 ? (
                <div className="space-y-4">
                    {lessons
                        .filter(
                            (lesson) =>
                                lesson.day !== undefined &&
                                lesson.day >= 0 &&
                                lesson.day <= 6,
                        )
                        .sort((a, b) => a.day - b.day)
                        .map((lesson) => {
                            const plan =
                                lessonPlans[lesson.id] ||
                                ({
                                    planning_content: '',
                                    objectives: '',
                                    resources_needed: '',
                                    notes: '',
                                } as WeeklyLessonPlanProps)

                            return (
                                <Card key={lesson.id} variant="institutional">
                                    <CardHeader>
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div>
                                                <CardTitle className="font-serif text-lg">
                                                    {getDayLabel(lesson.day)} —{' '}
                                                    {
                                                        lesson.subject_details
                                                            ?.full_name
                                                    }
                                                </CardTitle>
                                                <CardDescription>
                                                    Registro pedagógico da aula
                                                </CardDescription>
                                            </div>
                                            <Badge variant="institutional">
                                                {lesson.time}º Horário
                                            </Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label
                                                htmlFor={`planning-${lesson.id}`}
                                            >
                                                Planejamento da Aula
                                            </Label>
                                            <Textarea
                                                id={`planning-${lesson.id}`}
                                                value={
                                                    plan.planning_content || ''
                                                }
                                                onChange={(e) =>
                                                    handlePlanChange(
                                                        lesson.id,
                                                        'planning_content',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Descreva o conteúdo e atividades planejadas para esta aula..."
                                                className="min-h-[110px]"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label
                                                htmlFor={`objectives-${lesson.id}`}
                                            >
                                                Objetivos de Aprendizagem
                                            </Label>
                                            <Textarea
                                                id={`objectives-${lesson.id}`}
                                                value={plan.objectives || ''}
                                                onChange={(e) =>
                                                    handlePlanChange(
                                                        lesson.id,
                                                        'objectives',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Quais são os objetivos esperados ao final da aula?"
                                                className="min-h-[110px]"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label
                                                htmlFor={`resources-${lesson.id}`}
                                            >
                                                Recursos Necessários
                                            </Label>
                                            <Textarea
                                                id={`resources-${lesson.id}`}
                                                value={
                                                    plan.resources_needed || ''
                                                }
                                                onChange={(e) =>
                                                    handlePlanChange(
                                                        lesson.id,
                                                        'resources_needed',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Materiais didáticos, laboratório, projetor ou livros..."
                                                className="min-h-[96px]"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label
                                                htmlFor={`notes-${lesson.id}`}
                                            >
                                                Observações
                                            </Label>
                                            <Textarea
                                                id={`notes-${lesson.id}`}
                                                value={plan.notes || ''}
                                                onChange={(e) =>
                                                    handlePlanChange(
                                                        lesson.id,
                                                        'notes',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Outras observações importantes para a coordenação..."
                                                className="min-h-[96px]"
                                            />
                                        </div>
                                    </CardContent>
                                </Card>
                            )
                        })}

                    <div className="flex justify-end">
                        <Button
                            onClick={() => void handleSave()}
                            disabled={saving}
                            size="lg"
                        >
                            <Save className="size-4" strokeWidth={1.75} />
                            <span>
                                {saving ? 'Salvando...' : 'Salvar Planejamento'}
                            </span>
                        </Button>
                    </div>
                </div>
            ) : selectedGroup ? (
                <Card variant="institutional">
                    <CardContent className="py-10 text-center text-sm text-muted-foreground">
                        Nenhuma aula encontrada para esta turma no seu cadastro
                        docente.
                    </CardContent>
                </Card>
            ) : null}
        </div>
    )
}
