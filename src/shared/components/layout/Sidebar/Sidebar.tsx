'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronLeft, ChevronRight, ChevronDown, LogOut, Search, X } from 'lucide-react';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog/ConfirmDialog';
import { useNotifications } from '@/features/notifications/context/NotificationsContext';
import {
  getNavConfig,
  BRAND_TONE,
  GROUP_TONES,
  MAIN_TONES,
  isItemActive,
  isNavItemVisible,
  type NavAccess,
  type NavGroup,
  type NavItem,
  type ShellVariant,
} from '../navigation';
import type { HeaderUser } from '../Header/Header';
import { usePendingSubmissions } from '@/shared/hooks/usePendingSubmissions';
import { apiAssetUrl } from '@/shared/utils/api.utils';
import styles from './Sidebar.module.css';

// Palavras que se abreviam em nomes longos de escolas
const ABBREVIATIONS: Record<string, string> = {
  escola: 'E.', secundária: 'S.', secundaria: 'S.', primária: 'P.', primaria: 'P.', básica: 'B.', basica: 'B.',
  completa: 'C.', geral: 'G.', colégio: 'C.', colegio: 'C.', instituto: 'I.', industrial: 'Ind.', comercial: 'Com.',
  técnica: 'Téc.', tecnica: 'Téc.', profissional: 'Prof.', comunitária: 'Com.', comunitaria: 'Com.',
};
const STOP_WORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);

// Nome curto: até 22 caracteres fica igual; senão abrevia palavras comuns e tira "de/da/do"
export function shortSchoolName(name: string): string {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (clean.length <= 22) return clean;
  const words = clean.split(' ').filter((w) => !STOP_WORDS.has(w.toLowerCase()));
  // Palavras comuns viram iniciais; iniciais seguidas juntam-se numa sigla ("Escola Secundária Geral" → "ESG")
  const parts: string[] = [];
  let acronym = '';
  for (const word of words) {
    const abbr = ABBREVIATIONS[word.toLowerCase()];
    if (abbr && /^[A-ZÀ-Ú].$/.test(abbr)) {
      acronym += abbr.charAt(0);
      continue;
    }
    if (acronym) {
      parts.push(acronym);
      acronym = '';
    }
    parts.push(abbr ?? word);
  }
  if (acronym) parts.push(acronym);
  return parts.join(' ');
}

function schoolInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter((w) => !STOP_WORDS.has(w.toLowerCase()) && !['escola', 'colégio', 'colegio', 'instituto'].includes(w.toLowerCase()));
  const pick = words.length ? words : name.trim().split(/\s+/);
  return pick.slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join('');
}

const toneStyle = (tone: string) => ({ '--tone': tone }) as React.CSSProperties;

