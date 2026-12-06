import React from 'react';
import type { CompanyModule } from '@/shared/constants/company-modules';
import {
  LayoutDashboard,
  CalendarClock,
  Settings2,
  Users,
  GraduationCap,
  School,
  BookOpen,
  UserCircle,
  Building2,
  Shield,
  Settings,
  Calendar,
  Bell,
  ClipboardList,
  BarChart3,
  FileText,
  CalendarCheck,
  Layers,
  Briefcase,
  UserCheck,
  BookMarked,
  Archive,
  Crown,
  UserPlus,
  Wallet,
  DollarSign,
  CreditCard,
  Landmark,
  Coins,
  TrendingUp,
  CalendarDays,
  House,
  FileBarChart,
} from 'lucide-react';

/*
 * Configuração única da navegação do painel.
 * Usada pela barra lateral, pelo título do cabeçalho e pela pesquisa rápida (Ctrl+K).
 */

export type ShellVariant = 'company' | 'platform' | 'student';

export interface NavItem {
  icon: React.ReactNode;
  label: string;
  href: string;
  badge?: string;
  permissions?: string[];
  // Só para utilizadores associados a um professor (portal do professor)
  teacherOnly?: boolean;
  // Escondido no portal do professor (módulos de gestão da escola)
  hideForTeacher?: boolean;
  // Outras rotas que também ativam este item (ex.: o hub de configuração e as suas páginas)
  matches?: string[];
  // Não aparece no sidebar (continua na pesquisa Ctrl K; ex.: notificações estão no sino)
  hideInSidebar?: boolean;
  // Módulo opcional da escola a que a página pertence (escondida se a escola não o usar)
  module?: CompanyModule;
}

export interface NavGroup {
  id: string;
  section: string;
  label: string;
  icon: React.ReactNode;
  items: NavItem[];
  hideForTeacher?: boolean;
}

export interface NavConfig {
  main: NavItem[];
  groups: NavGroup[];
}

/*
 * Passos da configuração académica, pela ordem em que devem ser feitos.
 * Antes eram 9 entradas soltas no menu; agora vivem no hub /academic/setup.
 */
export interface SetupStep {
  key: string;
  label: string;
  description: string;
  href: string;
  icon: React.ReactNode;
  permissions: string[];
  optional?: boolean;
  module?: CompanyModule;
}

export const ACADEMIC_SETUP_STEPS: SetupStep[] = [
  { key: 'years', label: 'Anos letivos', description: 'Defina o ano letivo em curso e as suas datas.', href: '/academic/academic-years', module: 'school', icon: <CalendarDays size={18} />, permissions: ['academic-years.read'] },
  { key: 'structure', label: 'Estrutura de ensino', description: 'As classes da escola (ou importe o currículo oficial).', href: '/academic/academic-structure', module: 'school', icon: <Layers size={18} />, permissions: ['grades.read'] },
  { key: 'subjects', label: 'Disciplinas', description: 'Catálogo de disciplinas lecionadas na escola.', href: '/academic/subjects', module: 'school', icon: <BookMarked size={18} />, permissions: ['subjects.read'] },
  { key: 'curriculum', label: 'Plano curricular', description: 'Que disciplinas tem cada classe neste ano letivo.', href: '/academic/grade-subjects', module: 'school', icon: <BookOpen size={18} />, permissions: ['gradeSubjects.read'] },
  { key: 'assessment', label: 'Avaliação', description: 'Trimestres, componentes da nota, exames e publicação das pautas.', href: '/academic/assessment-settings', module: 'assessment', icon: <BarChart3 size={18} />, permissions: ['programAcademicSettings.read', 'assessmentRules.read'] },
  { key: 'classes', label: 'Turmas', description: 'Turmas de cada classe, com turno e capacidade.', href: '/academic/classes', module: 'school', icon: <School size={18} />, permissions: ['classes.read'] },
  { key: 'schedule-settings', label: 'Tempos e salas', description: 'Tempos letivos e salas, para montar horários.', href: '/academic/schedule-settings', module: 'school', icon: <Settings2 size={18} />, permissions: ['schedules.read'], optional: true },
];

