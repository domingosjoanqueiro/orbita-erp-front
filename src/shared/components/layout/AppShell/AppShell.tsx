'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from '../Sidebar/Sidebar';
import { Header, type HeaderUser } from '../Header/Header';
import { BottomNav } from '../BottomNav/BottomNav';
import { getAreaTone, type NavAccess, type ShellVariant } from '../navigation';
import styles from './AppShell.module.css';

const COLLAPSED_KEY = 'orbita.sidebarCollapsed';

interface AppShellProps {
  variant: ShellVariant;
  access: NavAccess;
  user: HeaderUser | null;
  // Nome mostrado no topo da barra lateral (escola ou plataforma)
  workspace?: { name: string; caption: string; logo?: string | null };
  onLogout: () => void;
  children: React.ReactNode;
}

/*
 * Estrutura comum do painel da escola e da plataforma: barra lateral, cabeçalho e conteúdo.
 * Em ecrãs até 1024px a barra lateral passa a gaveta (aberta pelo botão de menu).
 */
export function AppShell({ variant, access, user, workspace, onLogout, children }: AppShellProps) {
  const pathname = usePathname();
  const contentRef = useRef<HTMLElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Preferência de barra recolhida (só no navegador)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage não existe no servidor
    setCollapsed(localStorage.getItem(COLLAPSED_KEY) === '1');
  }, []);

  // Fecha a gaveta ao mudar de página ou ao passar para ecrã largo
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reação à navegação
    setMobileOpen(false);
    // O conteúdo tem scroll próprio: cada página nova começa no topo
    contentRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1025px)');
    const handle = () => {
      if (media.matches) setMobileOpen(false);
    };
    media.addEventListener('change', handle);
    return () => media.removeEventListener('change', handle);
  }, []);

  // Impede a página de rolar por trás da gaveta aberta
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  // Portal do professor: barra de navegação no fundo (telemóvel)
  const showBottomNav = variant === 'company' && access.isTeacher;

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      localStorage.setItem(COLLAPSED_KEY, prev ? '0' : '1');
      return !prev;
    });
  };

  return (
    <div className={styles.layout}>
      <Sidebar
        variant={variant}
        access={access}
        workspace={workspace}
        user={user}
        collapsed={collapsed}
        onToggle={toggleCollapsed}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        onLogout={onLogout}
      />
      <div className={`${styles.main} ${collapsed ? styles.collapsed : ''}`}>
        <Header
          variant={variant}
          access={access}
          user={user}
          onMenuClick={() => setMobileOpen((open) => !open)}
          onLogout={onLogout}
        />
        <main
          ref={contentRef}
          className={`${styles.content} ${showBottomNav ? styles.withBottomNav : ''}`}
          style={{ '--area-tone': getAreaTone(variant, pathname) } as React.CSSProperties}
        >{children}</main>
      </div>
      {showBottomNav && <BottomNav access={access} />}
    </div>
  );
}