interface SidebarProps {
  variant: ShellVariant;
  access: NavAccess;
  workspace?: { name: string; caption: string; logo?: string | null };
  user?: HeaderUser | null;
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  variant,
  access,
  workspace,
  user,
  collapsed,
  onToggle,
  mobileOpen = false,
  onMobileClose,
  onLogout,
}) => {
  const pathname = usePathname();
  const notifications = useNotifications();
  // Todos os grupos começam abertos; o utilizador pode fechar os que não usa
  const [closedGroups, setClosedGroups] = useState<string[]>([]);
  // Confirmação antes de terminar a sessão
  const [confirmLogout, setConfirmLogout] = useState(false);

  const nav = getNavConfig(variant);
  const isVisible = (item: NavItem) => isNavItemVisible(item, access);
  const unread = notifications?.unreadCount ?? 0;

  // Pautas à espera da administração (validar/publicar)
  const canReviewScores =
    variant === 'company' &&
    !access.isTeacher &&
    access.permissions.some((code) => code === 'assessmentSubmissions.validate' || code === 'assessmentSubmissions.publish');
  const pending = usePendingSubmissions(canReviewScores, pathname ?? undefined);
  const pendingTotal = (pending?.submitted ?? 0) + (pending?.validated ?? 0);
  const pendingHint = pending
    ? [
        pending.submitted ? `${pending.submitted} pauta(s) por validar` : null,
        pending.validated ? `${pending.validated} pauta(s) por publicar` : null,
      ].filter(Boolean).join(' · ')
    : '';

  const toggleGroup = (groupId: string) => {
    setClosedGroups((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    );
  };

  const renderItem = (item: NavItem, tone = MAIN_TONES[item.href] ?? BRAND_TONE) => {
    if (!isVisible(item) || item.hideInSidebar) return null;
    const active = isItemActive(item, pathname);
    const isScores = item.href === '/academic/assessments' && pendingTotal > 0;
    const badge = item.href === '/notifications'
      ? (unread > 0 ? (unread > 99 ? '99+' : String(unread)) : undefined)
      : isScores
        ? String(pendingTotal)
        : item.badge;

    return (
      <Link
        key={item.href}
        href={item.href}
        className={`${styles.navItem} ${active ? styles.active : ''}`}
        onClick={onMobileClose}
        title={isScores ? `Pendente: ${pendingHint}` : collapsed ? item.label : undefined}
        aria-current={active ? 'page' : undefined}
        style={toneStyle(tone)}
      >
        <span className={styles.iconWrapper}>
          {item.icon}
          {active && <span className={styles.activeIndicator} />}
        </span>
        <span className={styles.label}>{item.label}</span>
        {badge && <span className={`${styles.badge} ${isScores ? styles.badgePending : ''}`}>{badge}</span>}
        {isScores && collapsed && <span className={styles.pendingDot} aria-hidden />}
      </Link>
    );
  };

  const renderGroup = (group: NavGroup) => {
    if (group.hideForTeacher && access.isTeacher) return null;
    const visibleItems = group.items.filter(isVisible);
    if (visibleItems.length === 0) return null;
    // o grupo da página atual fica sempre aberto
    const hasActive = visibleItems.some((item) => isItemActive(item, pathname));
    const isExpanded = hasActive || !closedGroups.includes(group.id);

    return (
      <div className={styles.group} key={group.id}>
        <button
          type="button"
          className={styles.groupHeader}
          onClick={() => toggleGroup(group.id)}
          aria-expanded={isExpanded}
        >
          <div className={styles.groupHeaderLeft}>
            <span className={styles.groupIcon}>{group.icon}</span>
            <span className={styles.groupLabel}>{group.label}</span>
            <span className={styles.groupCount}>{visibleItems.length}</span>
          </div>
          <ChevronDown size={16} className={`${styles.groupChevron} ${isExpanded ? styles.expanded : ''}`} />
        </button>
        <div className={`${styles.groupItems} ${isExpanded ? styles.expanded : ''}`}>
          {visibleItems.map((item) => renderItem(item, GROUP_TONES[group.id]))}
        </div>
      </div>
    );
  };

  // Agrupa os grupos pela secção (Académico, Financeiro, ...) mantendo a ordem
  const sections: { name: string; groups: NavGroup[] }[] = [];
  for (const group of nav.groups) {
    const last = sections[sections.length - 1];
    if (last && last.name === group.section) last.groups.push(group);
    else sections.push({ name: group.section, groups: [group] });
  }

  const sectionHasItems = (groups: NavGroup[]) =>
    groups.some((g) => !(g.hideForTeacher && access.isTeacher) && g.items.some(isVisible));

  const sidebarClasses = [styles.sidebar, collapsed && styles.collapsed, mobileOpen && styles.mobileOpen]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {mobileOpen && <div className={styles.overlay} onClick={onMobileClose} />}
      <aside className={sidebarClasses} aria-label="Navegação principal">
        <div className={styles.header}>
          <Link href={variant === 'platform' ? '/super-admin' : variant === 'student' ? '/student' : '/dashboard'} className={styles.logo} onClick={onMobileClose}>
            {variant !== 'platform' && workspace ? (
              <>
                {workspace.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- logótipo vindo da API
                  <img className={styles.schoolLogo} src={apiAssetUrl(workspace.logo)} alt="" />
                ) : (
                  <div className={styles.schoolMark} aria-hidden>{schoolInitials(workspace.name)}</div>
                )}
                <div className={styles.schoolText} title={workspace.name}>
                  <span className={styles.schoolName}>{shortSchoolName(workspace.name)}</span>
                  <span className={styles.schoolCaption}>{workspace.caption}</span>
                </div>
              </>
            ) : variant !== 'platform' ? (
              // a carregar os dados da escola: espaço reservado (não mostra a marca da plataforma)
              <>
                <div className={`${styles.schoolMark} ${styles.brandLoading}`} aria-hidden />
                <div className={styles.schoolText} aria-hidden>
                  <span className={styles.brandLoadingLine} />
                  <span className={styles.brandLoadingLine} style={{ width: 56 }} />
                </div>
              </>
            ) : (
              <>
                <div className={styles.logoIcon} aria-hidden>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                    <circle cx="12" cy="12" r="5.2" stroke="currentColor" strokeWidth="2.4" />
                    <ellipse cx="12" cy="12" rx="10" ry="4" stroke="currentColor" strokeWidth="1.4" opacity="0.75" transform="rotate(-28 12 12)" />
                  </svg>
                </div>
                <div className={styles.logoText}>
                  <span className={styles.logoName}>Orbita</span>
                  <span className={styles.logoHighlight}>Platform</span>
                </div>
              </>
            )}
          </Link>
          <button
            type="button"
            className={styles.toggleButton}
            onClick={onToggle}
            aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
          <button type="button" className={styles.closeButton} onClick={onMobileClose} aria-label="Fechar menu">
            <X size={20} />
          </button>
        </div>

        {workspace && variant === 'platform' && (
          <div className={styles.workspace} title={workspace.name}>
            <span className={styles.workspaceAvatar}>{workspace.name.charAt(0).toUpperCase()}</span>
            <span className={styles.workspaceText}>
              <span className={styles.workspaceName}>{workspace.name}</span>
              <span className={styles.workspaceCaption}>{workspace.caption}</span>
            </span>
          </div>
        )}

        <button
          type="button"
          className={styles.searchButton}
          title={collapsed ? 'Procurar (Ctrl K)' : undefined}
          onClick={() => {
            onMobileClose?.();
            // abre a pesquisa do cabeçalho (mesmo atalho do teclado)
            window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
          }}
        >
          <Search size={16} />
          <span className={styles.searchText}>Procurar…</span>
          <kbd className={styles.searchKbd}>Ctrl K</kbd>
        </button>

        <nav className={styles.nav}>
          <div className={styles.mainItems}>{nav.main.map((item) => renderItem(item))}</div>

          {sections.filter((s) => sectionHasItems(s.groups)).map((section) => (
            <React.Fragment key={section.name}>
              {/* o título de cada grupo (Secretaria, Avaliação...) já identifica a secção */}
              {section.groups.map(renderGroup)}
            </React.Fragment>
          ))}
        </nav>

        <div className={styles.footer}>
          {user && (
            <div className={styles.profile}>
              <span className={styles.profileAvatar} aria-hidden>
                {`${user.firstName?.charAt(0) ?? ''}${user.lastName?.charAt(0) ?? ''}`.toUpperCase() || 'U'}
              </span>
              <span className={styles.profileText}>
                <span className={styles.profileName}>{[user.firstName, user.lastName].filter(Boolean).join(' ') || user.email}</span>
                {user.roleLabel && <span className={styles.profileRole}>{user.roleLabel}</span>}
              </span>
            </div>
          )}
          <button
            type="button"
            className={`${styles.logoutBtn} ${user ? styles.logoutIcon : ''}`}
            onClick={() => setConfirmLogout(true)}
            title="Sair"
            aria-label="Sair"
          >
            <LogOut size={18} />
            <span className={styles.logoutText}>Sair</span>
          </button>
        </div>
      </aside>
      <ConfirmDialog
        isOpen={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          onLogout();
        }}
        title="Terminar sessão"
        message="Tem a certeza de que pretende sair do sistema?"
        type="warning"
        confirmText="Sair"
        cancelText="Cancelar"
      />
    </>
  );
};
