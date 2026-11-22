'use client';

/*
 * Configuração académica — ponto único de entrada.
 * Junta os 9 ecrãs de parametrização (antes soltos no menu) numa lista guiada,
 * pela ordem em que devem ser feitos, com o estado de cada passo.
 */

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Circle, Lock, RefreshCw, Settings2, Sparkles } from 'lucide-react';
import { ACADEMIC_SETUP_STEPS, type SetupStep } from '@/shared/components/layout/navigation';
import { usePermission } from '@/shared/hooks/usePermission';
import { useAuth } from '@/shared/contexts/AuthContext';
import { resolveCompanyModules } from '@/shared/constants/company-modules';
import { academicYearService } from '@/features/academic/academic-years/services/academic-year.service';
import { programService } from '@/features/academic/programs/services/program.service';
import { programSettingService } from '@/features/academic/program-settings/services/program-setting.service';
import { gradeService } from '@/features/academic/grades/services/grade.service';
import { subjectService } from '@/features/academic/subjects/services/subject.service';
import { gradeSubjectService } from '@/features/academic/grade-subjects/services/grade-subject.service';
import { assessmentRuleService } from '@/features/academic/assessment-rules/services/assessment-rule.service';
import { classService } from '@/features/academic/classes/services/class.service';
import { scheduleService } from '@/features/academic/schedules/services/schedule.service';
import styles from './page.module.css';

interface StepStatus {
  // undefined = a carregar; null = sem acesso/erro
  count?: number | null;
  summary?: string;
}

const ONE = { page: 1, limit: 1 };
const total = async (p: Promise<{ total: number }>) => (await p).total ?? 0;

// Como contar o que já está feito em cada passo
const LOADERS: Record<string, () => Promise<StepStatus>> = {
  years: async () => {
    const res = await academicYearService.getAll({ page: 1, limit: 50 });
    const active = res.data.find((y) => y.isActive);
    return { count: res.total, summary: active ? `Ano ativo: ${active.name}` : 'Nenhum ano ativo' };
  },
  structure: async () => {
    const [programs, grades] = await Promise.all([
      total(programService.getAll(ONE)),
      total(gradeService.getAll(ONE)),
    ]);
    return { count: Math.min(programs, grades), summary: `${programs} ciclo(s) · ${grades} classe(s)` };
  },
  'program-settings': async () => {
    const n = await total(programSettingService.getAll(ONE));
    return { count: n, summary: `${n} programa(s) configurado(s)` };
  },
  subjects: async () => {
    const n = await total(subjectService.getAll(ONE));
    return { count: n, summary: `${n} disciplina(s)` };
  },
  curriculum: async () => {
    const n = await total(gradeSubjectService.getAll(ONE));
    return { count: n, summary: `${n} disciplina(s) atribuída(s) a classes` };
  },
  rules: async () => {
    const n = await total(assessmentRuleService.getAll(ONE));
    return { count: n, summary: `${n} regra(s)` };
  },
  classes: async () => {
    const n = await total(classService.getAll(ONE));
    return { count: n, summary: `${n} turma(s)` };
  },
  'schedule-settings': async () => {
    const [rooms, slots] = await Promise.all([
      scheduleService.listRooms({ page: 1, limit: 1 }),
      scheduleService.listTimeSlots(),
    ]);
    const nRooms = rooms.total ?? rooms.data.length;
    return { count: Math.min(nRooms, slots.length), summary: `${slots.length} tempo(s) · ${nRooms} sala(s)` };
  },
};

