'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, ArrowRight, AlertCircle, Moon, Sun, User, Lock } from 'lucide-react';
import { usePlatformAuth } from '@/shared/contexts/PlatformAuthContext';
import { useTheme } from '@/shared/contexts/ThemeContext';
import { Button } from '@/shared/components/ui/Button/Button';
import { Input } from '@/shared/components/ui/Input/Input';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { env } from '@/shared/config/env';
// Mesmo desenho do login da escola
import { LoginSlider, type LoginSlide } from '@/shared/components/auth/LoginSlider/LoginSlider';
import styles from '../../(auth)/login/page.module.css';

const loginSchema = z.object({
  // A API aceita o nome de utilizador ou o email
  email: z.string().trim().min(3, 'Indique o utilizador ou o email.'),
  password: z.string().min(6, 'A senha tem pelo menos 6 caracteres.'),
});

type LoginFormData = z.infer<typeof loginSchema>;

const SLIDES: LoginSlide[] = [
  { image: '/login/slide-4.jpg', tag: 'Escolas', title: 'Todas as escolas num só sítio.', text: 'Criar, ativar e acompanhar as escolas que usam o Orbita.' },
  { image: '/login/slide-2.jpg', tag: 'Módulos', title: 'Cada escola com os módulos que precisa.', text: 'Escola, Avaliação, Financeiro e RH, com preço por módulo.' },
  { image: '/login/slide-3.jpg', tag: 'Equipa', title: 'Acesso reservado à equipa Orbita.', text: 'Gestão da plataforma, utilizadores e perfis de administração.' },
];

function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden>
      <circle cx="12" cy="12" r="5.2" stroke="currentColor" strokeWidth="2.4" />
      <ellipse cx="12" cy="12" rx="10" ry="4" stroke="currentColor" strokeWidth="1.4" opacity="0.75" transform="rotate(-28 12 12)" />
    </svg>
  );
}

export default function PlatformLoginPage() {
  const { login, isLoading } = usePlatformAuth();
  const { theme, toggleTheme } = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    document.getElementById('email')?.focus();
  }, []);

  const onSubmit = async (data: LoginFormData) => {
    try {
      setError(null);
      await login(data.email, data.password);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Credenciais inválidas. Tente novamente.'));
    }
  };

  return (
    <div className={styles.container}>
      <LoginSlider
        slides={SLIDES}
        brand={
          <div className={styles.brandTop}>
            <span className={styles.brandMark}><BrandMark /></span>
            <span className={styles.brandName}>Orbita <span>Platform</span></span>
          </div>
        }
      />

      <main className={styles.formSide}>
        <button
          type="button"
          onClick={toggleTheme}
          className={styles.themeToggle}
          aria-label={theme === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        <div className={styles.formCard}>
          <div className={styles.mobileBrand}>
            <span className={styles.brandMark}><BrandMark size={20} /></span>
            <span className={styles.mobileBrandName}>Orbita <span>Platform</span></span>
          </div>

          <h1 className={styles.title}>Entrar na plataforma</h1>
          <p className={styles.subtitle}>Área de super-administração.</p>

          <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
            <div className={styles.formGroup}>
              <label htmlFor="email" className={styles.label}>Utilizador ou email</label>
              <Input
                id="email"
                type="text"
                placeholder="ex.: superadmin"
                autoComplete="username"
                leftIcon={<User size={16} />}
                {...register('email')}
                error={errors.email}
                fullWidth
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="password" className={styles.label}>Senha</label>
              <div className={styles.passwordWrapper}>
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  leftIcon={<Lock size={16} />}
                  {...register('password')}
                  error={errors.password}
                  fullWidth
                />
                <button
                  type="button"
                  className={styles.eyeButton}
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className={styles.errorMessage} role="alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" fullWidth size="lg" isLoading={isLoading || isSubmitting} className={styles.submitButton}>
              Entrar <ArrowRight size={18} />
            </Button>
          </form>
        </div>

        <p className={styles.footer}>
          © {new Date().getFullYear()} {env.app.name} · v{env.app.version}
        </p>
      </main>
    </div>
  );
}
