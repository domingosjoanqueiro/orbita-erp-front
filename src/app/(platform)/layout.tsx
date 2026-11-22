'use client';

import React, { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { usePlatformAuth } from '@/shared/contexts/PlatformAuthContext';
import { AppShell } from '@/shared/components/layout/AppShell/AppShell';
import type { NavAccess } from '@/shared/components/layout/navigation';
import styles from './layout.module.css';

// Os providers (tema, toasts, sessão da plataforma) vêm do layout raiz
export default function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = usePlatformAuth();

  const access = useMemo<NavAccess>(() => ({
    variant: 'platform',
    permissions: [],
    isTeacher: false,
  }), []);

  // Página de login (ou sessão ainda não carregada): sem barra lateral nem cabeçalho
  if (pathname === '/platform-login' || !isAuthenticated) {
    return <main className={styles.loginContainer}>{children}</main>;
  }

  return (
    <AppShell
      variant="platform"
      workspace={{ name: "Plataforma Orbita", caption: "Administração" }}
      access={access}
      user={user ? {
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        roleLabel: user.isRoot ? 'Root' : 'Super Admin',
      } : null}
      onLogout={logout}
    >
      {children}
    </AppShell>
  );
}
