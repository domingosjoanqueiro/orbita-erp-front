'use client';

import React, { useEffect, useState } from 'react';
import { BookOpen, PieChart, Users } from 'lucide-react';
import { Card, CategoryColumns, dashboardStyles as dash, Donut, HBars, MonthColumns, RingStat, Skeleton } from '@/features/dashboard-kit/DashboardKit';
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

// Negativa, Suficiente, Bom, Muito bom
const GRADE_COLORS = ['#F43F5E', '#F59E0B', '#6366F1', '#10B981'];

const one = (value: number | null | undefined) => (value === null || value === undefined ? '—' : value.toLocaleString('pt-PT', { maximumFractionDigits: 1 }));

/*
 * Gráficos do painel da escola: matrículas, alunos (género e classe) e
 * distribuição de notas.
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
                            <Donut
                                centerLabel={studentsTotal === 1 ? 'aluno' : 'alunos'}
                                slices={[
                                    { label: 'Masculino', value: data.gender.male, color: '#6366F1' },
                                    { label: 'Feminino', value: data.gender.female, color: '#EC4899' },
                                ]}
                            />
                            <p className={styles.sectionLabel}>Por classe</p>
                            <HBars items={data.studentsByGrade.map(row => ({ label: row.name, value: row.total }))} empty="Sem alunos por classe." showShare />
                        </>
                    ) : (
                        <ChartEmpty text="Ainda não há alunos matriculados neste ano." />
                    )}
                </Card>
                <Card title="Distribuição de notas" subtitle={`${yearLabel} · ${data.grades.total} média(s) final(is)`} icon={<PieChart size={16} />} tone="orange">
                    {data.grades.total > 0 ? (
                        <>
                            <div className={styles.gradeSummary}>
                                <div className={styles.average}>
                                    <span className={styles.averageValue}>{one(data.grades.average)}</span>
                                    <span className={styles.averageLabel}>Média geral <small>/ 20</small></span>
                                </div>
                                <RingStat value={data.grades.approvalRate} label="Aprovação" hint="Notas ≥ 10" />
                            </div>
                            <CategoryColumns
                                items={data.grades.distribution.map((row, index) => ({
                                    label: row.label.replace(/\s*\(.*\)$/, ''),
                                    value: row.total,
                                    color: GRADE_COLORS[index] ?? '#6366F1',
                                }))}
                            />
                        </>
                    ) : (
                        <ChartEmpty text="As notas aparecem aqui quando as pautas tiverem média final." />
                    )}
                </Card>
            </div>

        </div>
    );
};
