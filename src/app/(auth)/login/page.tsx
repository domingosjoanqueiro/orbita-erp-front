'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Moon,
  Sun,
  User,
  Lock,
  GraduationCap,
  ClipboardCheck,
  Wallet,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useTheme } from '@/shared/contexts/ThemeContext';
import { Button } from '@/shared/components/ui/Button/Button';
import { Input } from '@/shared/components/ui/Input/Input';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { env } from '@/shared/config/env';
import styles from './page.module.css';

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Indique o utilizador, email ou número (mínimo 3 caracteres).'),
  password: z.string().min(6, 'A senha tem pelo menos 6 caracteres.'),
});

type LoginFormData = z.infer<typeof loginSchema>;

const HIGHLIGHTS = [
  { icon: <GraduationCap size={18} />, title: 'Secretaria', text: 'Alunos, matrículas e turmas' },
  { icon: <ClipboardCheck size={18} />, title: 'Avaliação', text: 'Notas, pautas e boletins' },
  { icon: <Wallet size={18} />, title: 'Financeiro', text: 'Propinas, recibos e devedores' },
];

// Símbolo da marca (o mesmo da barra lateral)
function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden>
      <circle cx="12" cy="12" r="5.2" stroke="currentColor" strokeWidth="2.4" />
      <ellipse cx="12" cy="12" rx="10" ry="4" stroke="currentColor" strokeWidth="1.4" opacity="0.75" transform="rotate(-28 12 12)" />
    </svg>
  );
}

export default function LoginPage() {
  const { login, isLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  useEffect(() => {
    document.getElementById('identifier')?.focus();
  }, []);

  const onSubmit = async (data: LoginFormData) => {
    try {
      setError(null);
      await login(data.identifier, data.password);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Credenciais inválidas. Tente novamente.'));
    }
  };

  return (
    <div className={styles.container}>
      {/* Painel da marca */}
      <aside className={styles.brand} aria-hidden>
        <div className={styles.brandGlow} />
        <div className={styles.brandGrid} />

        <div className={styles.brandTop}>
          <span className={styles.brandMark}><BrandMark /></span>
          <span className={styles.brandName}>Orbita <span>ERP</span></span>
        </div>

        <div className={styles.brandBody}>
          <h2 className={styles.brandTitle}>
            A gestão da sua escola,<br />num só lugar.
          </h2>
          <p className={styles.brandText}>
            Da matrícula ao boletim, das propinas aos horários: tudo ligado, sempre atualizado.
          </p>

          <ul className={styles.highlights}>
            {HIGHLIGHTS.map((h) => (
              <li key={h.title} className={styles.highlight}>
                <span className={styles.highlightIcon}>{h.icon}</span>
                <span>
                  <strong>{h.title}</strong>
                  <small>{h.text}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.brandFoot}>
          <ShieldCheck size={15} /> Ligação segura · dados da sua escola protegidos
        </div>
      </aside>

      {/* Formulário */}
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
            <span className={styles.mobileBrandName}>Orbita <span>ERP</span></span>
          </div>

          <h1 className={styles.title}>Bem-vindo de volta</h1>
          <p className={styles.subtitle}>Entre com a sua conta para continuar.</p>

          <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
            <div className={styles.formGroup}>
              <label htmlFor="identifier" className={styles.label}>Utilizador ou email</label>
              <Input
                id="identifier"
                type="text"
                placeholder="ex.: ana.macuacua"
                autoComplete="username"
                leftIcon={<User size={16} />}
                {...register('identifier')}
                error={errors.identifier}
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

          <p className={styles.help}>
            Esqueceu a senha? Peça ao administrador da escola para a redefinir.
          </p>
        </div>

        <p className={styles.footer}>
          © {new Date().getFullYear()} {env.app.name} · v{env.app.version}
        </p>
      </main>
    </div>
  );
}
