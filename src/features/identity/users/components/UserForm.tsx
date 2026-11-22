'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Mail, Phone, Lock, Shield, X, AtSign, Save } from 'lucide-react';
import { Input } from '@/shared/components/ui/Input/Input';
import { Button } from '@/shared/components/ui/Button/Button';
import { useToast } from '@/shared/contexts/ToastContext';
import { getApiErrorMessage, getApiFieldErrors } from '@/shared/utils/api.utils';
import { roleService } from '@/features/identity/roles/services/role.service';
import type { Role } from '@/features/identity/roles/types/role.types';
import { userService } from '../services/user.service';
import type { User as UserType } from '../types/user.types';
import styles from './UserForm.module.css';

interface UserFormProps {
  user?: UserType | null;
  onSuccess: () => void;
  onCancel: () => void;
}

// Mesmas regras que a API (modules/users/validators)
const baseSchema = z.object({
  firstName: z.string().trim().min(2, 'O nome deve ter pelo menos 2 caracteres').max(100),
  lastName: z.string().trim().min(2, 'O apelido deve ter pelo menos 2 caracteres').max(100),
  username: z.string().trim().min(3, 'O nome de utilizador deve ter pelo menos 3 caracteres').max(100),
  email: z.string().trim().email('Email inválido'),
  phone: z.string().trim().max(30).optional(),
  roleUuids: z.array(z.string()).min(1, 'Selecione pelo menos um perfil'),
});

const createSchema = baseSchema.extend({
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres').max(100),
});

type FormData = z.infer<typeof createSchema>;

export const UserForm: React.FC<UserFormProps> = ({ user, onSuccess, onCancel }) => {
  const isEditing = !!user;
  // Ninguém altera os próprios perfis de acesso (a API também recusa)
  const { user: currentUser } = useAuth();
  const isSelf = !!user && user.uuid === currentUser?.uuid;
  const { showSuccess, showError } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    // Na edição a senha não se altera aqui
    resolver: zodResolver(isEditing ? baseSchema.extend({ password: z.string().optional() }) : createSchema) as never,
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      username: user?.username ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      password: '',
      roleUuids: [],
    },
  });

  const selectedRoles = watch('roleUuids') ?? [];

  // Perfis disponíveis e, na edição, os perfis atuais do utilizador
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [list, current] = await Promise.all([
          roleService.getAll({ page: 1, limit: 100 }),
          user ? userService.getRoles(user.uuid) : Promise.resolve([]),
        ]);
        if (cancelled) return;
        setRoles(list.data.filter((role) => role.isActive !== false));
        if (current.length > 0) setValue('roleUuids', current.map((r) => r.uuid));
      } catch (error) {
        if (!cancelled) showError('Erro', getApiErrorMessage(error, 'Não foi possível carregar os perfis.'));
      } finally {
        if (!cancelled) setRolesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, setValue, showError]);

  const toggleRole = (uuid: string) => {
    const next = selectedRoles.includes(uuid)
      ? selectedRoles.filter((id) => id !== uuid)
      : [...selectedRoles, uuid];
    setValue('roleUuids', next, { shouldValidate: true });
  };

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      const payload = {
        firstName: data.firstName,
        lastName: data.lastName,
        username: data.username,
        email: data.email,
        phone: data.phone || undefined,
      };

      const saved = isEditing && user
        ? await userService.update(user.uuid, payload)
        : await userService.create({ ...payload, password: data.password });

      if (!isSelf) {
        await userService.syncRoles(saved.uuid ?? user!.uuid, data.roleUuids);
      }

      showSuccess(
        isEditing ? 'Utilizador atualizado' : 'Utilizador criado',
        `${data.firstName} ${data.lastName}`
      );
      onSuccess();
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error);
      for (const [field, message] of Object.entries(fieldErrors)) {
        if (field in createSchema.shape) setError(field as keyof FormData, { message });
      }
      showError('Erro', getApiErrorMessage(error, 'Não foi possível guardar o utilizador.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>
          <User size={16} />
          Dados pessoais
        </h4>
        <div className={styles.fields}>
          <Input
            label="Nome"
            placeholder="Ex.: Ana"
            leftIcon={<User size={16} />}
            {...register('firstName')}
            error={errors.firstName?.message}
            fullWidth
          />
          <Input
            label="Apelido"
            placeholder="Ex.: Macuácua"
            leftIcon={<User size={16} />}
            {...register('lastName')}
            error={errors.lastName?.message}
            fullWidth
          />
          <Input
            label="Email"
            type="email"
            placeholder="nome@escola.co.mz"
            leftIcon={<Mail size={16} />}
            {...register('email')}
            error={errors.email?.message}
            fullWidth
          />
          <Input
            label="Telefone"
            placeholder="+258 84 000 0000"
            leftIcon={<Phone size={16} />}
            {...register('phone')}
            error={errors.phone?.message}
            fullWidth
          />
        </div>
      </div>

      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>
          <Lock size={16} />
          Acesso
        </h4>
        <div className={styles.fields}>
          <Input
            label="Nome de utilizador"
            placeholder="Ex.: ana.macuacua"
            leftIcon={<AtSign size={16} />}
            autoComplete="off"
            {...register('username')}
            error={errors.username?.message}
            fullWidth
          />
          {!isEditing && (
            <Input
              label="Senha inicial"
              type="password"
              placeholder="Mínimo 6 caracteres"
              leftIcon={<Lock size={16} />}
              autoComplete="new-password"
              {...register('password')}
              error={errors.password?.message}
              helpText="O utilizador terá de a alterar no primeiro acesso."
              fullWidth
            />
          )}
        </div>
      </div>

      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>
          <Shield size={16} />
          Perfis de acesso
        </h4>
        {rolesLoading ? (
          <p className={styles.hint}>A carregar perfis...</p>
        ) : roles.length === 0 ? (
          <p className={styles.hint}>Não existem perfis. Crie um em Configurações → Perfis de acesso.</p>
        ) : (
          <div className={styles.rolesContainer}>
            {roles.map((role) => {
              const selected = selectedRoles.includes(role.uuid);
              return (
                <label key={role.uuid} className={`${styles.roleOption} ${selected ? styles.selected : ''}`}>
                  <input type="checkbox" checked={selected} disabled={isSelf} onChange={() => toggleRole(role.uuid)} />
                  <span>{role.name}</span>
                </label>
              );
            })}
          </div>
        )}
        {isSelf && <p className={styles.hint}>É a sua conta: os seus perfis só podem ser alterados por outro utilizador.</p>}
        {errors.roleUuids && <span className={styles.errorMessage}>{errors.roleUuids.message}</span>}
      </div>

      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={onCancel} icon={<X size={18} />}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={isSubmitting} icon={<Save size={18} />}>
          {isEditing ? 'Guardar alterações' : 'Criar utilizador'}
        </Button>
      </div>
    </form>
  );
};
