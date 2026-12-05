'use client';

/*
 * Lado esquerdo do ecrã de entrada: fotografias a passar, cada uma com um
 * cartão de texto. Muda sozinho a cada 6 s (pára com o rato por cima e
 * quando o sistema pede menos movimento).
 * As imagens estão em /public/login (podem ser trocadas por fotos da escola).
 */

import React, { useEffect, useState } from 'react';
import styles from './LoginSlider.module.css';

export interface LoginSlide {
  image: string;
  tag: string;
  title: string;
  text: string;
}

const INTERVAL = 6000;

export const LoginSlider: React.FC<{ slides: LoginSlide[]; brand: React.ReactNode }> = ({ slides, brand }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (paused || reduce || slides.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), INTERVAL);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  return (
    <aside
      className={styles.slider}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Apresentação"
    >
      {slides.map((slide, i) => (
        <div
          key={slide.image}
          className={`${styles.image} ${i === index ? styles.imageOn : ''}`}
          style={{ backgroundImage: `url(${slide.image})` }}
          aria-hidden={i !== index}
        />
      ))}
      <div className={styles.shade} aria-hidden />

      <div className={styles.brand}>{brand}</div>

      <div className={styles.bottom}>
        <div className={styles.card} key={index} aria-live="polite">
          <span className={styles.tag}>{slides[index].tag}</span>
          <h2 className={styles.title}>{slides[index].title}</h2>
          <p className={styles.text}>{slides[index].text}</p>
        </div>

        <div className={styles.dots} role="tablist" aria-label="Escolher imagem">
          {slides.map((slide, i) => (
            <button
              key={slide.image}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={slide.title}
              className={`${styles.dot} ${i === index ? styles.dotOn : ''}`}
              onClick={() => setIndex(i)}
            >
              {i === index && !paused && <span className={styles.dotProgress} style={{ animationDuration: `${INTERVAL}ms` }} />}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
};