export default function AcademicSetupPage() {
  const { user } = useAuth();
  const { hasAnyPermission } = usePermission();
  const [status, setStatus] = useState<Record<string, StepStatus>>({});
  const [refreshing, setRefreshing] = useState(false);

  const companyModules = user?.company?.modules;
  const canSee = useCallback(
    (step: SetupStep) =>
      hasAnyPermission(step.permissions) &&
      (!step.module || resolveCompanyModules(companyModules).includes(step.module)),
    [hasAnyPermission, companyModules]
  );

  // As permissões chegam depois do primeiro render; só carrega quando já existem
  const permissionsKey = (user?.roles ?? [])
    .flatMap((r) => r.permissions?.map((p) => p.code) ?? [])
    .join(',');

  const load = useCallback(async () => {
    setRefreshing(true);
    setStatus({});
    await Promise.all(
      ACADEMIC_SETUP_STEPS.map(async (step) => {
        let result: StepStatus = { count: null };
        if (canSee(step)) {
          try {
            result = await LOADERS[step.key]();
          } catch {
            result = { count: null, summary: 'Não foi possível verificar' };
          }
        }
        setStatus((prev) => ({ ...prev, [step.key]: result }));
      })
    );
    setRefreshing(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- depende só do conjunto de permissões
  }, [permissionsKey]);

  useEffect(() => {
    if (!permissionsKey) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial dos contadores
    load();
  }, [load, permissionsKey]);

  const required = ACADEMIC_SETUP_STEPS.filter((s) => !s.optional && canSee(s));
  const isDone = (s: SetupStep) => (status[s.key]?.count ?? 0) > 0;
  const doneCount = required.filter(isDone).length;
  const progress = required.length ? Math.round((doneCount / required.length) * 100) : 0;
  const nextStep = required.find((s) => status[s.key] !== undefined && !isDone(s));
  const allLoaded = ACADEMIC_SETUP_STEPS.every((s) => status[s.key] !== undefined);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.headerIcon}><Settings2 size={20} /></div>
          <div>
            <h1 className={styles.title}>Configuração académica</h1>
            <p className={styles.subtitle}>
              Tudo o que a escola precisa de parametrizar antes de matricular alunos, pela ordem certa.
            </p>
          </div>
        </div>
        <button type="button" className={styles.refresh} onClick={load} disabled={refreshing}>
          <RefreshCw size={14} className={refreshing ? styles.spin : undefined} />
          Atualizar
        </button>
      </div>

      {/* Resumo do progresso */}
      <section className={styles.summary}>
        <div className={styles.summaryText}>
          <span className={styles.summaryLabel}>Progresso da configuração</span>
          <strong className={styles.summaryValue}>
            {allLoaded ? `${doneCount} de ${required.length} passos concluídos` : 'A verificar…'}
          </strong>
        </div>
        <div className={styles.progressTrack} aria-hidden>
          <div className={styles.progressFill} style={{ width: `${allLoaded ? progress : 0}%` }} />
        </div>
        {allLoaded && nextStep && (
          <Link href={nextStep.href} className={styles.nextAction}>
            Próximo passo: {nextStep.label} <ArrowRight size={14} />
          </Link>
        )}
        {allLoaded && !nextStep && required.length > 0 && (
          <Link href="/academic/enrollments" className={styles.nextAction}>
            <Sparkles size={14} /> Configuração concluída — já pode matricular alunos <ArrowRight size={14} />
          </Link>
        )}
      </section>

      <p className={styles.tip}>
        Novo ano letivo? Em <Link href="/academic/academic-years">Anos letivos</Link>, ao criar o ano é proposta
        a <strong>transição</strong>, que copia turmas e plano curricular do ano anterior — não precisa de refazer tudo.
      </p>

      {/* Lista de passos */}
      <ol className={styles.steps}>
        {ACADEMIC_SETUP_STEPS.map((step, index) => {
          const st = status[step.key];
          const allowed = canSee(step);
          const loading = allowed && st === undefined;
          const done = isDone(step);
          const isNext = nextStep?.key === step.key;

          const stateIcon = !allowed
            ? <Lock size={18} className={styles.iconLocked} />
            : done
              ? <CheckCircle2 size={18} className={styles.iconDone} />
              : <Circle size={18} className={styles.iconTodo} />;

          const content = (
            <>
              <span className={styles.stepNumber}>{index + 1}</span>
              <span className={styles.stepIcon}>{step.icon}</span>
              <span className={styles.stepBody}>
                <span className={styles.stepTitle}>
                  {step.label}
                  {step.optional && <span className={styles.optional}>opcional</span>}
                  {isNext && <span className={styles.nextBadge}>próximo</span>}
                </span>
                <span className={styles.stepDesc}>{step.description}</span>
              </span>
              <span className={styles.stepStatus}>
                {!allowed ? 'Sem acesso' : loading ? <span className={styles.skeleton} /> : st?.summary ?? '—'}
              </span>
              <span className={styles.stepState}>{stateIcon}</span>
              {allowed && <ArrowRight size={16} className={styles.chevron} />}
            </>
          );

          return (
            <li key={step.key}>
              {allowed ? (
                <Link
                  href={step.href}
                  className={`${styles.step} ${isNext ? styles.stepNext : ''} ${done ? styles.stepDone : ''}`}
                >
                  {content}
                </Link>
              ) : (
                <div className={`${styles.step} ${styles.stepLocked}`}>{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
