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

// Prefixo do código da permissão → módulo que a escola tem de ter ativo
const PERMISSION_MODULES: Record<string, CompanyModule> = {
  'academic-years': 'school',
  grades: 'school',
  classes: 'school',
  students: 'school',
  enrollments: 'school',
  subjects: 'school',
  gradeSubjects: 'school',
  teachers: 'school',
  teacherAssignments: 'school',
  attendance: 'school',
  schedules: 'school',
  programAcademicSettings: 'assessment',
  assessmentRules: 'assessment',
  assessmentScores: 'assessment',
  assessmentSubmissions: 'assessment',
  gradebooks: 'assessment',
  reportCards: 'assessment',
  classRankings: 'assessment',
  academicTranscripts: 'assessment',
  finance: 'finance',
  hr: 'hr',
};

// Permissões de funcionalidades que já não existem
const OBSOLETE_PERMISSIONS = new Set<string>();

/** Módulo da permissão; null = administração (sempre disponível); 'obsolete' = esconder. */
export function permissionModule(code: string | null | undefined): CompanyModule | null | 'obsolete' {
  const prefix = String(code ?? '').split('.')[0];
  if (OBSOLETE_PERMISSIONS.has(prefix)) return 'obsolete';
  return PERMISSION_MODULES[prefix] ?? null;
}
