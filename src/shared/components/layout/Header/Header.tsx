'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  Bell,
  Sun,
  Moon,
  LogOut,
  ChevronDown,
  Menu,
  X,
  Crown,
  KeyRound,
  Building2,
  Users,
  LayoutDashboard,
  CornerDownLeft,
  ChevronRight,
} from 'lucide-react';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog/ConfirmDialog';
import { timeAgo, useNotifications } from '@/features/notifications/context/NotificationsContext';
import { NotificationIcon } from '@/features/notifications/components/NotificationIcon';
import { useTheme } from '@/shared/contexts/ThemeContext';
import {
  ACADEMIC_SETUP_STEPS,
  getBreadcrumbs,
  getNavConfig,
  isNavItemVisible,
  type NavAccess,
  type ShellVariant,
} from '../navigation';
import { Modal } from '@/shared/components/ui/Modal/Modal';
import { CompanyInfoView } from '@/features/identity/companies/components/CompanyInfoView';
import { StudentProfileView } from '@/features/student-portal/components/StudentProfileView/StudentProfileView';
import styles from './Header.module.css';

export interface HeaderUser {
  firstName?: string;
  lastName?: string;
  email?: string;
  roleLabel?: string;
}

interface HeaderProps {
  variant: ShellVariant;
  access: NavAccess;
  user: HeaderUser | null;
  onMenuClick?: () => void;
  onLogout: () => void;
}

// Fecha um menu quando se clica fora dele
function useClickOutside(ref: React.RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const handle = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [ref, open, onClose]);
}