const companyNav: NavConfig = {
  main: [
    { icon: <LayoutDashboard size={18} />, label: 'Dashboard', href: '/dashboard' },
    { icon: <School size={18} />, label: 'As minhas turmas', href: '/academic/my-classes', module: 'school', teacherOnly: true },
    { icon: <CalendarClock size={18} />, label: 'O meu horário', href: '/academic/my-schedule', module: 'school', teacherOnly: true },
    { icon: <CalendarDays size={18} />, label: 'As minhas férias', href: '/hr/my-leaves', module: 'hr', teacherOnly: true },
    { icon: <Calendar size={18} />, label: 'Calendário', href: '/calendar', hideInSidebar: true },
    { icon: <FileBarChart size={18} />, label: 'Relatórios', href: '/reports', hideForTeacher: true, permissions: ['students.read', 'attendance.read', 'gradebooks.read', 'finance.read', 'hr.read'] },
    { icon: <Bell size={18} />, label: 'Notificações', href: '/notifications', hideInSidebar: true },
  ],
  groups: [
    {
      id: 'academic-management',
      section: 'Académico',
      label: 'Secretaria',
      icon: <Users size={16} />,
      items: [
        { icon: <ClipboardList size={18} />, label: 'Matrículas', href: '/academic/enrollments', module: 'school', permissions: ['enrollments.read'] },
        { icon: <Users size={18} />, label: 'Alunos', href: '/academic/students', module: 'school', permissions: ['students.read'] },
        { icon: <UserCheck size={18} />, label: 'Professores', href: '/academic/teachers', module: 'school', permissions: ['teachers.read'], hideForTeacher: true },
        { icon: <Briefcase size={18} />, label: 'Atribuições', href: '/academic/teacher-assignments', module: 'school', permissions: ['teacherAssignments.read'] },
        { icon: <CalendarClock size={18} />, label: 'Horários', href: '/academic/schedules', module: 'school', permissions: ['schedules.read'], hideForTeacher: true, hideInSidebar: true },
      ],
    },
    {
      id: 'academic-assessment',
      section: 'Académico',
      label: 'Avaliação',
      icon: <BarChart3 size={16} />,
      items: [
        { icon: <BarChart3 size={18} />, label: 'Notas de Alunos', href: '/academic/assessments', module: 'assessment', permissions: ['assessmentScores.read', 'assessmentSubmissions.validate', 'assessmentSubmissions.publish'] },
        { icon: <CalendarCheck size={18} />, label: 'Presenças', href: '/attendance', module: 'school', permissions: ['attendance.read'] },
        { icon: <FileText size={18} />, label: 'Pautas e Boletins', href: '/academic-reports', module: 'assessment', permissions: ['gradebooks.read', 'classRankings.read', 'reportCards.read'] },
        { icon: <Archive size={18} />, label: 'Histórico Escolar', href: '/transcripts', module: 'assessment', permissions: ['academicTranscripts.read'] },
      ],
    },
    {
      id: 'financial',
      section: 'Financeiro',
      label: 'Financeiro',
      icon: <Wallet size={16} />,
      hideForTeacher: true,
      items: [
        { icon: <Wallet size={18} />, label: 'Painel financeiro', href: '/finance', module: 'finance', hideForTeacher: true, permissions: ['finance.read'] },
        { icon: <Coins size={18} />, label: 'Caixa', href: '/finance/cashier', module: 'finance', hideForTeacher: true, permissions: ['finance.read'] },
        { icon: <DollarSign size={18} />, label: 'Cobranças', href: '/finance/charges', module: 'finance', hideForTeacher: true, permissions: ['finance.read'] },
        { icon: <FileText size={18} />, label: 'Recibos', href: '/finance/payments', module: 'finance', hideForTeacher: true, permissions: ['finance.read'] },
        { icon: <TrendingUp size={18} />, label: 'Devedores', href: '/finance/debtors', module: 'finance', hideForTeacher: true, permissions: ['finance.read'] },
        { icon: <Landmark size={18} />, label: 'Propinas', href: '/finance/fees', module: 'finance', hideForTeacher: true, permissions: ['finance.read'] },
        { icon: <CreditCard size={18} />, label: 'Despesas', href: '/finance/expenses', module: 'finance', hideForTeacher: true, permissions: ['finance.read'] },
      ],
    },
    {
      id: 'hr',
      section: 'Recursos Humanos',
      label: 'RH',
      icon: <UserPlus size={16} />,
      hideForTeacher: true,
      items: [
        { icon: <BarChart3 size={18} />, label: 'Painel de RH', href: '/hr', module: 'hr', hideForTeacher: true, permissions: ['hr.read'] },
        { icon: <UserPlus size={18} />, label: 'Funcionários', href: '/hr/employees', module: 'hr', hideForTeacher: true, permissions: ['hr.read'] },
        { icon: <FileText size={18} />, label: 'Contratos', href: '/hr/contracts', module: 'hr', hideForTeacher: true, permissions: ['hr.read'] },
        { icon: <CalendarDays size={18} />, label: 'Férias e ausências', href: '/hr/leaves', module: 'hr', hideForTeacher: true, permissions: ['hr.read'] },
      ],
    },
    {
      id: 'settings',
      section: 'Configurações',
      label: 'Configurações',
      icon: <Settings size={16} />,
      items: [
        {
          icon: <Settings2 size={18} />,
          label: 'Configurar ensino',
          href: '/academic/setup',
          module: 'school',
          hideForTeacher: true,
          permissions: ACADEMIC_SETUP_STEPS.flatMap((s) => s.permissions),
          matches: ACADEMIC_SETUP_STEPS.map((s) => s.href),
        },
        { icon: <Building2 size={18} />, label: 'Dados da Escola', href: '/company/info', hideForTeacher: true, hideInSidebar: true },
        { icon: <UserCircle size={18} />, label: 'Utilizadores', href: '/users', permissions: ['users.read'] },
        { icon: <Shield size={18} />, label: 'Perfis de acesso', href: '/roles', permissions: ['roles.read'] },
      ],
    },
  ],
};

