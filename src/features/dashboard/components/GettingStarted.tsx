'use client';

/*
 * "Comece por aqui" — guia para escolas novas no Dashboard.
 * Verifica o que já está feito e mostra o próximo passo. Desaparece quando
 * tudo está concluído; o utilizador também o pode ocultar.
 */

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Rocket, X } from 'lucide-react';
import { useAuth } from '@/shared/contexts/AuthContext';
import { usePermission } from '@/shared/hooks/usePermission';
import { resolveCompanyModules, type CompanyModule } from '@/shared/constants/company-modules';
import { academicYearService } from '@/features/academic/academic-years/services/academic-year.service';
import { gradeService } from '@/features/academic/grades/services/grade.service';
import { gradeSubjectService } from '@/features/academic/grade-subjects/services/grade-subject.service';
import { classService } from '@/features/academic/classes/services/class.service';
import { assessmentRuleService } from '@/features/academic/assessment-rules/services/assessment-rule.service';
import { enrollmentService } from '@/features/academic/enrollments/services/enrollment.service';
import { financeService } from '@/features/finance/services/finance.service';
import styles from './GettingStarted.module.css';

interface Step {
  key: string;
  title: string;
  description: string;
  href: string;
  action: string;
  permissions: string[];
  module?: CompanyModule;
  check: () => Promise<boolean>;
}

const ONE = { page: 1, limit: 1 };

const STEPS: Step[] = [
  {
    key: 'year',
    title: 'Ano letivo',
    description: 'Crie o ano letivo em curso e marque-o como ativo.',
    href: '/academic/academic-years',
    action: 'Criar ano letivo',
    permissions: ['academic-years.read'],
    check: async () => (await academicYearService.getAll({ page: 1, limit: 50 })).data.some((y) => y.isActive),
  },
  {
    key: 'structure',
    title: 'Estrutura de ensino',
    description: 'As classes da escola — pode importar o currículo oficial do ESG.',
    href: '/academic/academic-structure',
    action: 'Configurar estrutura',
    permissions: ['grades.read'],
    check: async () => ((await gradeService.getAll(ONE)).total ?? 0) > 0,
  },
  {
    key: 'curriculum',
    title: 'Plano curricular',
    description: 'As disciplinas de cada classe neste ano letivo.',
    href: '/academic/grade-subjects',
    action: 'Definir disciplinas',
    permissions: ['gradeSubjects.read'],
    check: async () => ((await gradeSubjectService.getAll(ONE)).total ?? 0) > 0,
  },
  {
    key: 'assessment',
    title: 'Avaliação',
    description: 'Trimestres e componentes da nota (a soma dos pesos tem de dar 100%).',
    href: '/academic/assessment-settings',
    action: 'Configurar avaliação',
    permissions: ['programAcademicSettings.read', 'assessmentRules.read'],
    module: 'assessment',
    check: async () => (await assessmentRuleService.getWeightSummary()).isComplete,
  },
  {
    key: 'classes',
    title: 'Turmas',
    description: 'Crie as turmas de cada classe, com turno e capacidade.',
    href: '/academic/classes',
    action: 'Criar turmas',
    permissions: ['classes.read'],
    check: async () => ((await classService.getAll(ONE)).total ?? 0) > 0,
  },
  {
    key: 'fees',
    title: 'Propinas',
    description: 'Valores de matrícula e mensalidades por classe.',
    href: '/finance/fees',
    action: 'Definir propinas',
    permissions: ['finance.read'],
    module: 'finance',
    check: async () => (await financeService.feePlans()).length > 0,
  },
  {
    key: 'enrollment',
    title: 'Primeira matrícula',
    description: 'Registe o primeiro aluno e coloque-o numa turma.',
    href: '/academic/enrollments?new=1',
    action: 'Nova matrícula',
    permissions: ['enrollments.create'],
    check: async () => ((await enrollmentService.getAll(ONE)).total ?? 0) > 0,
  },
];

const HIDDEN_KEY = 'orbita.gettingStarted.hidden';

export function GettingStarted() {
  const { user } = useAuth();
  const { hasAnyPermission } = usePermission();
  const [done, setDone] = useState<Record<string, boolean> | null>(null);
  const [hidden, setHidden] = useState(true);

  const companyId = user?.company?.id;
  const modules = resolveCompanyModules(user?.company?.modules);
  const steps = STEPS.filter(
    (s) => hasAnyPermission(s.permissions) && (!s.module || modules.includes(s.module))
  );
  const stepsKey = steps.map((s) => s.key).join(',');

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage só existe no navegador
      setHidden(localStorage.getItem(`${HIDDEN_KEY}.${companyId}`) === '1');
    } catch {
      setHidden(false);
    }
  }, [companyId]);

  useEffect(() => {
    if (!stepsKey || hidden) return;
    let cancelled = false;
    (async () => {
      const keys = stepsKey.split(',');
      const entries = await Promise.all(
        STEPS.filter((s) => keys.includes(s.key)).map(async (s) => {
          try {
            return [s.key, await s.check()] as const;
          } catch {
            return [s.key, false] as const;
          }
        })
      );
      if (!cancelled) setDone(Object.fromEntries(entries));
    })();
    return () => {
      cancelled = true;
    };
  }, [stepsKey, hidden]);

  if (hidden || !done || steps.length === 0) return null;

  const doneCount = steps.filter((s) => done[s.key]).length;
  if (doneCount === steps.length) return null;
  const next = steps.find((s) => !done[s.key]);
  const progress = Math.round((doneCount / steps.length) * 100);

  const hide = () => {
    try {
      localStorage.setItem(`${HIDDEN_KEY}.${companyId}`, '1');
    } catch {
      /* sem armazenamento: só oculta nesta visita */
    }
    setHidden(true);
  };

  return (
    <section className={styles.card} aria-label="Comece por aqui">
      <div className={styles.head}>
        <span className={styles.headIcon}><Rocket size={20} /></span>
        <div className={styles.headText}>
          <h2 className={styles.title}>Comece por aqui</h2>
          <p className={styles.subtitle}>
            {doneCount} de {steps.length} passos concluídos — deixe a escola pronta para matricular alunos.
          </p>
        </div>
        <button type="button" className={styles.close} onClick={hide} aria-label="Ocultar guia" title="Ocultar">
          <X size={16} />
        </button>
      </div>

      <div className={styles.progress} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${progress}%` }} />
      </div>

      <ol className={styles.steps}>
        {steps.map((s, i) => {
          const isDone = done[s.key];
          const isNext = next?.key === s.key;
          return (
            <li key={s.key} className={`${styles.step} ${isDone ? styles.done : ''} ${isNext ? styles.next : ''}`}>
              <span className={styles.bullet}>{isDone ? <Check size={14} /> : i + 1}</span>
              <span className={styles.stepText}>
                <strong>{s.title}</strong>
                <small>{s.description}</small>
              </span>
              {!isDone && (
                <Link href={s.href} className={isNext ? styles.cta : styles.link}>
                  {s.action} <ArrowRight size={14} />
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
