'use client';

/*
 * Fundo do ecrã de entrada: órbitas à volta do formulário e pequenos cartões
 * do próprio sistema (notas, presenças, horário, propinas) a flutuar.
 * É só decoração (aria-hidden) e fica por baixo do formulário.
 */

import React from 'react';
import { BookOpenCheck, CalendarClock, CheckCircle2, Wallet, Megaphone, Building2, Layers, TrendingUp, Users } from 'lucide-react';
import styles from './LoginScene.module.css';

type Variant = 'school' | 'platform';

const Bars = ({ values }: { values: number[] }) => (
  <div className={styles.bars}>
    {values.map((v, i) => (
      <span key={i} style={{ height: `${v}%`, animationDelay: `${i * 0.12}s` }} />
    ))}
  </div>
);

function SchoolCards() {
  return (
    <>
      <div className={`${styles.card} ${styles.p1}`} style={{ ['--tone' as string]: '#F97316' }}>
        <span className={styles.icon}><BookOpenCheck size={16} /></span>
        <div>
          <strong>Pauta publicada</strong>
          <small>12ª Classe – Grupo A · 1º trimestre</small>
        </div>
      </div>

      <div className={`${styles.card} ${styles.p2} ${styles.student}`} style={{ ['--tone' as string]: '#8B5CF6' }}>
        <div className={styles.row}>
          <span className={styles.avatar}>FC</span>
          <div>
            <strong>Fátima Chilaule</strong>
            <small>Média do trimestre</small>
          </div>
          <span className={styles.score}>14,6</span>
        </div>
        <div className={styles.progress}><span style={{ width: '73%' }} /></div>
      </div>

      <div className={`${styles.card} ${styles.p3} ${styles.column}`} style={{ ['--tone' as string]: '#10B981' }}>
        <div className={styles.row}>
          <strong>Presenças da semana</strong>
          <span className={styles.chip}>96%</span>
        </div>
        <Bars values={[82, 94, 88, 100, 91]} />
      </div>

      <div className={`${styles.card} ${styles.p4}`} style={{ ['--tone' as string]: '#0EA5E9' }}>
        <span className={styles.icon}><CalendarClock size={16} /></span>
        <div>
          <strong>08:00 · Matemática</strong>
          <small>Sala 3 · Prof. Ana Macuácua</small>
        </div>
      </div>

      <div className={`${styles.card} ${styles.p5}`} style={{ ['--tone' as string]: '#10B981' }}>
        <span className={styles.icon}><Wallet size={16} /></span>
        <div>
          <strong>Propina de março</strong>
          <small>1 500,00 MZN</small>
        </div>
        <span className={styles.ok}><CheckCircle2 size={14} /> Paga</span>
      </div>

      <div className={`${styles.card} ${styles.p6}`} style={{ ['--tone' as string]: '#EC4899' }}>
        <span className={styles.icon}><Megaphone size={16} /></span>
        <div>
          <strong>Reunião de pais</strong>
          <small>Sexta-feira, às 15h</small>
        </div>
      </div>
    </>
  );
}

function PlatformCards() {
  return (
    <>
      <div className={`${styles.card} ${styles.p1}`} style={{ ['--tone' as string]: '#6366F1' }}>
        <span className={styles.icon}><Building2 size={16} /></span>
        <div>
          <strong>Nova escola registada</strong>
          <small>Escola Secundária de Nampula</small>
        </div>
      </div>

      <div className={`${styles.card} ${styles.p2} ${styles.student}`} style={{ ['--tone' as string]: '#8B5CF6' }}>
        <div className={styles.row}>
          <span className={styles.avatar}><Users size={16} /></span>
          <div>
            <strong>Escolas ativas</strong>
            <small>Este mês</small>
          </div>
          <span className={styles.score}>24</span>
        </div>
        <div className={styles.progress}><span style={{ width: '80%' }} /></div>
      </div>

      <div className={`${styles.card} ${styles.p3} ${styles.column}`} style={{ ['--tone' as string]: '#0EA5E9' }}>
        <div className={styles.row}>
          <strong>Mensalidades</strong>
          <span className={styles.chip}><TrendingUp size={12} /> 12%</span>
        </div>
        <Bars values={[48, 60, 57, 74, 86]} />
      </div>

      <div className={`${styles.card} ${styles.p4}`} style={{ ['--tone' as string]: '#F97316' }}>
        <span className={styles.icon}><Layers size={16} /></span>
        <div>
          <strong>Módulo Avaliação</strong>
          <small>Ativado em 3 escolas</small>
        </div>
      </div>

      <div className={`${styles.card} ${styles.p5}`} style={{ ['--tone' as string]: '#10B981' }}>
        <span className={styles.icon}><Wallet size={16} /></span>
        <div>
          <strong>Plano anual</strong>
          <small>Renovado hoje</small>
        </div>
        <span className={styles.ok}><CheckCircle2 size={14} /> Pago</span>
      </div>

      <div className={`${styles.card} ${styles.p6}`} style={{ ['--tone' as string]: '#EC4899' }}>
        <span className={styles.icon}><Users size={16} /></span>
        <div>
          <strong>Módulo RH</strong>
          <small>Disponível para todas as escolas</small>
        </div>
      </div>
    </>
  );
}

export const LoginScene: React.FC<{ variant?: Variant }> = ({ variant = 'school' }) => (
  <div className={styles.scene} aria-hidden>
    <span className={styles.glowA} />
    <span className={styles.glowB} />
    <span className={styles.grid} />

    <div className={styles.orbits}>
      <span className={`${styles.ring} ${styles.r1}`}><i style={{ ['--c' as string]: '#6366F1' }} /></span>
      <span className={`${styles.ring} ${styles.r2}`}><i style={{ ['--c' as string]: '#EC4899' }} /></span>
      <span className={`${styles.ring} ${styles.r3}`}><i style={{ ['--c' as string]: '#10B981' }} /></span>
    </div>

    {variant === 'school' ? <SchoolCards /> : <PlatformCards />}
  </div>
);
