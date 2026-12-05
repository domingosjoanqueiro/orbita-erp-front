import { ApiService } from '@/shared/services/api/api.service';
import { extractApiData } from '@/shared/utils/api.utils';
import type { CompanyModule } from '@/shared/constants/company-modules';

export type BillingCycle = 'MONTHLY' | 'ANNUAL';

export interface ModulePlan {
  module: CompanyModule;
  monthlyPrice: number;
  annualPrice: number;
  currency: string;
  description: string | null;
  isActive: boolean;
}

// Planos de pagamento por módulo (plataforma)
class ModulePlansService extends ApiService {
  private basePath = '/system/module-plans';

  constructor() {
    super('platform');
  }

  async list(): Promise<ModulePlan[]> {
    return extractApiData<ModulePlan[]>(await this.get<unknown>(this.basePath)) ?? [];
  }

  async update(module: CompanyModule, data: Pick<ModulePlan, 'monthlyPrice' | 'annualPrice'> & { description?: string | null }): Promise<ModulePlan> {
    return extractApiData<ModulePlan>(await this.put<unknown>(`${this.basePath}/${module}`, data));
  }
}

export const modulePlansService = new ModulePlansService();

// Valor a pagar: soma dos módulos no ciclo escolhido
export function subscriptionTotal(plans: ModulePlan[], modules: CompanyModule[], cycle: BillingCycle): number {
  return Number(
    modules
      .reduce((sum, m) => {
        const plan = plans.find((p) => p.module === m);
        return sum + (plan ? (cycle === 'ANNUAL' ? plan.annualPrice : plan.monthlyPrice) : 0);
      }, 0)
      .toFixed(2)
  );
}

export const formatMoney = (value: number, currency = 'MZN') =>
  `${value.toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
