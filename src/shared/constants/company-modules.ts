/*
 * Módulos de cada empresa/escola (iguais aos da API).
 * Nenhum é obrigatório; a Avaliação precisa do módulo Escola.
 */
export const COMPANY_MODULES = ['school', 'assessment', 'finance', 'hr'] as const;

export type CompanyModule = typeof COMPANY_MODULES[number];

export const COMPANY_MODULE_INFO: Record<CompanyModule, { label: string; description: string; tone: string }> = {
  school: { label: 'Escola', description: 'Alunos, professores, matrículas, turmas, estrutura de ensino, horários e presenças', tone: '#059669' },
  assessment: { label: 'Avaliação', description: 'Notas, pautas, boletins, exames e histórico escolar', tone: '#EA580C' },
  finance: { label: 'Financeiro', description: 'Propinas, cobranças, caixa, recibos e despesas', tone: '#0284C7' },
  hr: { label: 'Recursos Humanos', description: 'Funcionários, contratos, férias e ausências', tone: '#DB2777' },
};

// Módulos que precisam de outro para funcionar
export const MODULE_DEPENDENCIES: Partial<Record<CompanyModule, CompanyModule[]>> = {
  assessment: ['school'],
};

// Valores antigos (antes de "Escola" juntar horários e presenças)
const LEGACY: Record<string, CompanyModule> = { attendance: 'school', schedules: 'school' };

// Valor vindo da API: null/ausente (empresas antigas) = todos ligados
export function resolveCompanyModules(raw: unknown): CompanyModule[] {
  let value = raw;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return [...COMPANY_MODULES];
    }
  }
  if (!Array.isArray(value)) return [...COMPANY_MODULES];
  const normalized = new Set((value as unknown[]).map((m) => LEGACY[String(m)] ?? String(m)));
  return COMPANY_MODULES.filter((module) => normalized.has(module));
}
