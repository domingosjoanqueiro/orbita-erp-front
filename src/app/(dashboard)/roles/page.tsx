'use client';

import React, { useState, useEffect } from 'react';
import {
  Shield,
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
  Users,
  Lock,
  Unlock,
  LayoutGrid,
  List,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import { Input } from '@/shared/components/ui/Input/Input';
import { Badge } from '@/shared/components/ui/Badge/Badge';
import { Modal } from '@/shared/components/ui/Modal/Modal';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog/ConfirmDialog';
import { SkeletonCard } from '@/shared/components/ui/Skeleton/SkeletonCard';
import { useLoading } from '@/shared/contexts/LoadingContext';
import { useToast } from '@/shared/contexts/ToastContext';
import { RoleForm } from '@/features/identity/roles/components/RoleForm';
import { roleService } from '@/features/identity/roles/services/role.service';
import { companyPermissionService } from '@/features/identity/permissions/services/permission.service';
import type { Role, RoleFilters } from '@/features/identity/roles/types/role.types';
import type { Permission } from '@/features/identity/permissions/types/permission.types';
import { Pagination } from '@/shared/components/ui/Pagination/Pagination';
import { AcademicAccessCard } from '@/features/identity/roles/components/AcademicAccessCard';
import { useAuth } from '@/shared/contexts/AuthContext';
import { usePermission } from '@/shared/hooks/usePermission';
import styles from './page.module.css';

type ViewMode = 'list' | 'cards';

// Administrador = protegido; Aluno/Professor/Secretaria = padrão; restantes = personalizados
const getSystemBadge = (role: Role) => {
  const label = role.isAdmin ? 'Protegido' : role.isSystem ? 'Padrão' : 'Personalizado';
  return (
    <Badge variant={role.isAdmin ? 'error' : role.isSystem ? 'warning' : 'neutral'} size="sm">
      <span className={styles.systemBadge}>
        {role.isAdmin || role.isSystem ? <Lock size={10} /> : <Unlock size={10} />}
        {label}
      </span>
    </Badge>
  );
};

const getStatusBadge = (isActive: boolean) => {
  return (
    <Badge variant={isActive ? 'success' : 'error'} size="sm">
      <span className={styles.statusBadge}>
        {isActive ? <CheckCircle size={12} /> : <XCircle size={12} />}
        {isActive ? 'Ativa' : 'Inativa'}
      </span>
    </Badge>
  );
};

export default function RolesPage() {
  const { startLoading, stopLoading, isLoading } = useLoading();
  const { showSuccess, showError } = useToast();

  const [roles, setRoles] = useState<Role[]>([]);
  const { user } = useAuth();
  const { hasPermission } = usePermission();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<RoleFilters>({
    page: 1,
    limit: 10,
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    roleId?: string;
    roleName?: string;
  }>({ isOpen: false });

  // Carregar Permissões
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const response = await companyPermissionService.getAll({ limit: 100 });
        setPermissions(response.data || []);
      } catch (error) {
        console.error('Erro ao carregar permissões:', error);
        showError('Erro', 'Não foi possível carregar as permissões');
      }
    };
    loadPermissions();
  }, []);

  // Carregar Roles
  const loadRoles = async () => {
    try {
      startLoading();
      const response = await roleService.getAll({
        ...filters,
        search: searchTerm || undefined,
      });
      const dataArray = response?.data || [];
      setRoles(dataArray.map((r: any) => ({
        ...r,
        permissions: r.permissions || [],
        usersCount: r.usersCount || 0,
      })));
      setTotal(response?.total || 0);
    } catch (error: any) {
      console.error('Erro ao carregar roles:', error);
      showError('Erro', 'Não foi possível carregar os perfis');
      setRoles([]);
      setTotal(0);
    } finally {
      stopLoading();
    }
  };

  useEffect(() => {
    loadRoles();
  }, [filters.page, filters.limit, filters.isSystem]);

  const handleSearch = () => {
    setFilters({ ...filters, page: 1 });
    loadRoles();
  };

  const handleCreate = () => {
    setSelectedRole(null);
    setIsModalOpen(true);
  };

  // Perfis que não podem ser editados aqui (a API também recusa)
  const ownRoleIds = (user?.roles ?? []).map((r) => r.id);
  const editBlockedReason = (role: Role): string | null => {
    if (role.isAdmin) return 'Perfil protegido: tem sempre todas as permissões';
    if (ownRoleIds.includes(role.id)) return 'É o seu perfil: peça a outro utilizador para o alterar';
    return null;
  };

  const handleEdit = (role: Role) => {
    setSelectedRole(role);
    setIsModalOpen(true);
  };

  const handleDelete = (role: Role) => {
    if (role.isSystem) {
      showError('Não permitido', 'Perfis do sistema não podem ser eliminados');
      return;
    }
    setConfirmDialog({
      isOpen: true,
      roleId: role.uuid,
      roleName: role.name,
    });
  };

  const handleConfirmDelete = async () => {
    const { roleId, roleName } = confirmDialog;
    try {
      startLoading();
      await roleService.remove(roleId!);
      showSuccess('Perfil eliminado', `${roleName} foi removido com sucesso`);
      setConfirmDialog({ isOpen: false });
      loadRoles();
    } catch (error: any) {
      console.error('Erro ao eliminar role:', error);
      showError('Erro', error.response?.data?.message || 'Ocorreu um erro ao eliminar a role');
    } finally {
      stopLoading();
    }
  };

  const formatDate = (date: string) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  // Filtrar roles localmente
  const filteredRoles = roles.filter(role => {
    const matchesSearch = role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (role.description?.toLowerCase().includes(searchTerm.toLowerCase()) || false);
    const matchesSystem = filters.isSystem === undefined || role.isSystem === filters.isSystem;
    return matchesSearch && matchesSystem;
  });

  // ✅ Renderização em Lista
  const renderListView = () => {
    if (filteredRoles.length === 0) return <EmptyState />;

    return (
      <div className={styles.listContainer}>
        <div className={styles.listHeader}>
          <div className={styles.listHeaderCell}>Perfil</div>
          <div className={styles.listHeaderCell}>Descrição</div>
          <div className={styles.listHeaderCell}>Permissões</div>
          <div className={styles.listHeaderCell}>Tipo</div>
          <div className={styles.listHeaderCell}>Utilizadores</div>
          <div className={styles.listHeaderCell} style={{ textAlign: 'right' }}>Ações</div>
        </div>
        {filteredRoles.map((role) => (
          <div key={role.id} className={styles.listItem}>
            <div className={styles.listItemCell}>
              <div className={styles.listItemName}>
                <div
                  className={styles.listItemColor}
                  style={{ backgroundColor: '#8B5CF6' }}
                />
                <span>{role.name}</span>
              </div>
            </div>
            <div className={styles.listItemCell}>
              <span className={styles.listItemDescription}>
                {role.description || '-'}
              </span>
            </div>
            <div className={styles.listItemCell}>
              <div className={styles.listItemPermissions}>
                {(role.permissions || []).slice(0, 3).map((perm) => (
                  <span key={perm.id} className={styles.listItemPermissionTag}>
                    {perm.name || perm.code}
                  </span>
                ))}
                {(role.permissions || []).length > 3 && (
                  <span className={styles.listItemPermissionMore}>
                    +{(role.permissions || []).length - 3}
                  </span>
                )}
              </div>
            </div>
            <div className={styles.listItemCell}>
              {getSystemBadge(role)}
            </div>
            <div className={styles.listItemCell}>
              <span className={styles.listItemUsers}>
                <Users size={14} />
                {role.usersCount || 0}
              </span>
            </div>
            <div className={styles.listItemCell} style={{ textAlign: 'right' }}>
              <div className={styles.listItemActions}>
                <button
                  className={styles.listItemAction}
                  onClick={() => handleEdit(role)}
                  title={editBlockedReason(role) ?? 'Editar'}
                  disabled={!!editBlockedReason(role)}
                >
                  <Edit size={16} />
                </button>
                <button
                  className={styles.listItemAction}
                  onClick={() => handleDelete(role)}
                  title="Eliminar"
                  disabled={role.isSystem || role.isAdmin}
                >
                  <Trash2 size={16} className={role.isSystem || role.isAdmin ? styles.actionDisabled : styles.actionDanger} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // ✅ Renderização em Cards
  const renderCardsView = () => {
    if (filteredRoles.length === 0) return <EmptyState />;

    return (
      <div className={styles.cardsGrid}>
        {filteredRoles.map((role) => (
          <div key={role.id} className={styles.roleCard}>
            <div className={styles.cardHeader}>
              <div className={styles.cardHeaderLeft}>
                <div
                  className={styles.roleColor}
                  style={{ backgroundColor: '#8B5CF6' }}
                />
                <div>
                  <h3 className={styles.roleName}>{role.name}</h3>
                  {role.description && (
                    <p className={styles.roleDescription}>{role.description}</p>
                  )}
                </div>
              </div>
              <div className={styles.cardActions}>
                {role.isSystem && (
                  <span className={styles.systemBadge}>
                    <Lock size={12} />
                  </span>
                )}
                <button
                  className={styles.iconButton}
                  onClick={() => handleEdit(role)}
                  title={editBlockedReason(role) ?? 'Editar'}
                  disabled={!!editBlockedReason(role)}
                >
                  <Edit size={16} />
                </button>
                <button
                  className={styles.iconButton}
                  onClick={() => handleDelete(role)}
                  title="Eliminar"
                  disabled={role.isSystem || role.isAdmin}
                >
                  <Trash2 size={16} className={role.isSystem || role.isAdmin ? styles.actionDisabled : styles.actionDanger} />
                </button>
              </div>
            </div>

            <div className={styles.cardBody}>
              <div className={styles.permissionsPreview}>
                <div className={styles.permissionsHeader}>
                  <span className={styles.permissionsLabel}>
                    <Shield size={14} />
                    {(role.permissions || []).length} permissões
                  </span>
                </div>
                <div className={styles.permissionsTags}>
                  {(role.permissions || []).slice(0, 4).map((perm) => (
                    <span key={perm.id} className={styles.permissionTag}>
                      {perm.name || perm.code}
                    </span>
                  ))}
                  {(role.permissions || []).length > 4 && (
                    <span className={styles.permissionMore}>
                      +{(role.permissions || []).length - 4}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className={styles.cardFooter}>
              <div className={styles.cardTags}>
                {getSystemBadge(role)}
              </div>
              <div className={styles.cardStats}>
                <span className={styles.statItem}>
                  <Users size={12} />
                  {role.usersCount || 0}
                </span>
                <span className={styles.statItem}>
                  <Clock size={12} />
                  {formatDate(role.createdAt)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const EmptyState = () => (
    <div className={styles.emptyState}>
      <div className={styles.emptyIconWrapper}>
        <Shield size={48} className={styles.emptyIcon} />
      </div>
      <h3 className={styles.emptyTitle}>Nenhuma role encontrada</h3>
      <p className={styles.emptySubtext}>
        {searchTerm || filters.isSystem !== undefined
          ? 'Tente ajustar seus filtros para encontrar o que procura'
          : 'Comece criando uma nova role para o sistema'}
      </p>
      <Button icon={<Plus size={18} />} onClick={handleCreate} className={styles.emptyButton}>
        Criar role
      </Button>
    </div>
  );

  if (isLoading && roles.length === 0) {
    return (
      <div className={styles.page}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Perfis de acesso</h1>
            <p className={styles.subtitle}>A carregar...</p>
          </div>
        </div>
        <div className={styles.toolbar}>
          <SkeletonCard variant="default" />
        </div>
        <div className={styles.cardsGrid}>
          {[...Array(3)].map((_, i) => (
            <SkeletonCard key={i} variant="default" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.headerIcon}>
            <Shield size={24} />
          </div>
          <div>
            <h1 className={styles.title}>Perfis de acesso</h1>
            <p className={styles.subtitle}>
              Perfis e permissões de acesso ao sistema
            </p>
          </div>
          <span className={styles.totalCount}>
            {total} {total === 1 ? 'perfil' : 'perfis'}
          </span>
        </div>
        <div className={styles.headerActions}>
          <Button
            icon={<Plus size={18} />}
            onClick={handleCreate}
            className={styles.createButton}
          >
            Novo Perfil
          </Button>
        </div>
      </div>

      {/* Perfil dado automaticamente a alunos e professores */}
      <AcademicAccessCard roles={roles} canEdit={hasPermission('roles.update')} />

      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <div className={styles.searchWrapper}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Pesquisar roles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className={styles.searchInput}
            />
          </div>
          <button
            className={`${styles.filterButton} ${showFilters ? styles.active : ''}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={16} />
            Filtros
            {showFilters ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
        <div className={styles.toolbarRight}>
          <div className={styles.viewToggle}>
            <button
              className={`${styles.viewButton} ${viewMode === 'list' ? styles.active : ''}`}
              onClick={() => setViewMode('list')}
              title="Visualização em Lista"
            >
              <List size={16} />
            </button>
            <button
              className={`${styles.viewButton} ${viewMode === 'cards' ? styles.active : ''}`}
              onClick={() => setViewMode('cards')}
              title="Visualização em Cards"
            >
              <LayoutGrid size={16} />
            </button>
          </div>
          <span className={styles.lastUpdate}>
            <Clock size={12} />
            {filteredRoles.length} {filteredRoles.length === 1 ? 'perfil' : 'perfis'}
          </span>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className={styles.filtersPanel}>
          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Tipo</label>
            <div className={styles.filterOptions}>
              <button
                className={`${styles.filterChip} ${filters.isSystem === undefined ? styles.active : ''}`}
                onClick={() => setFilters({ ...filters, isSystem: undefined })}
              >
                Todas
              </button>
              <button
                className={`${styles.filterChip} ${filters.isSystem === true ? styles.active : ''}`}
                onClick={() => setFilters({ ...filters, isSystem: true })}
              >
                <Lock size={12} />
                Sistema
              </button>
              <button
                className={`${styles.filterChip} ${filters.isSystem === false ? styles.active : ''}`}
                onClick={() => setFilters({ ...filters, isSystem: false })}
              >
                <Unlock size={12} />
                Custom
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className={styles.content}>
        {viewMode === 'list' ? renderListView() : renderCardsView()}
      </div>

      {/* Paginação */}
      {total > 0 && (
        <div style={{ marginTop: 'var(--spacing-lg)' }}>
          <Pagination
            page={filters.page || 1}
            totalPages={Math.max(1, Math.ceil(total / (filters.limit || 10)))}
            total={total}
            limit={filters.limit || 10}
            onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
            onLimitChange={(limit) => setFilters((prev) => ({ ...prev, limit, page: 1 }))}
            itemLabel="perfis"
          />
        </div>
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false })}
        onConfirm={handleConfirmDelete}
        title="Eliminar perfil"
        message={`Tem certeza que deseja eliminar a role "${confirmDialog.roleName}"? Esta ação não pode ser desfeita.`}
        type="danger"
        confirmText="Eliminar"
        isLoading={isLoading}
      />

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={selectedRole ? 'Editar perfil' : 'Novo perfil'}
        size="lg"
      >
        <RoleForm
          role={selectedRole}
          permissions={permissions}
          onSuccess={() => {
            setIsModalOpen(false);
            setSelectedRole(null);
            showSuccess(
              selectedRole ? 'Role atualizada' : 'Role criada',
              selectedRole
                ? `${selectedRole.name} foi atualizada com sucesso`
                : 'Nova role criada com sucesso'
            );
            loadRoles();
          }}
          onCancel={() => {
            setIsModalOpen(false);
            setSelectedRole(null);
          }}
        />
      </Modal>
    </div>
  );
}