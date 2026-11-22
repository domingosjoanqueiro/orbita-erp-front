/*
 * Módulos opcionais de cada escola (iguais aos da API).
 * A secretaria e a estrutura académica estão sempre incluídas.
 */
export const COMPANY_MODULES = ['assessment', 'attendance', 'schedules', 'finance', 'hr'] as const;

export type CompanyModule = typeof COMPANY_MODULES[number];

export const COMPANY_MODULE_INFO: Record<CompanyModule, { label: string; description: string; tone: string }> = {
  assessment: { label: 'Avaliação', description: 'Notas, pautas, boletins e histórico escolar', tone: '#EA580C' },
  attendance: { label: 'Presenças', description: 'Registo de presenças e faltas por aula', tone: '#D97706' },
  schedules: { label: 'Horários', description: 'Horários das turmas, salas e tempos letivos', tone: '#059669' },
  finance: { label: 'Financeiro', description: 'Propinas, cobranças, caixa, recibos e despesas', tone: '#0284C7' },
  hr: { label: 'Recursos Humanos', description: 'Funcionários, contratos, férias e ausências', tone: '#DB2777' },
};

// Valor vindo da API: null/ausente (escolas antigas) = todos ligados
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
  return COMPANY_MODULES.filter((module) => (value as unknown[]).includes(module));
}
