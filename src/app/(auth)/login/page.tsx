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
} from 'lucide-react';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useTheme } from '@/shared/contexts/ThemeContext';
import { Button } from '@/shared/components/ui/Button/Button';
import { Input } from '@/shared/components/ui/Input/Input';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { env } from '@/shared/config/env';
import { LoginSlider, type LoginSlide } from '@/shared/components/auth/LoginSlider/LoginSlider';
import styles from './page.module.css';

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Indique o utilizador, email ou número (mínimo 3 caracteres).'),
  password: z.string().min(6, 'A senha tem pelo menos 6 caracteres.'),
});

type LoginFormData = z.infer<typeof loginSchema>;

// Imagens em /public/login (podem ser trocadas por fotografias da escola)
const SLIDES: LoginSlide[] = [
  { image: '/login/slide-1.jpg', tag: 'Professores', title: 'As notas lançadas por quem dá a aula.', text: 'Cada professor lança as notas das suas turmas; a direção valida e publica.' },
  { image: '/login/slide-2.jpg', tag: 'Avaliação', title: 'Pautas e boletins prontos num instante.', text: 'Médias, exames e classificação final calculados automaticamente.' },
  { image: '/login/slide-3.jpg', tag: 'Alunos', title: 'O aluno acompanha tudo no telemóvel.', text: 'Notas, presenças, horário e propinas, sempre à mão.' },
  { image: '/login/slide-4.jpg', tag: 'Secretaria', title: 'Matrículas e turmas organizadas.', text: 'Da inscrição ao fim do ano letivo, tudo no mesmo sítio.' },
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
      {/* Fotografias com cartões de texto */}
      <LoginSlider
        slides={SLIDES}
        brand={
          <div className={styles.brandTop}>
            <span className={styles.brandMark}><BrandMark /></span>
            <span className={styles.brandName}>Orbita</span>
          </div>
        }
      />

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
