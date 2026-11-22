'use client';

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Mail, Phone, Lock, X, Crown } from 'lucide-react';
import { Input } from '@/shared/components/ui/Input/Input';
import { Button } from '@/shared/components/ui/Button/Button';
import { useToast } from '@/shared/contexts/ToastContext';
import { useLoading } from '@/shared/contexts/LoadingContext';
import { platformUsersService } from '@/features/platform/services/platform-users.service';
import type { PlatformUser } from '@/features/platform/types/platform-user.types';
import styles from './PlatformUserForm.module.css';

interface PlatformUserFormProps {
  user?: PlatformUser | null;
  onSuccess: () => void;
  onCancel: () => void;
}

// Schemas separados para create e update
const createSchema = z.object({
  firstName: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres'),
  lastName: z.string().min(2, 'Sobrenome deve ter no mínimo 2 caracteres'),
  email: z.string().email('Email inválido'),
  username: z.string().min(3, 'Utilizador deve ter no mínimo 3 caracteres'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres'),
  phone: z.string().optional(),
});

const updateSchema = z.object({
  firstName: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres').optional(),
  lastName: z.string().min(2, 'Sobrenome deve ter no mínimo 2 caracteres').optional(),
  email: z.string().email('Email inválido').optional(),
  username: z.string().min(3, 'Utilizador deve ter no mínimo 3 caracteres').optional(),
  phone: z.string().optional(),
});

// Tipos separados para create e update
type CreateFormData = z.infer<typeof createSchema>;
type UpdateFormData = z.infer<typeof updateSchema>;

export const PlatformUserForm: React.FC<PlatformUserFormProps> = ({
  user,
  onSuccess,
  onCancel,
}) => {
  const isEditing = !!user;
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const { showSuccess, showError } = useToast();
  const { startLoading, stopLoading } = useLoading();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateFormData | UpdateFormData>({
    resolver: zodResolver(isEditing ? updateSchema : createSchema),
    defaultValues: isEditing && user ? {
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      username: user.username || '',
      phone: user.phone || '',
    } : {
      firstName: '',
      lastName: '',
      email: '',
      username: '',
      password: '',
      phone: '',
    },
  });

  const onSubmit = async (data: CreateFormData | UpdateFormData) => {
    try {
      setIsSubmitting(true);
      startLoading();

      // Preparar payload base
      const basePayload: any = {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        username: data.username,
        phone: data.phone || undefined,
      };

      // Adicionar password apenas se for criação
      if (!isEditing && 'password' in data) {
        basePayload.password = data.password;
      }

      let response;
      if (isEditing && user) {
        response = await platformUsersService.update(user.uuid, basePayload);
        showSuccess('Utilizador atualizado', `${response.firstName} ${response.lastName} foi atualizado com sucesso`);
      } else {
        response = await platformUsersService.create(basePayload);
        showSuccess('Utilizador criado', `${response.firstName} ${response.lastName} foi criado com sucesso`);
      }

      onSuccess();
    } catch (error: any) {
      console.error('Erro ao guardar utilizador:', error);
      let errorMessage = 'Erro ao guardar utilizador. Tente novamente.';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.errors) {
        const messages = Object.values(error.response.data.errors).flat();
        errorMessage = messages.join(', ');
      }
      showError('Erro', errorMessage);
    } finally {
      setIsSubmitting(false);
      stopLoading();
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Dados Pessoais</h4>
        <div className={styles.fields}>
          <div className={styles.field}>
            <Input
              label="Nome"
              placeholder="Introduza o nome"
              leftIcon={<User size={16} />}
              {...register('firstName')}
              error={errors.firstName?.message}
              fullWidth
            />
          </div>
          <div className={styles.field}>
            <Input
              label="Sobrenome"
              placeholder="Introduza o sobrenome"
              leftIcon={<User size={16} />}
              {...register('lastName')}
              error={errors.lastName?.message}
              fullWidth
            />
          </div>
          <div className={styles.field}>
            <Input
              label="Email"
              type="email"
              placeholder="usuario@orbita.com"
              leftIcon={<Mail size={16} />}
              {...register('email')}
              error={errors.email?.message}
              fullWidth
            />
          </div>
          <div className={styles.field}>
            <Input
              label="Utilizador"
              placeholder="Introduza o nome de utilizador"
              leftIcon={<User size={16} />}
              {...register('username')}
              error={errors.username?.message}
              fullWidth
            />
          </div>
          <div className={styles.field}>
            <Input
              label="Telefone"
              placeholder="(+258) 82 123 4567"
              leftIcon={<Phone size={16} />}
              {...register('phone')}
              error={errors.phone?.message}
              fullWidth
            />
          </div>
          {!isEditing && (
            <div className={styles.field}>
              <Input
                label="Senha"
                type="password"
                placeholder="Introduza uma senha forte"
                leftIcon={<Lock size={16} />}
                {...register('password')}
                error={(errors as any).password?.message}
                fullWidth
              />
            </div>
          )}
        </div>
      </div>

      {isEditing && user?.isRoot && (
        <div className={styles.warningBox}>
          <Crown size={16} />
          <span>Este é um utilizador Root. Algumas permissões não podem ser alteradas.</span>
        </div>
      )}

      <div className={styles.actions}>
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          icon={<X size={18} />}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          isLoading={isSubmitting}
          icon={<User size={18} />}
        >
          {isEditing ? 'Atualizar' : 'Criar'} Utilizador
        </Button>
      </div>
    </form>
  );
};