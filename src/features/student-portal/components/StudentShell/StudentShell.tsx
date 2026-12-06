// src/features/student-portal/components/StudentShell/StudentShell.tsx
// Estrutura do portal do aluno: o mesmo painel da escola (barra lateral, cabeçalho,
// cores), só com as páginas do aluno. No telemóvel a barra lateral passa a gaveta.

'use client';

import React, { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/shared/contexts/AuthContext';
import { AppShell } from '@/shared/components/layout/AppShell/AppShell';
import type { NavAccess } from '@/shared/components/layout/navigation';
import { resolveCompanyModules } from '@/shared/constants/company-modules';
import { NotificationsProvider } from '@/features/notifications/context/NotificationsContext';
import styles from './StudentShell.module.css';

function SplashScreen() {
    return (
        <div className={styles.splash}>
            <span className={styles.splashMark}>O</span>
            <span className={styles.splashText}>Portal do Aluno</span>
        </div>
    );
}

export function StudentShell({ children }: { children: React.ReactNode }) {
    const { user, isLoading, logout } = useAuth();
    const router = useRouter();

    // Só alunos usam este portal; os restantes vão para o painel da escola
    useEffect(() => {
        if (isLoading) return;
        if (!user) router.replace('/login');
        else if (user.mustChangePassword) router.replace('/change-password');
        else if (!user.student) router.replace('/dashboard');
    }, [user, isLoading, router]);

    const access = useMemo<NavAccess>(() => ({
        variant: 'student',
        permissions: [],
        isTeacher: false,
        modules: resolveCompanyModules(user?.company?.modules),
    }), [user]);

    if (isLoading || !user?.student || user.mustChangePassword) {
        return <SplashScreen />;
    }

    return (
        <NotificationsProvider>
            <AppShell
                variant="student"
                access={access}
                workspace={user.company?.name ? { name: user.company.name, caption: 'Portal do aluno', logo: user.company.logo ?? null } : undefined}
                user={{
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email,
                    roleLabel: user.student.studentNumber ? `Aluno · ${user.student.studentNumber}` : 'Aluno',
                }}
                onLogout={logout}
            >
                <div className={styles.portal}>{children}</div>
            </AppShell>
        </NotificationsProvider>
    );
}
