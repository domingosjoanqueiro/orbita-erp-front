'use client';

/*
 * Perfil dado automaticamente aos alunos e professores criados.
 * (Antes estava no ecrã de "Períodos e avaliação".)
 */

import React, { useEffect, useState } from 'react';
import { GraduationCap, Save, UserCheck } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import { useToast } from '@/shared/contexts/ToastContext';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { academicAccessSettingsService } from '@/features/academic/academic-access-settings/services/academic-access-settings.service';
import type { Role } from '../types/role.types';
import styles from './AcademicAccessCard.module.css';

export const AcademicAccessCard: React.FC<{ roles: Role[]; canEdit: boolean }> = ({ roles, canEdit }) => {
  const { showSuccess, showError } = useToast();
  const [studentRoleId, setStudentRoleId] = useState('');
  const [teacherRoleId, setTeacherRoleId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    academicAccessSettingsService
      .getAcademicSettings()
      .then((s) => {
        setStudentRoleId(s.studentRoleId ? String(s.studentRoleId) : '');
        setTeacherRoleId(s.teacherRoleId ? String(s.teacherRoleId) : '');
      })
      .catch(() => undefined);
  }, []);

  // O Administrador nunca é dado automaticamente
  const options = roles.filter((r) => !r.isAdmin && r.isActive);

  const save = async () => {
    if (!studentRoleId || !teacherRoleId) {
      showError('Falta escolher', 'Escolha o perfil dos alunos e o dos professores.');
      return;
    }
    if (studentRoleId === teacherRoleId) {
      showError('Perfis iguais', 'Os alunos e os professores precisam de perfis diferentes.');
      return;
    }
    setSaving(true);
    try {
      await academicAccessSettingsService.updateAcademicSettings({
        studentRoleId: Number(studentRoleId),
        teacherRoleId: Number(teacherRoleId),
      });
      showSuccess('Guardado', 'Os novos alunos e professores recebem estes perfis.');
    } catch (error) {
      showError('Não foi possível guardar', getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <h2 className={styles.title}>Perfil dado automaticamente</h2>
        <p className={styles.text}>Quando a escola cria o acesso de um aluno ou de um professor, é este o perfil que ele recebe.</p>
      </div>
      <div className={styles.fields}>
        <label className={styles.field}>
          <span className={styles.label}><GraduationCap size={15} /> Alunos</span>
          <select className={styles.select} value={studentRoleId} disabled={!canEdit} onChange={(e) => setStudentRoleId(e.target.value)}>
            <option value="">Escolha…</option>
            {options.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.label}><UserCheck size={15} /> Professores</span>
          <select className={styles.select} value={teacherRoleId} disabled={!canEdit} onChange={(e) => setTeacherRoleId(e.target.value)}>
            <option value="">Escolha…</option>
            {options.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
        {canEdit && (
          <Button size="sm" icon={<Save size={15} />} isLoading={saving} onClick={save} className={styles.save}>
            Guardar
          </Button>
        )}
      </div>
    </section>
  );
};
