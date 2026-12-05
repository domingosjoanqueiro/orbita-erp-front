'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, BookOpen, CalendarCheck, PieChart, TrendingUp, Users } from 'lucide-react';
import { Card, dashboardStyles as dash, HBars, MonthColumns, ShareBar, Skeleton } from '@/features/dashboard-kit/DashboardKit';
import Link from 'next/link';
import { usePermission } from '@/shared/hooks/usePermission';
import styles from './DashboardCharts.module.css';
import { reportsService, type DashboardOverview } from '@/features/reports/reports.service';

// Gráfico sem dados: mensagem curta com o próximo passo (em vez de eixos vazios)
const ChartEmpty: React.FC<{ text: string; action?: { href: string; label: string } }> = ({ text, action }) => (
    <div className={styles.empty}>
        <span className={styles.emptyBars} aria-hidden>
            <i /><i /><i /><i /><i />
        </span>
        <p>{text}</p>
        {action && <Link href={action.href} className={styles.emptyAction}>{action.label} →</Link>}
    </div>
);

const one = (value: number | null | undefined) => (value === null || value === undefined ? '—' : value.toLocaleString('pt-PT', { maximumFractionDigits: 1 }));

/*
 * Gráficos do painel da escola: matrículas, alunos por classe e género,
 * assiduidade mensal, distribuição de notas e médias por disciplina.
 */
export const DashboardCharts: React.FC = () => {
    const { hasPermission } = usePermission();
    const [data, setData] = useState<DashboardOverview | null>(null);
    const [failed, setFailed] = useState(false);
    const allowed = hasPermission('students.read');

    useEffect(() => {
        if (!allowed) return;
        reportsService.overview().then(setData).catch(() => setFailed(true));
    }, [allowed]);

    if (!allowed || failed) return null;

    if (!data) {
        return (
            <div className={`${dash.root} ${styles.charts}`}>
                <Skeleton height={260} />
                <div className={styles.pair}>
                    <Skeleton height={240} />
                    <Skeleton height={240} />
                </div>
            </div>
        );
    }

    const yearLabel = data.academicYear ? `Ano letivo ${data.academicYear.name}` : 'Sem ano letivo';
    const enrollTotal = data.enrollmentsByMonth.reduce((sum, point) => sum + point.total, 0);
    const attendanceMonths = data.attendanceByMonth.filter(point => point.rate !== null);
    const lastAttendance = attendanceMonths[attendanceMonths.length - 1];
    const studentsTotal = data.gender.female + data.gender.male;

    return (
        <div className={`${dash.root} ${styles.charts}`}>
            <Card
                title="Matrículas por mês"
                subtitle={`Últimos 12 meses · ${enrollTotal} matrícula(s)`}
                icon={<BookOpen size={16} />}
                tone="blue"
                link={{ href: '/academic/enrollments', label: 'Matrículas' }}
            >
                {enrollTotal > 0 ? (
                    <MonthColumns
                        data={data.enrollmentsByMonth.map(point => ({ month: point.month, values: [point.total] }))}
                        series={['Matrículas']}
                        format={value => `${value} matrícula(s)`}
                    />
                ) : (
                    <ChartEmpty text="Ainda não há matrículas nos últimos 12 meses." action={{ href: '/academic/enrollments?new=1', label: 'Fazer a primeira matrícula' }} />
                )}
            </Card>

            <div className={styles.pair}>
                <Card title="Alunos ativos" subtitle={yearLabel} icon={<Users size={16} />} tone="purple" link={{ href: '/reports', label: 'Relatório' }}>
                    {studentsTotal > 0 ? (
                        <>
                            <ShareBar title="Por género" a={{ label: 'Masculino', value: data.gender.male }} b={{ label: 'Feminino', value: data.gender.female }} />
                            <div style={{ marginTop: 16 }}>
                                <HBars items={data.studentsByGrade.map(row => ({ label: row.name, value: row.total }))} empty="Sem alunos por classe." showShare />
                            </div>
                        </>
                    ) : (
                        <ChartEmpty text="Ainda não há alunos matriculados neste ano." />
                    )}
                </Card>
                <Card title="Distribuição de notas" subtitle={`${yearLabel} · ${data.grades.total} média(s) final(is)`} icon={<PieChart size={16} />} tone="orange">
                    {data.grades.total > 0 ? (
                        <>
                            <div className={dash.statGrid} style={{ marginBottom: 14 }}>
                                <div className={dash.stat}>
                                    <span className={dash.statLabel}>Média geral</span>
                                    <span className={dash.statValue}>{one(data.grades.average)}</span>
                                </div>
                                <div className={dash.stat}>
                                    <span className={dash.statLabel}>Aprovação</span>
                                    <span className={dash.statValue}>{data.grades.approvalRate === null ? '—' : `${one(data.grades.approvalRate)}%`}</span>
                                </div>
                            </div>
                            <HBars items={data.grades.distribution.map(row => ({ label: row.label, value: row.total }))} empty="" showShare />
                        </>
                    ) : (
                        <ChartEmpty text="As notas aparecem aqui quando as pautas tiverem média final." />
                    )}
                </Card>
            </div>

            <Card
                title="Assiduidade mensal"
                subtitle={lastAttendance ? `Último mês com registos: ${one(lastAttendance.rate)}% de presença` : 'Últimos 6 meses'}
                icon={<CalendarCheck size={16} />}
                tone="green"
                link={{ href: '/attendance', label: 'Presenças' }}
            >
                {attendanceMonths.length > 0 ? (
                    <MonthColumns
                        data={data.attendanceByMonth.map(point => ({ month: point.month, values: [point.rate ?? 0] }))}
                        series={['Taxa de presença']}
                        format={value => (value ? `${one(value)}%` : 'Sem registos')}
                        compact={value => `${value}%`}
                    />
                ) : (
                    <ChartEmpty text="Ainda não há presenças registadas nos últimos 6 meses." />
                )}
            </Card>

            <Card
                title="Média por disciplina"
                subtitle={`${yearLabel} · escala 0–20`}
                icon={<BarChart3 size={16} />}
                tone="teal"
                link={{ href: '/reports?tab=performance', label: 'Aproveitamento' }}
            >
                {data.subjects.length > 0 ? (
                    <>
                        <HBars
                            items={data.subjects.map(row => ({
                                label: row.name,
                                value: row.average,
                                display: `${one(row.average)} · ${row.approvalRate === null ? '—' : `${one(row.approvalRate)}%`} aprov.`,
                            }))}
                            empty=""
                        />
                        <p className={styles.note}>
                            <TrendingUp size={13} /> Média final das pautas e percentagem de alunos com nota ≥ 10.
                        </p>
                    </>
                ) : (
                    <ChartEmpty text="Ainda não há médias lançadas." />
                )}
            </Card>
        </div>
    );
};