const normalize = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const Header: React.FC<HeaderProps> = ({ variant, access, user, onMenuClick, onLogout }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const notifications = useNotifications();
  const unreadCount = notifications?.unreadCount ?? 0;

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isCompanyOpen, setIsCompanyOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isMac, setIsMac] = useState(false);
  // Confirmação antes de terminar a sessão
  const [confirmLogout, setConfirmLogout] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const closeUserMenu = useMemo(() => () => setIsUserMenuOpen(false), []);
  const closeNotifications = useMemo(() => () => setIsNotificationsOpen(false), []);
  useClickOutside(userMenuRef, isUserMenuOpen, closeUserMenu);
  useClickOutside(notificationsRef, isNotificationsOpen, closeNotifications);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- depende do navegador (não existe no servidor)
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform));
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Atalho Ctrl+K / ⌘K para a pesquisa; Esc fecha menus
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsUserMenuOpen(false);
        setIsNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Páginas acessíveis ao utilizador, para a pesquisa rápida
  const searchablePages = useMemo(() => {
    const nav = getNavConfig(variant);
    const pages = nav.main
      .filter((item) => isNavItemVisible(item, access))
      .map((item) => ({ ...item, group: 'Principal' }));
    for (const group of nav.groups) {
      if (group.hideForTeacher && access.isTeacher) continue;
      for (const item of group.items) {
        if (isNavItemVisible(item, access)) pages.push({ ...item, group: group.label });
      }
    }
    // As páginas da configuração académica já não estão no menu, mas continuam pesquisáveis
    if (variant === 'company' && !access.isTeacher) {
      for (const step of ACADEMIC_SETUP_STEPS) {
        const item = { icon: step.icon, label: step.label, href: step.href, permissions: step.permissions, module: step.module };
        if (isNavItemVisible(item, access)) pages.push({ ...item, group: 'Configuração académica' });
      }
    }
    return pages;
  }, [variant, access]);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return searchablePages;
    return searchablePages.filter((p) => normalize(`${p.label} ${p.group}`).includes(q));
  }, [query, searchablePages]);

  const openSearch = () => {
    setQuery('');
    setSelectedIndex(0);
    setIsSearchOpen(true);
  };

  const closeSearch = () => {
    setIsSearchOpen(false);
    setQuery('');
    setSelectedIndex(0);
  };

  const goTo = (href: string) => {
    closeSearch();
    router.push(href);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      goTo(results[selectedIndex].href);
    }
  };

  const openNotification = async (uuid: string, link: string | null, isRead: boolean) => {
    setIsNotificationsOpen(false);
    if (!isRead) {
      try {
        await notifications?.markRead(uuid);
      } catch {
        // continua para a ligação mesmo que não consiga marcar como lida
      }
    }
    if (link) router.push(link);
  };

  const displayName = `${user?.firstName || (variant === 'platform' ? 'Admin' : 'Utilizador')} ${user?.lastName || ''}`.trim();
  const initials = `${user?.firstName?.charAt(0) || 'U'}${user?.lastName?.charAt(0) || ''}`.toUpperCase();
  const roleLabel = user?.roleLabel || (variant === 'platform' ? 'Super Admin' : 'Utilizador');

  const menuItems = variant === 'student'
    ? [
      { icon: <LayoutDashboard size={16} />, label: 'Início', href: '/student' },
      { icon: <Users size={16} />, label: 'O meu perfil', href: '/student/profile', modal: true },
      { icon: <KeyRound size={16} />, label: 'Alterar senha', href: '/change-password' },
    ]
    : variant === 'platform'
    ? [
      { icon: <LayoutDashboard size={16} />, label: 'Dashboard', href: '/super-admin' },
      { icon: <Building2 size={16} />, label: 'Escolas', href: '/companies' },
      { icon: <Users size={16} />, label: 'Utilizadores da plataforma', href: '/users-platform' },
    ]
    : [
      { icon: <LayoutDashboard size={16} />, label: 'Dashboard', href: '/dashboard' },
      ...(!access.isTeacher ? [{ icon: <Building2 size={16} />, label: 'Dados da escola', href: '/company/info', modal: true }] : []),
      { icon: <KeyRound size={16} />, label: 'Alterar senha', href: '/change-password' },
    ];

  return (
    <>
      <header className={`${styles.header} ${scrolled ? styles.scrolled : ''}`}>
        {/* Esquerda */}
        <div className={styles.left}>
          <button type="button" className={styles.menuButton} onClick={onMenuClick} aria-label="Abrir menu">
            <Menu size={20} />
          </button>

          {variant === 'platform' && (
            <div className={styles.platformBadge}>
              <Crown size={14} />
              <span>{roleLabel}</span>
            </div>
          )}
        </div>

        {/* Caminho da página atual (Secção › Grupo › Página) */}
        <nav className={styles.center} aria-label="Localização">
          <ol className={styles.breadcrumb}>
            {getBreadcrumbs(variant, pathname).map((crumb, index, all) => {
              const last = index === all.length - 1;
              return (
                <li key={`${crumb.label}-${index}`} className={styles.breadcrumbEntry}>
                  {index > 0 && <ChevronRight size={14} className={styles.breadcrumbSep} aria-hidden />}
                  {crumb.href && !last ? (
                    <Link href={crumb.href} className={styles.breadcrumbLink}>{crumb.label}</Link>
                  ) : (
                    <span
                      className={last ? styles.breadcrumbItem : styles.breadcrumbMuted}
                      aria-current={last ? 'page' : undefined}
                    >
                      {crumb.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Direita */}
        <div className={styles.right}>
          <button type="button" className={styles.searchButton} onClick={openSearch} aria-label="Pesquisar páginas">
            <Search size={16} />
            <span className={styles.searchText}>Ir para…</span>
            <kbd className={styles.searchShortcut}>{isMac ? '⌘K' : 'Ctrl K'}</kbd>
          </button>

          <button
            type="button"
            className={styles.iconButton}
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
            title={theme === 'light' ? 'Tema escuro' : 'Tema claro'}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          {notifications && (
            <div className={styles.notificationWrapper} ref={notificationsRef}>
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Notificações"
                onClick={() => {
                  if (!isNotificationsOpen) notifications.refresh();
                  setIsNotificationsOpen(!isNotificationsOpen);
                  setIsUserMenuOpen(false);
                }}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className={styles.notificationBadge}>{unreadCount > 99 ? '99+' : unreadCount}</span>
                )}
              </button>

              {isNotificationsOpen && (
                <div className={styles.notificationDropdown}>
                  <div className={styles.notificationHeader}>
                    <span className={styles.notificationTitle}>Notificações</span>
                    {unreadCount > 0 && (
                      <button type="button" className={styles.notificationMarkAll} onClick={() => notifications.markAllRead()}>
                        Marcar todas como lidas
                      </button>
                    )}
                  </div>
                  <div className={styles.notificationList}>
                    {notifications.latest.length === 0 && (
                      <div className={styles.notificationItem}>
                        <div className={styles.notificationContent}>
                          <span className={styles.notificationText}>Não tem notificações.</span>
                        </div>
                      </div>
                    )}
                    {notifications.latest.map((notif) => (
                      <button
                        key={notif.uuid}
                        type="button"
                        className={`${styles.notificationItem} ${!notif.isRead ? styles.unread : ''}`}
                        style={{ width: '100%', textAlign: 'left', border: 'none', cursor: 'pointer', display: 'flex', gap: 10, alignItems: 'flex-start' }}
                        onClick={() => openNotification(notif.uuid, notif.link, notif.isRead)}
                      >
                        <NotificationIcon type={notif.type} size={32} />
                        <div className={styles.notificationContent}>
                          <span className={styles.notificationText}><strong>{notif.title}</strong></span>
                          <span className={styles.notificationText} style={{ fontSize: '0.78rem', opacity: 0.85 }}>{notif.message}</span>
                          <span className={styles.notificationTime}>{timeAgo(notif.createdAt)}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className={styles.notificationFooter}>
                    <button
                      type="button"
                      className={styles.notificationViewAll}
                      onClick={() => {
                        setIsNotificationsOpen(false);
                        router.push(variant === 'student' ? '/student/notifications' : '/notifications');
                      }}
                    >
                      Ver todas as notificações
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className={styles.userMenu} ref={userMenuRef}>
            <button
              type="button"
              className={styles.userButton}
              onClick={() => {
                setIsUserMenuOpen(!isUserMenuOpen);
                setIsNotificationsOpen(false);
              }}
              aria-haspopup="menu"
              aria-expanded={isUserMenuOpen}
            >
              <div className={styles.avatarWrapper}>
                <div className={styles.avatar}>{initials}</div>
                <span className={styles.statusDot} />
              </div>
              <div className={styles.userInfo}>
                <span className={styles.userName}>{displayName}</span>
                <span className={styles.userRole}>{roleLabel}</span>
              </div>
              <ChevronDown size={16} className={`${styles.chevron} ${isUserMenuOpen ? styles.rotated : ''}`} />
            </button>

            {isUserMenuOpen && (
              <div className={styles.dropdown} role="menu">
                <div className={styles.dropdownHeader}>
                  <div className={styles.dropdownAvatar}>{initials}</div>
                  <div className={styles.dropdownUserInfo}>
                    <span className={styles.dropdownUserName}>{displayName}</span>
                    <span className={styles.dropdownUserEmail}>{user?.email || roleLabel}</span>
                  </div>
                </div>
                <hr className={styles.dropdownDivider} />

                {menuItems.map((item) => 'modal' in item && item.modal ? (
                  <button
                    key={item.href}
                    type="button"
                    className={styles.dropdownItem}
                    onClick={() => { setIsUserMenuOpen(false); setIsCompanyOpen(true); }}
                    role="menuitem"
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ) : (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={styles.dropdownItem}
                    onClick={() => setIsUserMenuOpen(false)}
                    role="menuitem"
                  >
                    {item.icon}
                    {item.label}
                  </Link>
                ))}

                <hr className={styles.dropdownDivider} />
                <button
                  type="button"
                  className={`${styles.dropdownItem} ${styles.danger}`}
                  role="menuitem"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    setConfirmLogout(true);
                  }}
                >
                  <LogOut size={16} />
                  Sair
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Pesquisa rápida de páginas (fora do <header> para ficar acima da barra lateral) */}
      {isSearchOpen && (
        <div className={styles.searchOverlay} onClick={closeSearch}>
          <div className={styles.searchModal} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Pesquisar páginas">
            <div className={styles.searchInputWrapper}>
              <Search size={20} className={styles.searchIcon} />
              <input
                type="text"
                className={styles.searchInput}
                placeholder="Ir para... (ex.: alunos, propinas, horários)"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleSearchKeyDown}
                autoFocus
              />
              <button type="button" className={styles.searchClose} onClick={closeSearch} aria-label="Fechar pesquisa">
                <X size={20} />
              </button>
            </div>
            <div className={styles.searchResults}>
              {results.length === 0 ? (
                <div className={styles.searchEmpty}>Nenhuma página encontrada para “{query}”.</div>
              ) : (
                <div className={styles.searchSection}>
                  <span className={styles.searchSectionTitle}>Páginas</span>
                  {results.map((page, index) => (
                    <button
                      key={page.href}
                      type="button"
                      className={`${styles.searchResultItem} ${index === selectedIndex ? styles.selected : ''}`}
                      onMouseEnter={() => setSelectedIndex(index)}
                      onClick={() => goTo(page.href)}
                    >
                      {page.icon}
                      <span>{page.label}</span>
                      <span className={styles.searchResultGroup}>
                        {index === selectedIndex ? <CornerDownLeft size={14} /> : page.group}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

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
      {variant === 'company' && (
        <Modal isOpen={isCompanyOpen} onClose={() => setIsCompanyOpen(false)} title="Dados da escola" size="xl">
          {isCompanyOpen && <CompanyInfoView embedded />}
        </Modal>
      )}
      {variant === 'student' && (
        <Modal isOpen={isCompanyOpen} onClose={() => setIsCompanyOpen(false)} title="O meu perfil" size="lg">
          {isCompanyOpen && <StudentProfileView />}
        </Modal>
      )}
    </>
  );
};
