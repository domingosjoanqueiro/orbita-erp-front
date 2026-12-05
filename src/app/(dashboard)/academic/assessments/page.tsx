// src/app/(dashboard)/academic/assessments/page.tsx

'use client';

/*
 * Notas de Alunos
 * - Professor: lança e entrega as notas das suas turmas.
 * - Administração: valida e publica as pautas e, quando preciso, corrige
 *   uma nota já lançada (com motivo). Não lança notas.
 */

import React, { useEffect, useState } from 'react';
import { BarChart3, ClipboardCheck, ClipboardEdit, PenLine } from 'lucide-react';
import { usePermission } from '@/shared/hooks/usePermission';
import { useAuth } from '@/shared/contexts/AuthContext';
import { ScoreEntryPanel } from '@/features/academic/assessments/components/ScoreEntryPanel';
import { SubmissionReviewPanel } from '@/features/academic/assessments/components/SubmissionReviewPanel';
import { CorrectionPanel } from '@/features/academic/assessments/components/CorrectionPanel';
import styles from '@/features/academic/assessments/styles/evaluation.module.css';

type Tab = 'entry' | 'review' | 'correction';

export default function AssessmentsPage() {
    const { hasPermission, hasAnyPermission } = usePermission();
    const { user } = useAuth();
    const isTeacher = !!user?.teacher;

    // Lançamento só para professores; correção só para a administração
    const canEnter = isTeacher && hasPermission('assessmentScores.read');
    const canReview = hasAnyPermission(['assessmentSubmissions.validate', 'assessmentSubmissions.publish']);
    const canCorrect = !isTeacher && hasPermission('assessmentScores.correct');

    const tabs: { key: Tab; label: string; icon: React.ReactNode; allowed: boolean }[] = [
        { key: 'entry', label: 'Lançamento', icon: <ClipboardEdit size={16} />, allowed: canEnter },
        { key: 'review', label: 'Validação e publicação', icon: <ClipboardCheck size={16} />, allowed: canReview },
        { key: 'correction', label: 'Correção de notas', icon: <PenLine size={16} />, allowed: canCorrect },
    ];
    const allowed = tabs.filter((t) => t.allowed);

    const [tab, setTab] = useState<Tab>('entry');

    // Ligações das notificações: /academic/assessments?tab=review
    useEffect(() => {
        const requested = new URLSearchParams(window.location.search).get('tab');
        // eslint-disable-next-line react-hooks/set-state-in-effect -- separador pedido no link
        if (requested === 'review' || requested === 'correction') setTab(requested);
    }, []);

    const activeTab: Tab | undefined = allowed.some((t) => t.key === tab) ? tab : allowed[0]?.key;

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <div className={styles.headerLeft}>
                    <div className={styles.headerIcon}>
                        <BarChart3 size={24} />
                    </div>
                    <div>
                        <h1 className={styles.title}>Notas de Alunos</h1>
                        <p className={styles.subtitle}>
                            {isTeacher
                                ? 'Lançamento e entrega das notas das suas turmas'
                                : 'Validação, publicação e correção das pautas'}
                        </p>
                    </div>
                </div>
            </div>

            {!activeTab ? (
                <div className={styles.panel}>
                    <div className={styles.emptyState}>
                        <ClipboardEdit size={44} className={styles.emptyIcon} />
                        <p className={styles.emptyTitle}>Sem acesso</p>
                        <p>Não tem permissão para consultar, validar ou corrigir notas.</p>
                    </div>
                </div>
            ) : (
                <>
                    {allowed.length > 1 && (
                        <div className={styles.tabs} role="tablist">
                            {allowed.map((t) => (
                                <button
                                    key={t.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === t.key}
                                    className={`${styles.tab} ${activeTab === t.key ? styles.active : ''}`}
                                    onClick={() => setTab(t.key)}
                                >
                                    {t.icon}
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    )}

                    {activeTab === 'entry' && <ScoreEntryPanel />}
                    {activeTab === 'review' && <SubmissionReviewPanel />}
                    {activeTab === 'correction' && <CorrectionPanel />}
                </>
            )}
        </div>
    );
}
