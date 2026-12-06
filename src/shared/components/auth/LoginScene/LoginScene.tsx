'use client';

/*
 * Fundo do ecrã de entrada: manchas de cor suaves e órbitas à volta do
 * formulário. É só decoração (aria-hidden) e fica por baixo do formulário.
 */

import React from 'react';
import styles from './LoginScene.module.css';

export const LoginScene: React.FC<{ variant?: 'school' | 'platform' }> = () => (
  <div className={styles.scene} aria-hidden>
    <span className={styles.glowA} />
    <span className={styles.glowB} />
    <span className={styles.grid} />

    <div className={styles.orbits}>
      <span className={`${styles.ring} ${styles.r1}`}><i style={{ ['--c' as string]: '#6366F1' }} /></span>
      <span className={`${styles.ring} ${styles.r2}`}><i style={{ ['--c' as string]: '#EC4899' }} /></span>
      <span className={`${styles.ring} ${styles.r3}`}><i style={{ ['--c' as string]: '#10B981' }} /></span>
    </div>
  </div>
);
