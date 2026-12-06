'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  Clock,
  CheckCircle,
  XCircle,
  Edit,
  Trash2,
  Power,
  PowerOff,
  UserRound,
  Users as UsersIcon, Briefcase, UserCheck, GraduationCap } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import { Badge } from '@/shared/components/ui/Badge/Badge';
import { Table } from '@/shared/components/ui/Table/Table';
import { Modal } from '@/shared/components/ui/Modal/Modal';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog/ConfirmDialog';
import { Pagination } from '@/shared/components/ui/Pagination/Pagination';
import { SkeletonCard } from '@/shared/components/ui/Skeleton/SkeletonCard';
import { useToast } from '@/shared/contexts/ToastContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { usePermission } from '@/shared/hooks/usePermission';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { userService } from '@/features/identity/users/services/user.service';
import { UserForm } from '@/features/identity/users/components/UserForm';
import type { User, UserFilters, UserType } from '@/features/identity/users/types/user.types';
import styles from './page.module.css';

const formatDate = (date: string | null) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const StatusBadge = ({ active }: { active: boolean }) => (
  <Badge variant={active ? 'success' : 'error'} size="sm">
    <span className={styles.statusBadge}>
      {active ? <CheckCircle size={12} /> : <XCircle size={12} />}
      {active ? 'Ativo' : 'Inativo'}
    </span>
  </Badge>
);

type ConfirmState = { isOpen: boolean; type: 'delete' | 'toggle'; user?: User };

const USER_TABS: { type: UserType; label: string; icon: React.ReactNode }[] = [
  { type: 'staff', label: 'Equipa', icon: <Briefcase size={15} /> },
  { type: 'teacher', label: 'Professores', icon: <UserCheck size={15} /> },
  { type: 'student', label: 'Alunos', icon: <GraduationCap size={15} /> },
];

