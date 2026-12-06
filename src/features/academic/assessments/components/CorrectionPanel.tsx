'use client';

/*
 * Correção de notas (administração).
 * O lançamento é do professor; aqui só se corrige uma nota já lançada,
 * com motivo obrigatório. Cada correção fica no histórico.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { History, PenLine } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import { Modal } from '@/shared/components/ui/Modal/Modal';
import { useToast } from '@/shared/contexts/ToastContext';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { ApiService } from '@/shared/services/api/api.service';
import { extractApiData } from '@/shared/utils/api.utils';
import { assessmentService } from '../services/assessment.service';
import type { AcademicPeriod, AssessmentContext, Gradebook, GradebookAssessment, GradebookStudent, TeacherAssignmentOption } from '../types/assessment.types';
import { AssignmentPicker, PeriodChips, StudentCell } from './EvaluationUI';
import styles from '../styles/evaluation.module.css';
import local from './CorrectionPanel.module.css';

interface Correction {
  uuid: string;
  academicPeriod: string;
  oldScore: string | number | null;
  newScore: string | number;
  reason: string;
  createdAt: string;
  ruleName: string;
  studentName: string;
  correctedBy: string;
}

class CorrectionService extends ApiService {
  constructor() {
    super('company');
  }
  async correct(data: { teacherAssignmentUuid: string; assessmentRuleUuid: string; academicPeriod: AcademicPeriod; studentUuid: string; score: number; reason: string }) {
    return extractApiData(await this.post<unknown>('/assessment-scores/corrections', data));
  }
  async history(teacherAssignmentUuid: string): Promise<Correction[]> {
    return extractApiData<Correction[]>(await this.get<unknown>('/assessment-scores/corrections', { params: { teacherAssignmentUuid } })) ?? [];
  }
}
const correctionService = new CorrectionService();

const fmt = (v: number | string | null) => (v === null || v === undefined || v === '' ? '—' : Number(v).toLocaleString('pt-PT', { maximumFractionDigits: 2 }));

export const CorrectionPanel: React.FC = () => {
  const { showSuccess, showError } = useToast();
  const [assignments, setAssignments] = useState<TeacherAssignmentOption[]>([]);
  const [assignmentUuid, setAssignmentUuid] = useState('');
  const [context, setContext] = useState<AssessmentContext | null>(null);
  const [period, setPeriod] = useState<AcademicPeriod | ''>('');
  const [gradebook, setGradebook] = useState<Gradebook | null>(null);
  const [history, setHistory] = useState<Correction[]>([]);
  const [editing, setEditing] = useState<{ student: GradebookStudent; assessment: GradebookAssessment } | null>(null);
  const [newScore, setNewScore] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    assessmentService.getTeacherAssignments(false).then(setAssignments).catch((err) => showError('Erro', getApiErrorMessage(err)));
  }, [showError]);

  useEffect(() => {
    if (!assignmentUuid) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- nova disciplina escolhida
    setGradebook(null);
    assessmentService.getContext(assignmentUuid).then((ctx) => {
      setContext(ctx);
      setPeriod(ctx.periods[0]?.academicPeriod ?? '');
    }).catch((err) => showError('Erro', getApiErrorMessage(err)));
    correctionService.history(assignmentUuid).then(setHistory).catch(() => setHistory([]));
  }, [assignmentUuid, showError]);

  const loadGradebook = useCallback(async () => {
    if (!assignmentUuid || !period) return;
    try {
      setGradebook(await assessmentService.getGradebook(assignmentUuid, period));
    } catch (err) {
      setGradebook(null);
      showError('Erro', getApiErrorMessage(err));
    }
  }, [assignmentUuid, period, showError]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- período escolhido
    loadGradebook();
  }, [loadGradebook]);

  const open = (student: GradebookStudent, assessment: GradebookAssessment) => {
    setEditing({ student, assessment });
    setNewScore(assessment.score === null ? '' : String(assessment.score));
    setReason('');
  };

  const save = async () => {
    if (!editing || !period) return;
    const score = Number(newScore.replace(',', '.'));
    if (!Number.isFinite(score) || score < 0 || score > editing.assessment.maximumScore) {
      showError('Nota inválida', `Indique uma nota entre 0 e ${editing.assessment.maximumScore}.`);
      return;
    }
    if (reason.trim().length < 5) {
      showError('Falta o motivo', 'Explique porque está a corrigir a nota.');
      return;
    }
    setSaving(true);
    try {
      await correctionService.correct({
        teacherAssignmentUuid: assignmentUuid,
        assessmentRuleUuid: editing.assessment.assessmentRuleUuid,
        academicPeriod: period,
        studentUuid: editing.student.studentUuid,
        score,
        reason: reason.trim(),
      });
      showSuccess('Nota corrigida', `${editing.student.studentName} · ${editing.assessment.name}`);
      setEditing(null);
      loadGradebook();
      correctionService.history(assignmentUuid).then(setHistory).catch(() => undefined);
    } catch (err) {
      showError('Não foi possível corrigir', getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const rules = gradebook?.students[0]?.assessments ?? [];

  return (
    <>
      <div className={styles.panel}>
        <h2 className={styles.panelTitle}>
          <PenLine size={18} />
          Escolha a turma e a disciplina
        </h2>
        <p className={local.intro}>
          As notas são lançadas pelos professores. Aqui só se corrige uma nota já lançada — com motivo, que fica registado.
        </p>
        <AssignmentPicker assignments={assignments} value={assignmentUuid} onChange={setAssignmentUuid} showTeacher emptyLabel="Sem atribuições ativas." />
        {context && context.periods.length > 0 && (
          <div style={{ marginTop: 'var(--spacing-md)' }}>
            <PeriodChips
              periods={context.periods.map((p) => ({ value: p.academicPeriod, label: p.displayName }))}
              value={period}
              onChange={(value) => setPeriod(value as AcademicPeriod)}
            />
          </div>
        )}
      </div>

      {gradebook && (
        <div className={styles.panel}>
          {gradebook.students.length === 0 ? (
            <p className={styles.muted}>Sem alunos nesta turma.</p>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Aluno</th>
                    {rules.map((r) => <th key={r.assessmentRuleUuid}>{r.name}</th>)}
                    <th>Média</th>
                  </tr>
                </thead>
                <tbody>
                  {gradebook.students.map((s) => (
                    <tr key={s.studentUuid}>
                      <td><StudentCell uuid={s.studentUuid} name={s.studentName} number={s.studentNumber} /></td>
                      {s.assessments.map((a) => (
                        <td key={a.assessmentRuleUuid}>
                          {a.score === null ? (
                            <span className={local.empty} title="Ainda não lançada pelo professor">—</span>
                          ) : (
                            <button type="button" className={local.scoreBtn} onClick={() => open(s, a)} title="Corrigir esta nota">
                              {fmt(a.score)} <PenLine size={12} />
                            </button>
                          )}
                        </td>
                      ))}
                      <td><strong>{fmt(s.finalScore)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {assignmentUuid && (
        <div className={styles.panel}>
          <h3 className={local.historyTitle}><History size={16} /> Histórico de correções</h3>
          {history.length === 0 ? (
            <p className={styles.muted}>Nenhuma correção nesta disciplina.</p>
          ) : (
            <ul className={local.history}>
              {history.map((c) => (
                <li key={c.uuid}>
                  <span className={local.historyMain}>
                    <strong>{c.studentName}</strong> · {c.ruleName}: {fmt(c.oldScore)} → <strong>{fmt(c.newScore)}</strong>
                  </span>
                  <span className={local.historyReason}>&quot;{c.reason}&quot;</span>
                  <small>{c.correctedBy.trim() || 'Administração'} · {new Date(c.createdAt).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' })}</small>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title="Corrigir nota" size="sm">
        {editing && (
          <div className={local.form}>
            <p className={local.formInfo}>
              <strong>{editing.student.studentName}</strong> · {editing.assessment.name}
              <br />
              Nota atual: <strong>{fmt(editing.assessment.score)}</strong> (máx. {editing.assessment.maximumScore})
            </p>
            <label className={local.field}>
              <span>Nota corrigida</span>
              <input className={local.input} inputMode="decimal" value={newScore} onChange={(e) => setNewScore(e.target.value)} autoFocus />
            </label>
            <label className={local.field}>
              <span>Motivo da correção *</span>
              <textarea className={local.textarea} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex.: erro de transcrição do teste" />
            </label>
            <p className={local.note}>A correção fica registada com o seu nome e a pauta do período é recalculada.</p>
            <div className={local.actions}>
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button isLoading={saving} onClick={save}>Corrigir nota</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
