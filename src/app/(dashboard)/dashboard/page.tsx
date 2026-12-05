'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePermission } from '@/shared/hooks/usePermission';

import React, { useEffect, useState } from 'react';
import { 
  Users, 
  GraduationCap, 
  BookOpen, 
  TrendingUp,
  RefreshCw,
  ArrowUpRight,
  Clock,
  BarChart3,
  SquareActivity,
  Wallet,
  CalendarClock,
  FileBarChart,
} from 'lucide-react';
import { StatCard } from '@/shared/components/ui/StatCard/StatCard';
import { SkeletonCard } from '@/shared/components/ui/Skeleton/SkeletonCard';
import { useLoading } from '@/shared/contexts/LoadingContext';
import { useToast } from '@/shared/contexts/ToastContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { resolveCompanyModules, type CompanyModule } from '@/shared/constants/company-modules';
import { companyDashboardService } from '@/features/dashboard/services/dashboard.service';
import type { Activity } from '@/shared/components/dashboard/RecentActivities/RecentActivities';
import type { Event } from '@/shared/components/dashboard/UpcomingEvents/UpcomingEvents';
import type { CompanyDashboardStats } from '@/features/dashboard/types/dashboard.types';
import { DashboardCharts } from '@/features/dashboard/components/DashboardCharts';
import { TeacherDashboard } from '@/features/academic/teacher-portal/components/TeacherDashboard';
import styles from './page.module.css';

// Ações rápidas: cada uma abre a página (ou o formulário) e só aparece com a permissão
const quickActions = [
  { label: 'Novo Aluno', module: 'school' as CompanyModule, href: '/academic/students?new=1', permissions: ['students.create'], icon: <Users size={16} />, color: '#059669' },
  { label: 'Nova Matrícula', module: 'school' as CompanyModule, href: '/academic/enrollments?new=1', permissions: ['enrollments.create'], icon: <BookOpen size={16} />, color: '#059669' },
  { label: 'Validar notas', module: 'assessment' as CompanyModule, href: '/academic/assessments?tab=review', permissions: ['assessmentScores.read', 'assessmentSubmissions.validate', 'assessmentSubmissions.publish'], icon: <BarChart3 size={16} />, color: '#EA580C' },
  { label: 'Receber Pagamento', module: 'finance' as CompanyModule, href: '/finance/cashier', permissions: ['finance.payments'], icon: <Wallet size={16} />, color: '#0284C7' },
  { label: 'Horários', module: 'school' as CompanyModule, href: '/academic/schedules', permissions: ['schedules.read'], icon: <CalendarClock size={16} />, color: '#059669' },
  { label: 'Relatórios', href: '/reports', permissions: ['students.read', 'attendance.read', 'gradebooks.read', 'finance.read', 'hr.read'], icon: <FileBarChart size={16} />, color: '#7C3AED' },
  { label: 'Pautas e Boletins', module: 'assessment' as CompanyModule, href: '/academic-reports', permissions: ['gradebooks.read', 'classRankings.read', 'reportCards.read'], icon: <SquareActivity size={16} />, color: '#EA580C' },
];

function CompanyDashboard() {
  const { startLoading, stopLoading, isLoading } = useLoading();
  const { showError } = useToast();
  const { user } = useAuth();
  
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isVisible, setIsVisible] = useState(false);
  const [stats, setStats] = useState<CompanyDashboardStats | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const router = useRouter();
  const { hasAnyPermission } = usePermission();
  const activeModules = resolveCompanyModules(user?.company?.modules);
  const hasSchool = activeModules.includes('school');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