const platformNav: NavConfig = {
  main: [
    { icon: <House size={18} />, label: 'Dashboard', href: '/super-admin', badge: 'Admin' },
  ],
  groups: [
    {
      id: 'platform',
      section: 'Gestão',
      label: 'Gestão',
      icon: <Crown size={16} />,
      items: [
        { icon: <Building2 size={18} />, label: 'Escolas', href: '/companies' },
        { icon: <CreditCard size={18} />, label: 'Módulos e preços', href: '/module-plans' },
        { icon: <UserCircle size={18} />, label: 'Utilizadores', href: '/users-platform' },
      ],
    },
  ],
};

// Portal do aluno: o mesmo painel da escola, só com as páginas do aluno
const studentNav: NavConfig = {
  main: [
    { icon: <House size={18} />, label: 'Início', href: '/student' },
    { icon: <UserCircle size={18} />, label: 'Perfil', href: '/student/profile', hideInSidebar: true },
    { icon: <Bell size={18} />, label: 'Notificações', href: '/student/notifications', hideInSidebar: true },
  ],
  groups: [
    {
      id: 'student-study',
      section: 'Estudos',
      label: 'Estudos',
      icon: <GraduationCap size={16} />,
      items: [
        { icon: <GraduationCap size={18} />, label: 'Notas', href: '/student/grades', module: 'assessment' },
        { icon: <CalendarCheck size={18} />, label: 'Presenças', href: '/student/attendance', module: 'school' },
        { icon: <BookOpen size={18} />, label: 'Disciplinas', href: '/student/subjects', module: 'school' },
        { icon: <CalendarClock size={18} />, label: 'Horário', href: '/student/schedule', module: 'school', hideInSidebar: true },
      ],
    },
    {
      id: 'student-school',
      section: 'Escola',
      label: 'Escola',
      icon: <School size={16} />,
      items: [
        { icon: <CalendarDays size={18} />, label: 'Agenda', href: '/student/calendar' },
        { icon: <Wallet size={18} />, label: 'Pagamentos', href: '/student/finance', module: 'finance' },
      ],
    },
  ],
};

export function getNavConfig(variant: ShellVariant): NavConfig {
  if (variant === 'student') return studentNav;
  return variant === 'platform' ? platformNav : companyNav;
}

export interface NavAccess {
  variant: ShellVariant;
  permissions: string[];
  isTeacher: boolean;
  // Módulos ativos da escola (ausente = todos)
  modules?: string[];
}

export function isNavItemVisible(item: NavItem, access: NavAccess): boolean {
  if (item.teacherOnly && !access.isTeacher) return false;
  if (item.hideForTeacher && access.isTeacher) return false;
  if (item.module && access.modules && !access.modules.includes(item.module)) return false;
  if (access.variant === 'company' && item.permissions && item.permissions.length > 0) {
    if (!item.permissions.some((code) => access.permissions.includes(code))) return false;
  }
  return true;
}

