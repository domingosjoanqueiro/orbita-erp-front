// src/features/academic/assessments/components/SubmissionReviewPanel.tsx

'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle, ClipboardCheck, Send, Undo2 } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import { Select } from '@/shared/components/ui/Select/Select';
import { Input } from '@/shared/components/ui/Input/Input';
import { Textarea } from '@/shared/components/ui/Textarea/Textarea';
import { Modal } from '@/shared/components/ui/Modal/Modal';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog/ConfirmDialog';
import { Pagination } from '@/shared/components/ui/Pagination/Pagination';
import { useToast } from '@/shared/contexts/ToastContext';
import { useLoading } from '@/shared/contexts/LoadingContext';
import { usePermission } from '@/shared/hooks/usePermission';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { assessmentService } from '../services/assessment.service';
import {
    ACADEMIC_PERIOD_LABELS,
    SUBMISSION_STATUS_LABELS,
    type AcademicPeriod,
    type AssessmentSubmission,
    type AssessmentSubmissionFilters,
    type SubmissionStatus,
} from '../types/assessment.types';
import { shortGrade } from './EvaluationUI';
import { usePendingSubmissions } from '@/shared/hooks/usePendingSubmissions';
import styles from '../styles/evaluation.module.css';

type ReviewAction = 'validate' | 'publish';

const formatDateTime = (value: string | null) =>
    value
        ? new Date(value).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '—';

