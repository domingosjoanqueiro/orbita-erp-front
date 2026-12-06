'use client';

/*
 * Exames — classificação final das classes com exame.
 * Mostra a média do ano (dos períodos já calculados), a nota do exame e a
 * classificação final com o peso definido pela escola em Avaliação.
 */

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, FileCheck2, Info, Save } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import { useToast } from '@/shared/contexts/ToastContext';
import { usePermission } from '@/shared/hooks/usePermission';
import { useAuth } from '@/shared/contexts/AuthContext';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { assessmentService } from '../services/assessment.service';
import { examService, type ExamSheet } from '../services/exam.service';
import type { TeacherAssignmentOption } from '../types/assessment.types';
import { AssignmentPicker, FinalBadge, ResultLabel, ScorePill, StudentCell } from './EvaluationUI';
import styles from '../styles/evaluation.module.css';

export const ExamPanel: React.FC = () => {
  const { showSuccess, showError } = useToast();
  const { hasPermission } = usePermission();
  const canEdit = hasPermission('assessmentScores.create');
  const { user } = useAuth();
  const isTeacher = !!user?.teacher;

  const [assignments, setAssignments] = useState<TeacherAssignmentOption[]>([]);
  const [assignmentUuid, setAssignmentUuid] = useState('');
  const [sheet, setSheet] = useState<ExamSheet | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    assessmentService
      .getTeacherAssignments(isTeacher)
      .then(setAssignments)
      .catch((err) => showError('Erro', getApiErrorMessage(err, 'Não foi possível carregar as atribuições')));
  }, [isTeacher, showError]);

  useEffect(() => {
    if (!assignmentUuid) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- nova turma escolhida
    setLoading(true);
    examService
      .load(assignmentUuid)
      .then((data) => {
        if (cancelled) return;
        setSheet(data);
        setDraft(Object.fromEntries(data.students.map((s) => [s.studentUuid, s.examScore === null ? '' : String(s.examScore)])));
      })
      .catch((err) => !cancelled && showError('Erro', getApiErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [assignmentUuid, showError]);

  const weight = (sheet?.examWeight ?? 0) / 100;

  // Classificação calculada enquanto se escreve (a gravada vem da API)
  const preview = useMemo(() => {
    if (!sheet) return {};
    return Object.fromEntries(
      sheet.students.map((s) => {
        const raw = draft[s.studentUuid];
        const exam = raw === '' || raw === undefined ? null : Number(raw.replace(',', '.'));
        const final = s.annualAverage !== null && exam !== null && Number.isFinite(exam)
          ? Math.round((s.annualAverage * (1 - weight) + exam * weight) * 10) / 10
          : null;
        return [s.studentUuid, final];
      })
    ) as Record<string, number | null>;
  }, [sheet, draft, weight]);

  const invalid = sheet?.students.some((s) => {
    const raw = draft[s.studentUuid];
    if (!raw) return false;
    const n = Number(raw.replace(',', '.'));
    return !Number.isFinite(n) || n < 0 || n > (sheet?.scale ?? 20);
  });

  const save = async () => {
    if (!sheet || invalid) return;
    setSaving(true);
    try {
      const scores = sheet.students.map((s) => {
        const raw = draft[s.studentUuid];
        return { studentUuid: s.studentUuid, score: raw ? Number(raw.replace(',', '.')) : null };
      });
      const data = await examService.save(assignmentUuid, scores);
      setSheet(data);
      showSuccess('Notas de exame guardadas', `${data.teacherAssignment.subjectName} · ${data.teacherAssignment.gradeName} ${data.teacherAssignment.className}`);
    } catch (err) {
      showError('Não foi possível guardar', getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className={styles.panel}>
        <h2 className={styles.panelTitle}>
          <FileCheck2 size={18} />
          Escolha a turma e a disciplina
        </h2>
        <AssignmentPicker
          assignments={assignments}
          value={assignmentUuid}
          onChange={setAssignmentUuid}
          showTeacher={!isTeacher}
          emptyLabel={isTeacher ? 'Não tem turmas atribuídas.' : 'Sem atribuições ativas.'}
        />
      </div>

      {loading && <p className={styles.muted}>A carregar…</p>}

      {sheet && !loading && !sheet.teacherAssignment.hasExam && (
        <div className={`${styles.banner} ${styles.bannerInfo}`}>
          <Info size={18} />
          <span>
            A {sheet.teacherAssignment.gradeName} não tem exame. Para a marcar, vá a{' '}
            <Link href="/academic/academic-structure">Estrutura de ensino</Link>.
          </span>
        </div>
      )}

      {sheet && !loading && sheet.teacherAssignment.hasExam && (
        <div className={styles.panel}>
          <div className={`${styles.banner} ${styles.bannerInfo}`} style={{ marginBottom: 12 }}>
            <Info size={18} />
            <span>
              Classificação final = média do ano × {100 - sheet.examWeight}% + exame × {sheet.examWeight}%.
              {' '}A média do ano usa os períodos já calculados na pauta.
            </span>
          </div>

          {sheet.students.length === 0 ? (
            <p className={styles.muted}>Esta turma ainda não tem alunos matriculados.</p>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Aluno</th>
                    {sheet.periods.map((p) => <th key={p.academicPeriod}>{p.displayName}</th>)}
                    <th>Média do ano</th>
                    <th>Exame (0–{sheet.scale})</th>
                    <th>Classificação final</th>
                    <th>Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {sheet.students.map((s) => {
                    const final = preview[s.studentUuid] ?? null;
                    return (
                      <tr key={s.studentUuid}>
                        <td><StudentCell uuid={s.studentUuid} name={s.studentName} number={s.studentNumber} /></td>
                        {sheet.periods.map((p) => (
                          <td key={p.academicPeriod}><ScorePill score={s.periodScores[p.academicPeriod] ?? null} max={sheet.scale} /></td>
                        ))}
                        <td><ScorePill score={s.annualAverage} max={sheet.scale} /></td>
                        <td>
                          {canEdit ? (
                            <input
                              className={styles.scoreInput}
                              inputMode="decimal"
                              value={draft[s.studentUuid] ?? ''}
                              onChange={(e) => setDraft((prev) => ({ ...prev, [s.studentUuid]: e.target.value }))}
                              aria-label={`Exame de ${s.studentName}`}
                              placeholder="—"
                            />
                          ) : (
                            <ScorePill score={s.examScore} max={sheet.scale} />
                          )}
                        </td>
                        <td><FinalBadge score={final} approved={final === null ? null : final >= sheet.passingScore} /></td>
                        <td><ResultLabel approved={final === null ? null : final >= sheet.passingScore} emptyLabel="Falta exame" /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {invalid && (
            <div className={`${styles.banner} ${styles.bannerWarning}`} style={{ marginTop: 12 }}>
              <AlertTriangle size={18} />
              <span>As notas de exame têm de estar entre 0 e {sheet.scale}.</span>
            </div>
          )}

          {canEdit && sheet.students.length > 0 && (
            <div className={styles.actionsBar}>
              <Button icon={<Save size={16} />} isLoading={saving} disabled={!!invalid} onClick={save}>
                Guardar notas de exame
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  );
};
