'use client';

/*
 * Plataforma › Módulos e preços
 * Preço mensal e anual de cada módulo. A mensalidade de uma escola é a soma
 * dos módulos que usa, no ciclo de pagamento escolhido.
 */

import React, { useEffect, useState } from 'react';
import { BarChart3, ClipboardList, CreditCard, Save, Users, Wallet } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import { useToast } from '@/shared/contexts/ToastContext';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { COMPANY_MODULE_INFO, type CompanyModule } from '@/shared/constants/company-modules';
import { formatMoney, modulePlansService, type ModulePlan } from '@/features/platform/services/module-plans.service';
import styles from './page.module.css';

const ICONS: Record<CompanyModule, React.ReactNode> = {
  school: <ClipboardList size={18} />,
  assessment: <BarChart3 size={18} />,
  finance: <Wallet size={18} />,
  hr: <Users size={18} />,
};

type Draft = { monthly: string; annual: string };

export default function ModulePlansPage() {
  const { showSuccess, showError } = useToast();
  const [plans, setPlans] = useState<ModulePlan[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    modulePlansService
      .list()
      .then((list) => {
        setPlans(list);
        setDrafts(Object.fromEntries(list.map((p) => [p.module, { monthly: String(p.monthlyPrice), annual: String(p.annualPrice) }])));
      })
      .catch((error) => showError('Erro', getApiErrorMessage(error)));
  }, [showError]);

  const parse = (value: string) => Number(String(value).replace(',', '.'));

  const save = async (plan: ModulePlan) => {
    const draft = drafts[plan.module];
    const monthlyPrice = parse(draft.monthly);
    const annualPrice = parse(draft.annual);
    if (!Number.isFinite(monthlyPrice) || !Number.isFinite(annualPrice) || monthlyPrice < 0 || annualPrice < 0) {
      showError('Preço inválido', 'Indique valores iguais ou superiores a 0.');
      return;
    }
    setSaving(plan.module);
    try {
      const updated = await modulePlansService.update(plan.module, { monthlyPrice, annualPrice });
      setPlans((prev) => prev.map((p) => (p.module === updated.module ? updated : p)));
      showSuccess('Preço guardado', COMPANY_MODULE_INFO[plan.module].label);
    } catch (error) {
      showError('Não foi possível guardar', getApiErrorMessage(error));
    } finally {
      setSaving(null);
    }
  };

  const totalMonthly = plans.reduce((sum, p) => sum + p.monthlyPrice, 0);
  const totalAnnual = plans.reduce((sum, p) => sum + p.annualPrice, 0);
  const currency = plans[0]?.currency ?? 'MZN';

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.headerIcon}><CreditCard size={20} /></span>
        <div>
          <h1 className={styles.title}>Módulos e preços</h1>
          <p className={styles.subtitle}>
            Quanto custa cada módulo. A mensalidade de cada escola é a soma dos módulos que usa, no ciclo que escolher (mensal ou anual).
          </p>
        </div>
      </header>

      <div className={styles.grid}>
        {plans.map((plan) => {
          const info = COMPANY_MODULE_INFO[plan.module];
          const draft = drafts[plan.module] ?? { monthly: '0', annual: '0' };
          const monthly = parse(draft.monthly);
          const annual = parse(draft.annual);
          const saving12 = Number.isFinite(monthly) && Number.isFinite(annual) && monthly > 0 ? Math.round((1 - annual / (monthly * 12)) * 100) : null;
          const dirty = monthly !== plan.monthlyPrice || annual !== plan.annualPrice;
          return (
            <section key={plan.module} className={styles.card}>
              <div className={styles.cardHead}>
                <span className={styles.icon} style={{ '--tone': info.tone } as React.CSSProperties}>{ICONS[plan.module]}</span>
                <div>
                  <h2 className={styles.cardTitle}>{info.label}</h2>
                  <p className={styles.cardText}>{info.description}</p>
                </div>
              </div>
              <div className={styles.prices}>
                <label className={styles.field}>
                  <span>Mensal ({currency})</span>
                  <input
                    className={styles.input}
                    inputMode="decimal"
                    value={draft.monthly}
                    onChange={(e) => setDrafts((d) => ({ ...d, [plan.module]: { ...draft, monthly: e.target.value } }))}
                  />
                </label>
                <label className={styles.field}>
                  <span>Anual ({currency})</span>
                  <input
                    className={styles.input}
                    inputMode="decimal"
                    value={draft.annual}
                    onChange={(e) => setDrafts((d) => ({ ...d, [plan.module]: { ...draft, annual: e.target.value } }))}
                  />
                </label>
              </div>
              <div className={styles.cardFoot}>
                <small className={styles.muted}>
                  {saving12 !== null && saving12 > 0
                    ? `O anual poupa ${saving12}% face a 12 meses.`
                    : monthly > 0 ? `12 meses: ${formatMoney(monthly * 12, currency)}` : 'Ainda sem preço definido.'}
                </small>
                <Button size="sm" icon={<Save size={14} />} disabled={!dirty} isLoading={saving === plan.module} onClick={() => save(plan)}>
                  Guardar
                </Button>
              </div>
            </section>
          );
        })}
      </div>

      {plans.length > 0 && (
        <div className={styles.summary}>
          <span>Escola com todos os módulos:</span>
          <strong>{formatMoney(totalMonthly, currency)}/mês</strong>
          <span className={styles.dot} />
          <strong>{formatMoney(totalAnnual, currency)}/ano</strong>
        </div>
      )}
    </div>
  );
}
