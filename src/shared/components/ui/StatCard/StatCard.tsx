'use client';

/*
 * Indicador do painel: ícone com gradiente, título, número grande e,
 * quando existe, a variação ou uma nota curta (ex.: "+2 este mês").
 */

import React from 'react';
import { ArrowUpRight, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import styles from './StatCard.module.css';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: {
    value: number;
    label?: string;
  };
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'pink' | 'teal';
  subtitle?: string;
  loading?: boolean;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  trend,
  color = 'blue',
  subtitle,
  loading = false,
  onClick,
}) => {
  if (loading) {
    return (
      <div className={`${styles.card} ${styles[color]}`}>
        <div className={styles.head}>
          <span className={styles.iconPlaceholder} />
          <span className={styles.title}>{title}</span>
        </div>
        <span className={styles.valuePlaceholder} />
      </div>
    );
  }

  const trendClass = !trend || trend.value === 0 ? styles.neutral : trend.value > 0 ? styles.positive : styles.negative;
  const TrendIcon = !trend || trend.value === 0 ? Minus : trend.value > 0 ? TrendingUp : TrendingDown;

  const content = (
    <>
      <span className={styles.blob} aria-hidden />
      {icon && <span className={styles.watermark} aria-hidden>{icon}</span>}

      <div className={styles.head}>
        {icon && <span className={styles.icon}>{icon}</span>}
        <span className={styles.title}>{title}</span>
        {onClick && <ArrowUpRight size={16} className={styles.arrow} aria-hidden />}
      </div>

      <div className={styles.body}>
        <span className={`${styles.value} ${typeof value === 'string' && /[a-zà-ú]{3}/i.test(value) ? styles.valueText : ''}`}>{value}</span>
        {trend && (
          <span className={`${styles.chip} ${trendClass}`} title={trend.label || 'Face ao mês anterior'}>
            <TrendIcon size={12} />
            {Math.abs(trend.value).toLocaleString('pt-PT', { maximumFractionDigits: 1 })}%
          </span>
        )}
        {!trend && subtitle && <span className={`${styles.chip} ${styles.note}`}>{subtitle}</span>}
      </div>
    </>
  );

  return onClick ? (
    <button type="button" className={`${styles.card} ${styles[color]} ${styles.clickable}`} onClick={onClick}>
      {content}
    </button>
  ) : (
    <div className={`${styles.card} ${styles[color]}`}>{content}</div>
  );
};