// Painéis de área só ficam ativos na própria página (não nas subpáginas)
const EXACT_MATCH = ['/finance', '/hr', '/student'];

export function isNavItemActive(href: string, pathname: string | null): boolean {
  if (!pathname) return false;
  return pathname === href || (!EXACT_MATCH.includes(href) && pathname.startsWith(`${href}/`));
}

// Como isNavItemActive, mas também considera as rotas extra do item (matches)
export function isItemActive(item: NavItem, pathname: string | null): boolean {
  return isNavItemActive(item.href, pathname) || (item.matches ?? []).some((href) => isNavItemActive(href, pathname));
}

/*
 * Cor de cada área (sidebar, ícone do título das páginas, cartões).
 * O item ativo do sidebar usa sempre o degradê da marca.
 */
export const BRAND_TONE = '#4F46E5';

export const GROUP_TONES: Record<string, string> = {
  'academic-management': '#059669',
  'academic-assessment': '#EA580C',
  financial: '#0284C7',
  hr: '#DB2777',
  settings: '#64748B',
  platform: '#7C3AED',
  'student-study': '#EA580C',
  'student-school': '#0284C7',
};

export const MAIN_TONES: Record<string, string> = {
  '/calendar': '#DB2777',
  '/reports': '#7C3AED',
  '/notifications': '#D97706',
  '/academic/my-classes': '#059669',
  '/academic/my-schedule': '#0284C7',
  '/hr/my-leaves': '#EA580C',
};

// Cor da área a que pertence a página aberta
export function getAreaTone(variant: ShellVariant, pathname: string | null): string {
  const config = getNavConfig(variant);
  const main = config.main.find((item) => isItemActive(item, pathname));
  if (main) return MAIN_TONES[main.href] ?? BRAND_TONE;
  const group = config.groups.find((g) => g.items.some((item) => isItemActive(item, pathname)));
  if (group) return GROUP_TONES[group.id] ?? BRAND_TONE;
  // páginas da configuração académica (anos letivos, disciplinas...)
  if (ACADEMIC_SETUP_STEPS.some((step) => isNavItemActive(step.href, pathname))) return GROUP_TONES.settings;
  return BRAND_TONE;
}

export interface Breadcrumb {
  label: string;
  href?: string;
}

// Caminho "Secção › Grupo › Página" mostrado no cabeçalho, ao estilo de um ERP
export function getBreadcrumbs(variant: ShellVariant, pathname: string | null): Breadcrumb[] {
  const config = getNavConfig(variant);
  const title = getPageTitle(variant, pathname);

  const step = ACADEMIC_SETUP_STEPS.find((s) => isNavItemActive(s.href, pathname));
  if (variant === 'company' && step) {
    return [
      { label: 'Configurações' },
      { label: 'Configuração académica', href: '/academic/setup' },
      { label: step.label },
    ];
  }

  for (const group of config.groups) {
    const item = group.items.find((i) => isNavItemActive(i.href, pathname));
    if (item) {
      const crumbs: Breadcrumb[] = [{ label: group.section }];
      if (group.label !== group.section) crumbs.push({ label: group.label });
      crumbs.push({ label: title });
      return crumbs;
    }
  }
  return [{ label: title }];
}

// Páginas que não aparecem no menu mas precisam de título no cabeçalho
const EXTRA_TITLES: { prefix: string; title: string }[] = [
  { prefix: '/finance/receipts/', title: 'Recibo' },
  { prefix: '/change-password', title: 'Alterar senha' },
  { prefix: '/roles-platform', title: 'Perfis da plataforma' },
];

export function getPageTitle(variant: ShellVariant, pathname: string | null): string {
  const config = getNavConfig(variant);
  const setupItems = variant === 'company'
    ? ACADEMIC_SETUP_STEPS.map((s) => ({ href: s.href, label: s.label }))
    : [];
  const items = [...config.main, ...config.groups.flatMap((g) => g.items), ...setupItems];
  // o item com o href mais longo que corresponde à rota atual
  const match = items
    .filter((item) => pathname === item.href || pathname?.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (match) return match.label;
  const extra = EXTRA_TITLES.find((e) => pathname?.startsWith(e.prefix));
  if (extra) return extra.title;
  if (variant === 'student') return 'Início';
  return variant === 'platform' ? 'Plataforma' : 'Dashboard';
}
