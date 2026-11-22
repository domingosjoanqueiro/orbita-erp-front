'use client';

import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Users, 
  UserPlus, 
  CheckCircle, 
  XCircle,
  Clock,
  ArrowUpRight,
  Mail,
  Crown,
  Zap,
  Activity,
  BarChart3,
  Download,
  RefreshCw,
  GraduationCap, // Adicionar este import
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { usePlatformAuth } from '@/shared/contexts/PlatformAuthContext';
import { companyService } from '@/shared/services/core/company.service';
import { useLoading } from '@/shared/contexts/LoadingContext';
import { useToast } from '@/shared/contexts/ToastContext';
import { platformDashboardService } from '@/features/platform/services/dashboard.service';
import { SkeletonCard } from '@/shared/components/ui/Skeleton/SkeletonCard';
import type { PlatformStats, PlatformActivity } from '@/features/platform/types/dashboard.types';
import { StatCard } from '@/shared/components/ui/StatCard/StatCard';
import styles from './page.module.css';

export default function SuperAdminDashboard() {
  const { user } = usePlatformAuth();
  const router = useRouter();
  const [exporting, setExporting] = useState(false);

  // Exporta todas as escolas para CSV (abre no Excel)
  const exportCompanies = async () => {
    try {
      setExporting(true);
      const response: unknown = await companyService.getAll({ page: 1, limit: 1000 } as never);
      const pick = (value: unknown): Record<string, unknown>[] => {
        if (Array.isArray(value)) return value as Record<string, unknown>[];
        if (value && typeof value === 'object') {
          for (const key of ['data', 'items', 'companies']) {
            const inner = pick((value as Record<string, unknown>)[key]);
            if (inner.length) return inner;
          }
        }
        return [];
      };
      const rows = pick(response);
      const columns: [string, (c: Record<string, unknown>) => unknown][] = [
        ['Nome', (c) => c.name],
        ['NUIT', (c) => c.tax_number ?? c.taxNumber],
        ['Email', (c) => c.email],
        ['Telefone', (c) => c.phone],
        ['Província', (c) => c.province],
        ['Cidade', (c) => c.city],
        ['Utilizadores', (c) => c.usersCount],
        ['Estado', (c) => (c.is_active ?? c.isActive) ? 'Ativa' : 'Inativa'],
        ['Criada em', (c) => String(c.created_at ?? c.createdAt ?? '').slice(0, 10)],
      ];
      const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const csv = [columns.map(([h]) => cell(h)).join(';'), ...rows.map((r) => columns.map(([, get]) => cell(get(r))).join(';'))].join('\r\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `escolas-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      showError('Erro', 'Não foi possível exportar as escolas');
    } finally {
      setExporting(false);
    }
  };
  const { startLoading, stopLoading, isLoading } = useLoading();
  const { showError } = useToast();

  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [activities, setActivities] = useState<PlatformActivity[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const loadData = async () => {
    try {
      startLoading();
      // As atividades são complementares: se falharem, as estatísticas continuam a aparecer
      const [statsData, activitiesData] = await Promise.all([
        platformDashboardService.getStats(),
        platformDashboardService.getActivities().catch(() => ({ data: [] as PlatformActivity[] })),
      ]);

      setStats(statsData);
      setActivities(activitiesData.data || []);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error);
      showError('Erro', 'Não foi possível carregar os dados do dashboard');
    } finally {
      stopLoading();
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('pt-BR').format(num);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const getStatusIcon = (isActive: boolean) => {
    return isActive ? 
      <CheckCircle size={14} className={styles.statusSuccess} /> : 
      <XCircle size={14} className={styles.statusError} />;
  };

  if (isLoading) {
    return (
      <div className={styles.dashboard}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Super Admin</h1>
            <p className={styles.subtitle}>A carregar...</p>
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
    <div className={styles.dashboard}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.headerIcon}>
            <Crown size={24} />
          </div>
          <div>
            <h1 className={styles.title}>
              Visão geral
            </h1>
            <p className={styles.subtitle}>
              Bem-vindo, {user?.firstName || 'Admin'} · todas as escolas da plataforma Orbita
            </p>
          </div>
        </div>
        <div className={styles.headerRight}>
          <div className={styles.headerStats}>
            <span className={styles.headerStat}>
              <Clock size={14} />
              Atualizado às {lastUpdated.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
          <button className={styles.refreshButton} onClick={loadData}>
            <RefreshCw size={16} />
            Atualizar
          </button>
        </div>
      </div>

      {/* Indicadores (valores reais da API) */}
      <div className={styles.statsGrid}>
        <StatCard
          title="Escolas"
          value={formatNumber(stats?.totalCompanies || 0)}
          icon={<Building2 size={20} />}
          color="blue"
          subtitle={`${stats?.inactiveCompanies || 0} inativa(s)`}
        />
        <StatCard
          title="Escolas ativas"
          value={formatNumber(stats?.activeCompanies || 0)}
          icon={<CheckCircle size={20} />}
          color="green"
          subtitle={`${stats?.totalCompanies ? Math.round(((stats.activeCompanies || 0) / stats.totalCompanies) * 100) : 0}% do total`}
        />
        <StatCard
          title="Utilizadores das escolas"
          value={formatNumber(stats?.totalUsers || 0)}
          icon={<Users size={20} />}
          color="purple"
          subtitle={`${formatNumber(stats?.totalStudents || 0)} alunos · ${formatNumber(stats?.totalTeachers || 0)} professores`}
        />
        <StatCard
          title="Equipa da plataforma"
          value={formatNumber(stats?.totalSystemUsers || 0)}
          icon={<UserPlus size={20} />}
          color="orange"
          subtitle="Super-administradores"
        />
      </div>

      {/* Main Grid */}
      <div className={styles.mainGrid}>
        {/* Recent Companies */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.cardHeaderLeft}>
              <Building2 size={16} />
              <h2 className={styles.cardTitle}>Escolas recentes</h2>
            </div>
            <button type="button" className={styles.cardAction} onClick={() => router.push('/companies')}>
              Ver todas <ArrowUpRight size={14} />
            </button>
          </div>
          <div className={styles.cardContent}>
            {stats?.recentCompanies?.map((company) => (
              <div key={company.id} className={styles.listItem}>
                <div className={styles.listItemLeft}>
                  <div className={styles.companyAvatar}>
                    {company.name.charAt(0)}
                  </div>
                  <div>
                    <div className={styles.listItemTitle}>{company.name}</div>
                    <div className={styles.listItemSub}>
                      <Mail size={12} />
                      {company.email || 'N/A'}
                    </div>
                  </div>
                </div>
                <div className={styles.listItemRight}>
                  <div className={styles.listItemBadge}>
                    {getStatusIcon(company.isActive)}
                    <span className={company.isActive ? styles.statusActive : styles.statusInactive}>
                      {company.isActive ? 'Ativa' : 'Inativa'}
                    </span>
                  </div>
                  <span className={styles.listItemDate}>
                    {formatDate(company.createdAt)}
                  </span>
                </div>
              </div>
            ))}
            {(!stats?.recentCompanies || stats.recentCompanies.length === 0) && (
              <div className={styles.emptyState}>
                <span>Nenhuma escola recente</span>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activities */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.cardHeaderLeft}>
              <Activity size={16} />
              <h2 className={styles.cardTitle}>Atividade recente</h2>
            </div>
          </div>
          <div className={styles.cardContent}>
            {activities.map((activity) => (
              <div key={activity.id} className={styles.listItem}>
                <div className={styles.listItemLeft}>
                  <div className={styles.activityDot}>
                    <div className={`${styles.activityDotInner} ${styles[activity.status]}`} />
                  </div>
                  <div>
                    <div className={styles.listItemTitle}>{activity.description}</div>
                    <div className={styles.listItemSub}>
                      <Users size={12} />
                      {activity.user}
                    </div>
                  </div>
                </div>
                <div className={styles.listItemRight}>
                  <span className={styles.listItemDate}>
                    {new Date(activity.time).toLocaleString('pt-PT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
            {activities.length === 0 && (
              <div className={styles.emptyState}>
                <span>Nenhuma atividade recente</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className={styles.quickActions}>
        <div className={styles.quickActionsHeader}>
          <Zap size={16} />
          <h2 className={styles.quickActionsTitle}>Ações rápidas</h2>
        </div>
        <div className={styles.quickActionsGrid}>
          <button type="button" className={styles.quickAction} onClick={() => router.push('/companies?new=1')}>
            <Building2 size={20} />
            <span>Nova escola</span>
          </button>
          <button type="button" className={styles.quickAction} onClick={() => router.push('/users-platform?new=1')}>
            <UserPlus size={20} />
            <span>Novo administrador</span>
          </button>
          <button type="button" className={styles.quickAction} onClick={() => router.push('/roles-platform')}>
            <BarChart3 size={20} />
            <span>Perfis de acesso</span>
          </button>
          <button type="button" className={styles.quickAction} onClick={exportCompanies} disabled={exporting}>
            <Download size={20} />
            <span>{exporting ? 'A exportar…' : 'Exportar escolas (CSV)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}