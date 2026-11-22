'use client';

/*
 * Barra de navegação no fundo do ecrã para o portal do professor (telemóvel).
 * Mostra só as páginas que o professor usa no dia a dia e que estão
 * disponíveis para ele (permissões e módulos da escola).
 */

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  getNavConfig,
  isItemActive,
  isNavItemVisible,
  type NavAccess,
  type NavItem,
} from '../navigation';
import styles from './BottomNav.module.css';

const TABS: { href: string; label: string }[] = [
  { href: '/dashboard', label: 'Início' },
  { href: '/academic/my-classes', label: 'Turmas' },
  { href: '/attendance', label: 'Presenças' },
  { href: '/academic/assessments', label: 'Notas' },
  { href: '/academic/my-schedule', label: 'Horário' },
];

export function BottomNav({ access }: { access: NavAccess }) {
  const pathname = usePathname();
  const nav = getNavConfig('company');
  const all: NavItem[] = [...nav.main, ...nav.groups.flatMap((g) => g.items)];

  const items = TABS.map((tab) => {
    const item = all.find((i) => i.href === tab.href);
    return item && isNavItemVisible(item, access) ? { ...item, label: tab.label } : null;
  }).filter((i): i is NavItem => i !== null);

  if (items.length < 2) return null;

  return (
    <nav className={styles.bar} aria-label="Navegação rápida">
      {items.map((item) => {
        const active = isItemActive(item, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`${styles.tab} ${active ? styles.active : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <span className={styles.icon}>{item.icon}</span>
            <span className={styles.label}>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
