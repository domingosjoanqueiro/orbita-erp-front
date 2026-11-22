'use client';

/*
 * Classe da escola (8ª, 9ª…). Sem ciclos: só nome, código, número da classe,
 * área opcional (ex.: CCS, MCN) e duas opções — tem exame / última classe.
 */

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { GraduationCap, Hash, Layers, X, CheckCircle, Award, FileCheck2 } from 'lucide-react';
import { Input } from '@/shared/components/ui/Input/Input';
import { Textarea } from '@/shared/components/ui/Textarea/Textarea';
import { Button } from '@/shared/components/ui/Button/Button';
import { useToast } from '@/shared/contexts/ToastContext';
import { useLoading } from '@/shared/contexts/LoadingContext';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { gradeService } from '../services/grade.service';
import type { Grade } from '../types/grade.types';
import styles from './GradeForm.module.css';

interface GradeFormProps {
  grade?: Grade | null;
  // número da classe sugerido (ex.: a seguir à última)
  defaultOrder?: number;
  onSuccess: () => void;
  onCancel: () => void;
}

const schema = z.object({
  name: z.string().trim().min(2, 'Indique o nome (ex.: 10ª Classe)').max(100, 'Máximo de 100 caracteres'),
  code: z.string().trim().min(1, 'Indique o código').max(30, 'Máximo de 30 caracteres'),
  order: z.string().regex(/^\d+$/, 'Indique o número da classe (ex.: 10)'),
  track: z.string().trim().max(60, 'Máximo de 60 caracteres').optional(),
  hasExam: z.boolean(),
  isTerminal: z.boolean(),
  description: z.string().max(500, 'Máximo de 500 caracteres').optional(),
});

type FormData = z.infer<typeof schema>;

export const GradeForm: React.FC<GradeFormProps> = ({ grade, defaultOrder, onSuccess, onCancel }) => {
  const isEditing = !!grade;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showSuccess, showError } = useToast();
  const { startLoading, stopLoading } = useLoading();

  const { handleSubmit, formState: { errors }, watch, setValue } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: grade
      ? {
          name: grade.name ?? '',
          code: grade.code ?? '',
          order: String(grade.order ?? ''),
          track: grade.track ?? '',
          hasExam: !!grade.hasExam,
          isTerminal: !!grade.isTerminal,
          description: grade.description ?? '',
        }
      : {
          name: defaultOrder ? `${defaultOrder}ª Classe` : '',
          code: defaultOrder ? String(defaultOrder).padStart(2, '0') : '',
          order: defaultOrder ? String(defaultOrder) : '',
          track: '',
          hasExam: false,
          isTerminal: false,
          description: '',
        },
  });

  const values = watch();

  const onSubmit = async (data: FormData) => {
    try {
      setIsSubmitting(true);
      startLoading();
      const payload = {
        name: data.name,
        code: data.code,
        order: Number(data.order),
        track: data.track ? data.track.toUpperCase() : null,
        hasExam: data.hasExam,
        isTerminal: data.isTerminal,
        description: data.description || '',
      };
      if (isEditing && grade) {
        const response = await gradeService.update(grade.uuid, payload);
        showSuccess('Classe atualizada', response.name);
      } else {
        const response = await gradeService.create(payload);
        showSuccess('Classe criada', response.name);
      }
      onSuccess();
    } catch (error) {
      showError('Erro', getApiErrorMessage(error, 'Não foi possível guardar a classe.'));
    } finally {
      setIsSubmitting(false);
      stopLoading();
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
      <div className={styles.section}>
        <div className={styles.fields}>
          <div className={styles.field}>
            <Input
              label="Nome"
              placeholder="Ex.: 10ª Classe"
              leftIcon={<GraduationCap size={16} />}
              value={values.name || ''}
              onChange={(e) => setValue('name', e.target.value)}
              error={errors.name?.message}
              fullWidth
            />
          </div>
          <div className={styles.field}>
            <Input
              label="Código"
              placeholder="Ex.: 10 ou 10-CCS"
              leftIcon={<Hash size={16} />}
              value={values.code || ''}
              onChange={(e) => setValue('code', e.target.value)}
              error={errors.code?.message}
              fullWidth
            />
          </div>
          <div className={styles.field}>
            <Input
              label="Número da classe"
              type="number"
              placeholder="Ex.: 10"
              value={values.order || ''}
              onChange={(e) => setValue('order', e.target.value)}
              error={errors.order?.message}
              fullWidth
            />
          </div>
          <div className={styles.field}>
            <Input
              label="Área (opcional)"
              placeholder="Ex.: CCS, MCN"
              leftIcon={<Layers size={16} />}
              value={values.track || ''}
              onChange={(e) => setValue('track', e.target.value)}
              error={errors.track?.message}
              fullWidth
            />
          </div>
        </div>
        <p className={styles.toggleHelp}>
          A área só é precisa quando a mesma classe tem cursos diferentes (ex.: 11ª CCS e 11ª MCN). Na passagem de ano,
          os alunos seguem para a classe seguinte da mesma área.
        </p>
      </div>

      <div className={styles.section}>
        <div className={styles.toggleGroup}>
          <label className={styles.toggleItem}>
            <input type="checkbox" checked={values.hasExam} onChange={(e) => setValue('hasExam', e.target.checked)} />
            <div className={styles.toggleContent}>
              <FileCheck2 size={16} />
              <span>Esta classe tem exame</span>
            </div>
          </label>
          <p className={styles.toggleHelp}>
            A classificação final de cada disciplina junta a média do ano com a nota do exame, com o peso definido em Avaliação.
          </p>

          <label className={styles.toggleItem}>
            <input type="checkbox" checked={values.isTerminal} onChange={(e) => setValue('isTerminal', e.target.checked)} />
            <div className={styles.toggleContent}>
              <Award size={16} />
              <span>Última classe da escola</span>
            </div>
          </label>
          <p className={styles.toggleHelp}>
            Os alunos aprovados nesta classe concluem a escola em vez de passarem para outra classe.
          </p>
        </div>
      </div>

      <div className={styles.section}>
        <Textarea
          label="Descrição (opcional)"
          value={values.description || ''}
          onChange={(e) => setValue('description', e.target.value)}
          fullWidth
          rows={2}
        />
      </div>

      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={onCancel} icon={<X size={18} />}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={isSubmitting} icon={<CheckCircle size={18} />}>
          {isEditing ? 'Guardar alterações' : 'Criar classe'}
        </Button>
      </div>
    </form>
  );
};
