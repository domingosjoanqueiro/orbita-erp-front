'use client';

import React, { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/shared/contexts/AuthContext';
import { AppShell } from '@/shared/components/layout/AppShell/AppShell';
import type { NavAccess } from '@/shared/components/layout/navigation';
import { NotificationsProvider } from '@/features/notifications/context/NotificationsContext';
import { resolveCompanyModules } from '@/shared/constants/company-modules';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const router = useRouter();

  // Alunos têm o seu próprio portal (layout mobile)
  useEffect(() => {
    if (user?.student) router.replace('/student');
  }, [user, router]);

  const access = useMemo<NavAccess>(() => ({
    variant: 'company',
    permissions: user?.roles?.flatMap((r) => r.permissions?.map((p) => p.code) || []) || [],
    isTeacher: !!user?.teacher,
    modules: resolveCompanyModules(user?.company?.modules),
  }), [user]);

  if (user?.student) return null;

  return (
    <NotificationsProvider>
      <AppShell
        variant="company"
        workspace={user?.company?.name ? { name: user.company.name, caption: user.teacher ? "Portal do professor" : "Escola", logo: user.company.logo ?? null } : undefined}
        access={access}
        user={user ? {
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          roleLabel: user.roles?.[0]?.name,
        } : null}
        onLogout={logout}
      >
        {children}
      </AppShell>
    </NotificationsProvider>
  );
}