export default function UsersPage() {
  const { showSuccess, showError } = useToast();
  const { user: currentUser } = useAuth();
  const { hasPermission } = usePermission();
  const canCreate = hasPermission('users.create');
  const canUpdate = hasPermission('users.update');
  const canDelete = hasPermission('users.delete');

  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<UserFilters>({ page: 1, limit: 10, type: 'staff' });
  const [counts, setCounts] = useState<Record<UserType, number> | null>(null);
  const loadCounts = useCallback(() => {
    userService.counts().then(setCounts).catch(() => setCounts(null));
  }, []);
  useEffect(() => { loadCounts(); }, [loadCounts]);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [showFilters, setShowFilters] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>({ isOpen: false, type: 'delete' });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const result = await userService.getAll({
        ...filters,
        search: debouncedSearch.trim() || undefined,
      });
      setUsers(result.data);
      setTotal(result.total);
      loadCounts();
      setTotalPages(Math.max(1, result.totalPages));
      // página vazia depois de eliminar o último da página: recua uma
      if (result.data.length === 0 && (filters.page ?? 1) > 1) {
        setFilters((prev) => ({ ...prev, page: Math.max(1, (prev.page ?? 1) - 1) }));
      }
    } catch (error) {
      showError('Erro', getApiErrorMessage(error, 'Não foi possível carregar os utilizadores.'));
      setUsers([]);
      setTotal(0);
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [filters, debouncedSearch, showError, loadCounts]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Nova pesquisa volta à primeira página
  useEffect(() => {
    setFilters((prev) => (prev.page === 1 ? prev : { ...prev, page: 1 }));
  }, [debouncedSearch]);

  const openCreate = () => {
    setSelectedUser(null);
    setIsModalOpen(true);
  };

  const openEdit = (user: User) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedUser(null);
  };

  const handleConfirm = async () => {
    const target = confirm.user;
    if (!target) return;
    setLoading(true);
    try {
      if (confirm.type === 'delete') {
        await userService.remove(target.uuid);
        showSuccess('Utilizador eliminado', `${target.firstName} ${target.lastName} foi removido.`);
      } else {
        await userService.toggleStatus(target.uuid, !target.isActive);
        showSuccess(
          target.isActive ? 'Utilizador desativado' : 'Utilizador ativado',
          `${target.firstName} ${target.lastName}`
        );
      }
      setConfirm({ isOpen: false, type: 'delete' });
      await loadUsers();
    } catch (error) {
      showError('Erro', getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const isSelf = (user: User) => user.uuid === currentUser?.uuid;

  const allColumns = [
    {
      key: 'name',
      header: 'Utilizador',
      render: (item: User) => (
        <div className={styles.subjectCell}>
          <div className={styles.subjectIcon}>
            <span className={styles.avatarInitials}>
              {`${item.firstName.charAt(0)}${item.lastName.charAt(0)}`.toUpperCase()}
            </span>
          </div>
          <div className={styles.userMeta}>
            <span className={styles.subjectName}>
              {item.firstName} {item.lastName}
              {isSelf(item) && <span className={styles.userSub}> (a sua conta)</span>}
            </span>
            <span className={styles.userSub}>@{item.username}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (item: User) => <span className={styles.mutedCell}>{item.email || '—'}</span>,
    },
    {
      key: 'lastLoginAt',
      header: 'Último acesso',
      render: (item: User) => <span className={styles.mutedCell}>{formatDate(item.lastLoginAt)}</span>,
    },
    {
      key: 'status',
      header: 'Estado',
      render: (item: User) => <StatusBadge active={item.isActive} />,
    },
    {
      key: 'actions',
      header: 'Ações',
      align: 'right' as const,
      render: (item: User) => (
        <div className={styles.actions}>
          {canUpdate && !isSelf(item) && (
            <button
              type="button"
              className={styles.actionButton}
              onClick={() => setConfirm({ isOpen: true, type: 'toggle', user: item })}
              title={item.isActive ? 'Desativar' : 'Ativar'}
            >
              {item.isActive
                ? <PowerOff size={16} className={styles.actionInactive} />
                : <Power size={16} className={styles.actionActive} />}
            </button>
          )}
          {canUpdate && (
            <button type="button" className={styles.actionButton} onClick={() => openEdit(item)} title="Editar">
              <Edit size={16} />
            </button>
          )}
          {canDelete && !isSelf(item) && (
            <button
              type="button"
              className={styles.actionButton}
              onClick={() => setConfirm({ isOpen: true, type: 'delete', user: item })}
              title="Eliminar"
            >
              <Trash2 size={16} className={styles.actionDanger} />
            </button>
          )}
        </div>
      ),
    },
  ];

  const columns = filters.type === 'staff' ? allColumns : allColumns.filter((column) => column.key !== 'email');

  const hasFilters = !!debouncedSearch || filters.isActive !== undefined;

  if (!loaded) {
    return (
      <div className={styles.page}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Utilizadores</h1>
          </div>
        </div>
        <div className={styles.cardsGrid}>
          {[...Array(3)].map((_, i) => (
            <SkeletonCard key={i} variant="default" />
          ))}
        </div>
      </div>
    );
  }

  const target = confirm.user;
  const targetName = target ? `${target.firstName} ${target.lastName}` : '';

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.headerIcon}>
            <UsersIcon size={24} />
          </div>
          <div>
            <h1 className={styles.title}>Utilizadores</h1>
          </div>
        </div>
        {canCreate && filters.type === 'staff' && (
          <div className={styles.headerActions}>
            <Button icon={<Plus size={18} />} onClick={openCreate} className={styles.createButton}>
              Novo Utilizador
            </Button>
          </div>
        )}
      </div>

      <div className={styles.typeTabs} role="tablist">
        {USER_TABS.map((tab) => (
          <button
            key={tab.type}
            type="button"
            role="tab"
            aria-selected={filters.type === tab.type}
            className={`${styles.typeTab} ${filters.type === tab.type ? styles.typeTabOn : ''}`}
            onClick={() => setFilters((prev) => ({ ...prev, type: tab.type, page: 1 }))}
          >
            {tab.icon}
            {tab.label}
            {counts && <span className={styles.typeCount}>{counts[tab.type]}</span>}
          </button>
        ))}
      </div>
      {filters.type !== 'staff' && (
        <p className={styles.typeHint}>
          {filters.type === 'student'
            ? 'O acesso dos alunos é criado na ficha de cada aluno.'
            : 'O acesso dos professores é criado na ficha de cada professor.'}
        </p>
      )}

      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <div className={styles.searchWrapper}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Pesquisar por nome, número ou email…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
            />
          </div>
          <button
            type="button"
            className={`${styles.filterButton} ${showFilters ? styles.active : ''}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={16} />
            Filtros
            {showFilters ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
        <div className={styles.toolbarRight}>
        </div>
      </div>

      {showFilters && (
        <div className={styles.filtersPanel}>
          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Estado</label>
            <div className={styles.filterOptions}>
              {[
                { label: 'Todos', value: undefined },
                { label: 'Ativos', value: true },
                { label: 'Inativos', value: false },
              ].map((option) => (
                <button
                  key={option.label}
                  type="button"
                  className={`${styles.filterChip} ${filters.isActive === option.value ? styles.active : ''}`}
                  onClick={() => setFilters((prev) => ({ ...prev, isActive: option.value, page: 1 }))}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className={styles.content}>
        {users.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIconWrapper}>
              <UserRound size={48} className={styles.emptyIcon} />
            </div>
            <h3 className={styles.emptyTitle}>Nenhum utilizador</h3>
            <p className={styles.emptySubtext}>
              {hasFilters ? 'Tente ajustar a pesquisa ou os filtros.' : 'Comece por criar o primeiro utilizador.'}
            </p>
            {canCreate && !hasFilters && (
              <Button icon={<Plus size={18} />} onClick={openCreate}>
                Novo Utilizador
              </Button>
            )}
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <Table columns={columns} data={users} />
          </div>
        )}
      </div>

      {total > 0 && (
        <div className={styles.paginationWrapper}>
          <Pagination
            page={filters.page || 1}
            totalPages={totalPages}
            total={total}
            limit={filters.limit || 10}
            onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
            onLimitChange={(limit) => setFilters((prev) => ({ ...prev, limit, page: 1 }))}
            itemLabel="utilizadores"
            disabled={loading}
          />
        </div>
      )}

      <ConfirmDialog
        isOpen={confirm.isOpen}
        onClose={() => setConfirm({ isOpen: false, type: 'delete' })}
        onConfirm={handleConfirm}
        title={confirm.type === 'delete' ? 'Eliminar utilizador' : target?.isActive ? 'Desativar utilizador' : 'Ativar utilizador'}
        message={
          confirm.type === 'delete'
            ? `Tem a certeza de que pretende eliminar "${targetName}"? Esta ação não pode ser desfeita.`
            : target?.isActive
              ? `"${targetName}" deixará de conseguir entrar no sistema.`
              : `"${targetName}" voltará a conseguir entrar no sistema.`
        }
        type={confirm.type === 'delete' ? 'danger' : 'warning'}
        confirmText={confirm.type === 'delete' ? 'Eliminar' : target?.isActive ? 'Desativar' : 'Ativar'}
        isLoading={loading}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={selectedUser ? 'Editar utilizador' : 'Novo utilizador'}
        size="lg"
      >
        <UserForm
          user={selectedUser}
          onSuccess={() => {
            closeModal();
            loadUsers();
          }}
          onCancel={closeModal}
        />
      </Modal>
    </div>
  );
}
