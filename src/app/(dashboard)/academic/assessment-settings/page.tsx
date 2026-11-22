'use client';

/*
 * Avaliação — um único ecrã para a escola toda:
 *   1. Trimestres (períodos)
 *   2. Componentes da nota (testes, provas…) com os pesos
 *   3. Exame (peso na classificação final e classes com exame)
 *   4. Entrega e publicação das pautas
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  CalendarRange,
  CheckCircle2,
  FileCheck2,
  Pencil,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import { Modal } from '@/shared/components/ui/Modal/Modal';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/shared/contexts/ToastContext';
import { usePermission } from '@/shared/hooks/usePermission';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import {
  academicSettingsService,
  type AcademicPeriodKey,
  type AssessmentWorkflow,
  type SchoolAcademicSettings,
} from '@/features/academic/academic-settings/academic-settings.service';
import { assessmentRuleService } from '@/features/academic/assessment-rules/services/assessment-rule.service';
import { AssessmentRuleForm } from '@/features/academic/assessment-rules/components/AssessmentRuleForm';
import type { AssessmentRule } from '@/features/academic/assessment-rules/types/assessment-rule.types';
import { gradeService } from '@/features/academic/grades/services/grade.service';
import type { Grade } from '@/features/academic/grades/types/grade.types';
import styles from './page.module.css';

const PERIOD_KEYS: AcademicPeriodKey[] = ['FIRST', 'SECOND', 'THIRD', 'FOURTH'];

const WORKFLOWS: { value: AssessmentWorkflow; title: string; text: string; icon: React.ReactNode }[] = [
  { value: 'DIRECT', title: 'Direto', text: 'O professor lança e publica as notas.', icon: <Zap size={18} /> },
  { value: 'SUBMISSION', title: 'Com entrega', text: 'O professor entrega a pauta; a direção publica.', icon: <Send size={18} /> },
  { value: 'VALIDATION', title: 'Com validação', text: 'A direção pedagógica valida antes de publicar.', icon: <ShieldCheck size={18} /> },
];

const defaultPeriodName = (index: number) => `${index + 1}º Trimestre`;

export default function AssessmentSettingsPage() {
  const { showSuccess, showError } = useToast();
  const { hasAnyPermission } = usePermission();
  const canEditSettings = hasAnyPermission(['programAcademicSettings.update']);
  const canEditRules = hasAnyPermission(['assessmentRules.create', 'assessmentRules.update']);

  const [settings, setSettings] = useState<SchoolAcademicSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [rules, setRules] = useState<AssessmentRule[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [ruleEditor, setRuleEditor] = useState<{ rule: AssessmentRule | null } | null>(null);
  const [ruleToDelete, setRuleToDelete] = useState<AssessmentRule | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadRules = useCallback(async () => {
    try {
      const response = await assessmentRuleService.getAll({ page: 1, limit: 50 });
      setRules([...(response.data ?? [])].sort((a, b) => a.sequence - b.sequence));
    } catch {
      setRules([]);
    }
  }, []);

  useEffect(() => {
    academicSettingsService.load().then(setSettings).catch((error) => showError('Erro', getApiErrorMessage(error)));
    gradeService.getAll({ page: 1, limit: 200 }).then((r) => setGrades(r.data ?? [])).catch(() => setGrades([]));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial
    loadRules();
  }, [loadRules, showError]);

  const activeRules = rules.filter((r) => r.isActive);
  const totalWeight = Number(activeRules.reduce((sum, r) => sum + Number(r.weight), 0).toFixed(2));
  const examGrades = useMemo(() => grades.filter((g) => g.hasExam).sort((a, b) => a.order - b.order), [grades]);

  const update = <K extends keyof SchoolAcademicSettings>(key: K, value: SchoolAcademicSettings[K]) =>
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));

  const setPeriodCount = (count: number) => {
    if (!settings) return;
    const periods = PERIOD_KEYS.slice(0, count).map((key, index) => ({
      academicPeriod: key,
      displayName: settings.periods[index]?.displayName ?? defaultPeriodName(index),
    }));
    update('periods', periods);
  };

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const { configured: _configured, ...payload } = settings;
      void _configured;
      const saved = await academicSettingsService.save(payload);
      setSettings(saved);
      showSuccess('Avaliação guardada', 'As definições aplicam-se a todas as turmas da escola.');
    } catch (error) {
      showError('Não foi possível guardar', getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const deleteRule = async () => {
    if (!ruleToDelete) return;
    setDeleting(true);
    try {
      await assessmentRuleService.remove(ruleToDelete.uuid);
      showSuccess('Componente removida', ruleToDelete.name);
      setRuleToDelete(null);
      loadRules();
    } catch (error) {
      showError('Não foi possível remover', getApiErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  // Exemplo do cálculo com o peso escolhido
  const example = settings
    ? Math.round((12 * (1 - settings.examWeight / 100) + 15 * (settings.examWeight / 100)) * 10) / 10
    : null;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.headerIcon}><BarChart3 size={20} /></span>
        <div>
          <h1 className={styles.title}>Avaliação</h1>
          <p className={styles.subtitle}>Como a escola avalia: trimestres, componentes da nota, exames e publicação das pautas.</p>
        </div>
      </header>

      {settings && !settings.configured && (
        <div className={styles.notice}>
          <CheckCircle2 size={16} />
          Estes são valores sugeridos. Reveja e clique em <strong>Guardar</strong> para os confirmar.
        </div>
      )}

      {!settings ? (
        <div className={styles.skeleton} />
      ) : (
        <div className={styles.grid}>
          {/* 1. Trimestres */}
          <section className={styles.card}>
            <div className={styles.cardHead}>
              <span className={styles.cardIcon}><CalendarRange size={16} /></span>
              <div>
                <h2 className={styles.cardTitle}>Períodos do ano</h2>
                <p className={styles.cardText}>Em quantos períodos o ano letivo está dividido.</p>
              </div>
            </div>
            <div className={styles.segmented} role="radiogroup" aria-label="Número de períodos">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={settings.periods.length === n}
                  className={settings.periods.length === n ? styles.segmentOn : styles.segment}
                  onClick={() => setPeriodCount(n)}
                  disabled={!canEditSettings}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className={styles.periodList}>
              {settings.periods.map((period, index) => (
                <label key={period.academicPeriod} className={styles.periodField}>
                  <span>{index + 1}º período</span>
                  <input
                    className={styles.input}
                    value={period.displayName}
                    disabled={!canEditSettings}
                    onChange={(e) =>
                      update('periods', settings.periods.map((p, i) => (i === index ? { ...p, displayName: e.target.value } : p)))
                    }
                  />
                </label>
              ))}
            </div>
          </section>

          {/* 3. Exame */}
          <section className={styles.card}>
            <div className={styles.cardHead}>
              <span className={styles.cardIcon} style={{ '--tone': '#EA580C' } as React.CSSProperties}><FileCheck2 size={16} /></span>
              <div>
                <h2 className={styles.cardTitle}>Exame</h2>
                <p className={styles.cardText}>Peso do exame na classificação final das classes com exame.</p>
              </div>
            </div>
            <div className={styles.weightRow}>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={settings.examWeight}
                disabled={!canEditSettings}
                onChange={(e) => update('examWeight', Number(e.target.value))}
                className={styles.range}
                aria-label="Peso do exame"
              />
              <span className={styles.weightValue}>{settings.examWeight}%</span>
            </div>
            <p className={styles.formula}>
              Classificação final = média do ano × {100 - settings.examWeight}% + exame × {settings.examWeight}%
              <br />
              <small>Exemplo: média 12 e exame 15 → <strong>{example}</strong></small>
            </p>
            <div className={styles.examGrades}>
              <span className={styles.label}>Classes com exame</span>
              {examGrades.length === 0 ? (
                <p className={styles.muted}>Nenhuma. Marque &quot;Esta classe tem exame&quot; na <Link href="/academic/academic-structure">Estrutura de ensino</Link>.</p>
              ) : (
                <div className={styles.chips}>
                  {examGrades.map((g) => <span key={g.uuid} className={styles.chip}>{g.name}</span>)}
                  <Link href="/academic/academic-structure" className={styles.chipLink}>Alterar</Link>
                </div>
              )}
            </div>
          </section>

          {/* 2. Componentes da nota */}
          <section className={`${styles.card} ${styles.wide}`}>
            <div className={styles.cardHead}>
              <span className={styles.cardIcon} style={{ '--tone': '#059669' } as React.CSSProperties}><BarChart3 size={16} /></span>
              <div>
                <h2 className={styles.cardTitle}>Componentes da nota</h2>
                <p className={styles.cardText}>O que conta para a nota de cada período e quanto pesa. A soma tem de dar 100%.</p>
              </div>
              {canEditRules && (
                <Button size="sm" icon={<Plus size={15} />} onClick={() => setRuleEditor({ rule: null })} className={styles.headAction}>
                  Nova componente
                </Button>
              )}
            </div>

            <div className={styles.weightBar} aria-label={`Soma dos pesos: ${totalWeight}%`}>
              {activeRules.map((rule, i) => (
                <span
                  key={rule.uuid}
                  style={{ width: `${Math.min(100, Number(rule.weight))}%`, background: ['#4F46E5', '#059669', '#EA580C', '#0284C7', '#DB2777', '#7C3AED'][i % 6] }}
                  title={`${rule.name}: ${rule.weight}%`}
                />
              ))}
            </div>
            <p className={totalWeight === 100 ? styles.weightOk : styles.weightWarn}>
              {totalWeight === 100
                ? 'Soma dos pesos: 100% ✓'
                : totalWeight > 100
                  ? `Soma dos pesos: ${totalWeight}% — passa de 100%`
                  : `Soma dos pesos: ${totalWeight}% — faltam ${Number((100 - totalWeight).toFixed(2))}% para poder publicar pautas`}
            </p>

            {rules.length === 0 ? (
              <p className={styles.muted}>Ainda não há componentes. Exemplo: Teste 1 (30%), Teste 2 (30%), Prova trimestral (40%).</p>
            ) : (
              <ul className={styles.ruleList}>
                {rules.map((rule) => (
                  <li key={rule.uuid} className={`${styles.rule} ${!rule.isActive ? styles.ruleOff : ''}`}>
                    <span className={styles.ruleCode}>{rule.code}</span>
                    <span className={styles.ruleName}>
                      {rule.name}
                      {!rule.isActive && <small> · inativa</small>}
                    </span>
                    <span className={styles.ruleMeta}>nota máx. {rule.maximumScore}</span>
                    <span className={styles.ruleWeight}>{rule.weight}%</span>
                    {canEditRules && (
                      <span className={styles.ruleActions}>
                        <button type="button" className={styles.iconBtn} onClick={() => setRuleEditor({ rule })} aria-label={`Editar ${rule.name}`}>
                          <Pencil size={14} />
                        </button>
                        <button type="button" className={`${styles.iconBtn} ${styles.iconDanger}`} onClick={() => setRuleToDelete(rule)} aria-label={`Remover ${rule.name}`}>
                          <Trash2 size={14} />
                        </button>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 4. Entrega e publicação */}
          <section className={`${styles.card} ${styles.wide}`}>
            <div className={styles.cardHead}>
              <span className={styles.cardIcon} style={{ '--tone': '#7C3AED' } as React.CSSProperties}><Send size={16} /></span>
              <div>
                <h2 className={styles.cardTitle}>Entrega e publicação das pautas</h2>
                <p className={styles.cardText}>Quem lança, quem aprova e quando os alunos veem as notas.</p>
              </div>
            </div>
            <div className={styles.options}>
              {WORKFLOWS.map((w) => (
                <button
                  key={w.value}
                  type="button"
                  role="radio"
                  aria-checked={settings.assessmentWorkflow === w.value}
                  className={`${styles.option} ${settings.assessmentWorkflow === w.value ? styles.optionOn : ''}`}
                  onClick={() => update('assessmentWorkflow', w.value)}
                  disabled={!canEditSettings}
                >
                  <span className={styles.optionIcon}>{w.icon}</span>
                  <strong>{w.title}</strong>
                  <small>{w.text}</small>
                </button>
              ))}
            </div>
            <div className={styles.toggles}>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={settings.publishMode === 'AUTOMATIC'}
                  disabled={!canEditSettings}
                  onChange={(e) => update('publishMode', e.target.checked ? 'AUTOMATIC' : 'MANUAL')}
                />
                <span>
                  <strong>Publicar automaticamente</strong>
                  <small>As notas ficam visíveis assim que a pauta é aprovada.</small>
                </span>
              </label>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={settings.allowStudentViewBeforePublication}
                  disabled={!canEditSettings}
                  onChange={(e) => update('allowStudentViewBeforePublication', e.target.checked)}
                />
                <span>
                  <strong>Alunos veem notas provisórias</strong>
                  <small>Antes da publicação, como &quot;provisório&quot;.</small>
                </span>
              </label>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={settings.allowTeacherEditAfterSubmission}
                  disabled={!canEditSettings}
                  onChange={(e) => update('allowTeacherEditAfterSubmission', e.target.checked)}
                />
                <span>
                  <strong>Professor pode corrigir depois de entregar</strong>
                  <small>Enquanto a pauta não estiver publicada.</small>
                </span>
              </label>
            </div>
          </section>
        </div>
      )}

      {settings && canEditSettings && (
        <div className={styles.footer}>
          <span>As definições aplicam-se a todas as classes e turmas.</span>
          <Button icon={<Save size={16} />} isLoading={saving} onClick={save}>
            Guardar
          </Button>
        </div>
      )}

      <Modal
        isOpen={!!ruleEditor}
        onClose={() => setRuleEditor(null)}
        title={ruleEditor?.rule ? `Editar ${ruleEditor.rule.name}` : 'Nova componente da nota'}
        size="md"
      >
        {ruleEditor && (
          <AssessmentRuleForm
            key={ruleEditor.rule?.uuid ?? 'new'}
            ruleToEdit={ruleEditor.rule}
            isEditing={!!ruleEditor.rule}
            onCancel={() => setRuleEditor(null)}
            onSuccess={() => {
              setRuleEditor(null);
              loadRules();
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!ruleToDelete}
        onClose={() => setRuleToDelete(null)}
        onConfirm={deleteRule}
        title="Remover componente"
        message={`Remover "${ruleToDelete?.name ?? ''}"? Se já tiver notas lançadas, a remoção será recusada.`}
        type="danger"
        confirmText="Remover"
        isLoading={deleting}
      />
    </div>
  );
}