export const SubmissionReviewPanel: React.FC = () => {
    const { showSuccess, showError } = useToast();
    const { startLoading, stopLoading } = useLoading();
    const { hasPermission } = usePermission();
    const canValidate = hasPermission('assessmentSubmissions.validate');
    const canPublish = hasPermission('assessmentSubmissions.publish');

    const [filters, setFilters] = useState<AssessmentSubmissionFilters>({ page: 1, limit: 10, status: 'SUBMITTED' });
    const [search, setSearch] = useState('');
    const [items, setItems] = useState<AssessmentSubmission[]>([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [confirm, setConfirm] = useState<{ action: ReviewAction; item: AssessmentSubmission } | null>(null);
    const [returning, setReturning] = useState<AssessmentSubmission | null>(null);
    const [reason, setReason] = useState('');
    const [reasonError, setReasonError] = useState<string | undefined>();
    const [isBusy, setIsBusy] = useState(false);
    const [refresh, setRefresh] = useState(0);
    const pending = usePendingSubmissions(true, String(refresh));

    const load = async () => {
        try {
            setIsLoading(true);
            const response = await assessmentService.getSubmissions(filters);
            setItems(response.data);
            setTotal(response.total);
            setTotalPages(response.totalPages);
        } catch (error) {
            setItems([]);
            setTotal(0);
            showError('Erro', getApiErrorMessage(error, 'Não foi possível carregar as submissões'));
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, [filters]);

    const updateFilters = (changes: Partial<AssessmentSubmissionFilters>) =>
        setFilters(prev => ({ ...prev, ...changes, page: 1 }));

    const runAction = async (
        action: 'validate' | 'return' | 'publish',
        item: AssessmentSubmission,
        returnReason?: string
    ) => {
        try {
            setIsBusy(true);
            startLoading();
            const result = await assessmentService.reviewSubmission(action, {
                teacherAssignmentUuid: item.teacherAssignmentUuid,
                academicPeriod: item.academicPeriod,
                reason: returnReason,
            });
            showSuccess('Concluído', result.message);
            setConfirm(null);
            setReturning(null);
            setReason('');
            await load();
            setRefresh(value => value + 1);
        } catch (error) {
            showError('Erro', getApiErrorMessage(error));
        } finally {
            setIsBusy(false);
            stopLoading();
        }
    };

    const handleReturn = () => {
        if (!returning) return;
        if (!reason.trim()) {
            setReasonError('Indique o motivo da devolução');
            return;
        }
        runAction('return', returning, reason.trim());
    };

    const TABS: { status: SubmissionStatus; label: string; hint: string; count?: number }[] = [
        { status: 'SUBMITTED', label: 'Por validar', hint: 'Entregues pelos professores. Confirme se estão corretas ou devolva com o motivo.', count: pending?.submitted },
        { status: 'VALIDATED', label: 'Por publicar', hint: 'Já validadas. Ao publicar, os alunos passam a ver as notas.', count: pending?.validated },
        { status: 'PUBLISHED', label: 'Publicadas', hint: 'Os alunos já veem estas notas.' },
        { status: 'RETURNED', label: 'Devolvidas', hint: 'Voltaram ao professor para correção.' },
    ];
    const activeTab = TABS.find(tab => tab.status === filters.status) ?? TABS[0];
    const STATUS_TONE: Record<string, string> = { SUBMITTED: '#F59E0B', VALIDATED: '#6366F1', PUBLISHED: '#10B981', RETURNED: '#F43F5E' };

    return (
        <>
            <div className={styles.panel}>
                <div className={styles.statusTabs} role="tablist">
                    {TABS.map(tab => (
                        <button
                            key={tab.status}
                            type="button"
                            role="tab"
                            aria-selected={tab.status === activeTab.status}
                            className={`${styles.statusTab} ${tab.status === activeTab.status ? styles.statusTabOn : ''}`}
                            onClick={() => updateFilters({ status: tab.status })}
                        >
                            {tab.label}
                            {!!tab.count && <span className={styles.statusCount}>{tab.count}</span>}
                        </button>
                    ))}
                </div>
                <p className={styles.reviewHint}>{activeTab.hint}</p>

                <div className={styles.reviewTools}>
                    <Select
                        value={filters.academicPeriod ?? ''}
                        onChange={e => updateFilters({ academicPeriod: (e.target.value || undefined) as AcademicPeriod | undefined })}
                        options={[
                            { value: '', label: 'Todos os períodos' },
                            ...(Object.keys(ACADEMIC_PERIOD_LABELS) as AcademicPeriod[]).map(p => ({ value: p, label: ACADEMIC_PERIOD_LABELS[p] })),
                        ]}
                        fullWidth
                    />
                    <Input
                        placeholder="Pesquisar turma, disciplina ou professor"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && updateFilters({ search: search.trim() || undefined })}
                        fullWidth
                    />
                </div>
            </div>

            <div className={styles.panel}>
                {isLoading && <p className={styles.loadingText}>A carregar…</p>}

                {!isLoading && items.length === 0 && (
                    <div className={styles.emptyState}>
                        <ClipboardCheck size={44} className={styles.emptyIcon} />
                        <p className={styles.emptyTitle}>
                            {activeTab.status === 'SUBMITTED' ? 'Nada por validar' : activeTab.status === 'VALIDATED' ? 'Nada por publicar' : 'Sem notas aqui'}
                        </p>
                    </div>
                )}

                {!isLoading && items.length > 0 && (
                    <div className={styles.reviewList}>
                        {items.map(item => {
                            const primary =
                                item.status === 'SUBMITTED' && canValidate ? 'validate'
                                : (item.status === 'VALIDATED' || item.status === 'SUBMITTED') && canPublish ? 'publish'
                                : null;
                            const canReturn = canValidate && item.status !== 'RETURNED' && item.status !== 'DRAFT';
                            return (
                                <div key={item.uuid} className={styles.reviewItem}>
                                    <span className={styles.reviewIcon} style={{ background: STATUS_TONE[item.status] ?? '#94A3B8' }}>
                                        {item.subjectName.slice(0, 2).toUpperCase()}
                                    </span>
                                    <div className={styles.reviewBody}>
                                        <span className={styles.reviewTitle}>
                                            {item.subjectName} · {shortGrade(item.gradeName)}, Turma {item.className}
                                        </span>
                                        <span className={styles.reviewMeta}>
                                            {item.teacherName} · {ACADEMIC_PERIOD_LABELS[item.academicPeriod] ?? item.academicPeriod}
                                            {item.submittedAt ? ` · entregue a ${formatDateTime(item.submittedAt)}` : ''}
                                        </span>
                                        {item.status === 'RETURNED' && item.returnedReason && (
                                            <span className={styles.reviewReason}>Motivo: {item.returnedReason}</span>
                                        )}
                                    </div>
                                    <div className={styles.reviewActions}>
                                        {canReturn && (
                                            <button type="button" className={styles.linkButton}
                                                onClick={() => { setReturning(item); setReason(''); setReasonError(undefined); }}>
                                                <Undo2 size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                                                Devolver
                                            </button>
                                        )}
                                        {primary === 'validate' && (
                                            <Button size="sm" icon={<CheckCircle size={14} />}
                                                onClick={() => setConfirm({ action: 'validate', item })}>
                                                Validar
                                            </Button>
                                        )}
                                        {primary === 'publish' && (
                                            <Button size="sm" icon={<Send size={14} />}
                                                onClick={() => setConfirm({ action: 'publish', item })}>
                                                Publicar
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <Pagination
                    page={filters.page || 1}
                    totalPages={totalPages}
                    total={total}
                    limit={filters.limit || 10}
                    onPageChange={page => setFilters(prev => ({ ...prev, page }))}
                    onLimitChange={limit => updateFilters({ limit })}
                    itemLabel="pautas"
                    disabled={isLoading}
                />
            </div>

            <ConfirmDialog
                isOpen={confirm !== null}
                onClose={() => setConfirm(null)}
                onConfirm={() => confirm && runAction(confirm.action, confirm.item)}
                title={confirm?.action === 'publish' ? 'Publicar notas' : 'Validar notas'}
                message={
                    confirm?.action === 'publish'
                        ? `As médias de ${confirm.item.subjectName} (${shortGrade(confirm.item.gradeName)}, Turma ${confirm.item.className}) serão calculadas e os alunos passam a ver as notas. Continuar?`
                        : `Confirma a validação das notas de ${confirm?.item.subjectName ?? ''} (${confirm?.item.gradeName ?? ''} ${confirm?.item.className ?? ''})?`
                }
                type={confirm?.action === 'publish' ? 'warning' : 'info'}
                confirmText={confirm?.action === 'publish' ? 'Publicar' : 'Validar'}
                isLoading={isBusy}
            />

            <Modal
                isOpen={returning !== null}
                onClose={() => setReturning(null)}
                title="Devolver notas ao professor"
                size="md"
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                    <p className={styles.hint}>
                        {returning?.subjectName} — {returning?.gradeName} {returning?.className} ({returning ? ACADEMIC_PERIOD_LABELS[returning.academicPeriod] : ''}).
                        {returning?.status === 'PUBLISHED' && ' A pauta publicada será reaberta.'}
                    </p>
                    <Textarea
                        label="Motivo *"
                        value={reason}
                        onChange={e => { setReason(e.target.value); setReasonError(undefined); }}
                        error={reasonError}
                        maxLength={1000}
                        rows={4}
                        fullWidth
                    />
                    <div className={styles.actionsGroup} style={{ justifyContent: 'flex-end' }}>
                        <Button variant="secondary" onClick={() => setReturning(null)} disabled={isBusy}>
                            Cancelar
                        </Button>
                        <Button variant="warning" icon={<Undo2 size={16} />} onClick={handleReturn} isLoading={isBusy} disabled={isBusy}>
                            Devolver
                        </Button>
                    </div>
                </div>
            </Modal>
        </>
    );
};