const loadDashboardData = async () => {
  try {
    startLoading();
    
    const [statsResponse, activitiesResponse, eventsResponse] = await Promise.all([
      companyDashboardService.getStats(),
      companyDashboardService.getActivities(),
      companyDashboardService.getEvents(),
    ]);

   

    // Extrair os dados da resposta - USANDO TYPE ASSERTION para evitar erros de tipagem
    const statsData = (statsResponse as any)?.data || statsResponse;
    const activitiesArray = (activitiesResponse as any)?.data || activitiesResponse || [];
    const eventsArray = (eventsResponse as any)?.data || eventsResponse || [];

    

    setStats(statsData);
    
    // Formatar activities
    const formattedActivities: Activity[] = activitiesArray.map((act: any) => ({
      id: act.id || Math.random().toString(36).substring(2, 9),
      type: act.type || 'system',
      title: act.title || 'Atividade',
      time: act.time || 'Agora',
      status: act.status || 'info',
    }));
    setActivities(formattedActivities);
    
    // Formatar events
    const formattedEvents: Event[] = eventsArray.map((evt: any) => ({
      id: evt.id || Math.random().toString(36).substring(2, 9),
      title: evt.title || 'Evento',
      date: evt.date ? new Date(evt.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      time: evt.time || '00:00',
      type: evt.type || 'event',
      location: evt.location || '',
      participants: evt.participants || 0,
      isVirtual: evt.isVirtual || false,
      isNotified: evt.isNotified || false,
      isImportant: evt.isImportant || false,
    }));
    setEvents(formattedEvents);
    
    setLastUpdated(new Date());
    setIsVisible(true);
  } catch (error: any) {
    console.error('❌ Erro ao carregar dashboard:', error);
    showError('Erro', 'Não foi possível carregar os dados do dashboard');
  } finally {
    stopLoading();
  }
};

  useEffect(() => {
    loadDashboardData();

    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('pt-BR').format(num);
  };

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return 'Bom dia';
    if (hour < 18) return 'Boa tarde';
    return 'Boa noite';
  };

  const handleRefresh = () => {
    loadDashboardData();
  };

  if (isLoading) {
    return (
      <div className={styles.dashboard}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>{getGreeting()}, {user?.firstName || 'Utilizador'}</h1>
            <p className={styles.subtitle}>A carregar…</p>
          </div>
        </div>
        <div className={styles.statsGrid}>
          {[...Array(4)].map((_, i) => (
            <SkeletonCard key={i} variant="stat" />
          ))}
        </div>
        <div className={styles.mainGrid}>
          <SkeletonCard variant="default" />
          <SkeletonCard variant="default" />
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.dashboard} ${isVisible ? styles.visible : ''}`}>
      {/* Cabeçalho pessoal */}
      <div className={styles.hero}>
        <div className={styles.heroText}>
          <span className={styles.heroDate}>
            {currentTime.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
          <h1 className={styles.heroTitle}>
            {getGreeting()}, {user?.firstName || 'Utilizador'}
          </h1>
          <p className={styles.heroSubtitle}>
            Resumo de hoje na {user?.company?.name || 'escola'}.
          </p>
        </div>
        <div className={styles.heroActions}>
          <span className={styles.heroUpdated}>
            <Clock size={13} />
            Atualizado às {lastUpdated.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <button type="button" className={styles.heroRefresh} onClick={handleRefresh} aria-label="Atualizar dados" title="Atualizar">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>


      {/* Indicadores (abrem a página respetiva) — só com o módulo Escola */}
      {hasSchool && (
      <div className={styles.statsGrid}>
        <StatCard
          title="Alunos"
          value={formatNumber(stats?.totalStudents || 0)}
          icon={<Users size={24} />}
          trend={stats?.trends?.students ? { value: stats.trends.students, label: 'face ao mês anterior' } : undefined}
          color="green"
          subtitle={stats?.newStudentsThisMonth ? `+${stats.newStudentsThisMonth} este mês` : 'Registados na escola'}
          onClick={() => router.push('/academic/students')}
        />
        <StatCard
          title="Professores"
          value={formatNumber(stats?.totalTeachers || 0)}
          icon={<GraduationCap size={24} />}
          trend={stats?.trends?.teachers ? { value: stats.trends.teachers, label: 'face ao mês anterior' } : undefined}
          color="teal"
          subtitle={stats?.newTeachersThisMonth ? `+${stats.newTeachersThisMonth} este mês` : 'Corpo docente'}
          onClick={() => router.push('/academic/teachers')}
        />
        <StatCard
          title="Matrículas ativas"
          value={formatNumber(stats?.activeEnrollments || 0)}
          icon={<BookOpen size={24} />}
          trend={stats?.trends?.enrollments ? { value: stats.trends.enrollments, label: 'face ao mês anterior' } : undefined}
          color="blue"
          subtitle={`${formatNumber(stats?.totalEnrollments || 0)} no total`}
          onClick={() => router.push('/academic/enrollments')}
        />
        <StatCard
          title="Aprovação"
          value={`${Number(stats?.approvalRate || 0).toLocaleString('pt-PT', { maximumFractionDigits: 1 })}%`}
          icon={<TrendingUp size={24} />}
          trend={stats?.trends?.approvalRate ? { value: stats.trends.approvalRate, label: 'face ao mês anterior' } : undefined}
          color="orange"
          subtitle="Alunos com média ≥ 10"
          onClick={activeModules.includes('assessment') ? () => router.push('/academic-reports') : undefined}
        />
      </div>
      )}

      <div className={styles.layout}>
        {/* Gráficos */}
        <div className={styles.layoutMain}>
          {hasSchool ? <DashboardCharts /> : null}
        </div>

        {/* Coluna lateral */}
        <aside className={styles.layoutSide}>
          <section className={styles.sideCard}>
            <h2 className={styles.sideTitle}>Ações rápidas</h2>
            <div className={styles.actionsGrid}>
              {quickActions.filter(action => hasAnyPermission(action.permissions) && (!('module' in action) || !action.module || activeModules.includes(action.module))).map((action) => (
                <Link key={action.href} href={action.href} className={styles.actionTile}>
                  <span className={styles.actionIcon} style={{ '--tone': action.color } as React.CSSProperties}>
                    {action.icon}
                  </span>
                  <span className={styles.actionLabel}>{action.label}</span>
                </Link>
              ))}
            </div>
          </section>

          <section className={styles.sideCard}>
            <div className={styles.sideHead}>
              <h2 className={styles.sideTitle}>Próximos eventos</h2>
              <Link href="/calendar" className={styles.sideLink}>Calendário <ArrowUpRight size={13} /></Link>
            </div>
            {events.length === 0 ? (
              <p className={styles.sideEmpty}>Sem eventos nos próximos dias.</p>
            ) : (
              <ul className={styles.eventList}>
                {events.slice(0, 5).map((event) => {
                  const date = new Date(`${event.date}T00:00:00`);
                  return (
                    <li key={event.id} className={styles.eventItem}>
                      <span className={`${styles.eventDate} ${event.type === 'holiday' ? styles.eventHoliday : ''}`}>
                        <strong>{date.getDate()}</strong>
                        <small>{date.toLocaleDateString('pt-PT', { month: 'short' }).replace('.', '')}</small>
                      </span>
                      <span className={styles.eventText}>
                        <strong>{event.title}</strong>
                        <small>
                          {event.type === 'holiday' ? 'Feriado' : 'Evento'}
                          {' · '}
                          {date.toLocaleDateString('pt-PT', { weekday: 'long' })}
                          {event.time && event.time !== '00:00' ? ` · ${event.time}` : ''}
                        </small>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className={styles.sideCard}>
            <div className={styles.sideHead}>
              <h2 className={styles.sideTitle}>Atividade recente</h2>
              <Link href="/notifications" className={styles.sideLink}>Ver todas <ArrowUpRight size={13} /></Link>
            </div>
            {activities.length === 0 ? (
              <p className={styles.sideEmpty}>Ainda não há atividade registada.</p>
            ) : (
              <ul className={styles.activityList}>
                {activities.slice(0, 6).map((activity) => (
                  <li key={activity.id} className={styles.activityItem}>
                    <span className={`${styles.activityDot} ${styles[`dot_${activity.status}`] ?? ''}`} />
                    <span className={styles.activityText}>
                      <strong>{activity.title}</strong>
                      <small>{activity.time}</small>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      {/* Footer */}
      <div className={styles.footer}>
        <span className={styles.footerText}>
          © {new Date().getFullYear()} Orbita ERP
        </span>
        <span className={styles.footerVersion}>v2.0.1</span>
      </div>
    </div>
  );
}

// Professores veem o seu portal; os restantes utilizadores, o painel da escola
export default function DashboardPage() {
  const { user } = useAuth();
  return user?.teacher ? <TeacherDashboard /> : <CompanyDashboard />;
}
