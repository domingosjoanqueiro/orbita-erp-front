'use client';

/*
 * Perfil dado automaticamente aos alunos e professores criados.
 * Fica discreto: um botão no cabeçalho dos perfis abre esta janela.
 */

import React, { useEffect, useState } from 'react';
import { GraduationCap, Save, Settings2, UserCheck } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import { Modal } from '@/shared/components/ui/Modal/Modal';
import { useToast } from '@/shared/contexts/ToastContext';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { academicAccessSettingsService } from '@/features/academic/academic-access-settings/services/academic-access-settings.service';
import type { Role } from '../types/role.types';
import styles from './AcademicAccessCard.module.css';

export const AcademicAccessButton: React.FC<{ roles: Role[]; canEdit: boolean }> = ({ roles, canEdit }) => {
  const [open, setOpen] = useState(false);
  const { showSuccess, showError } = useToast();
  const [studentRoleId, setStudentRoleId] = useState('');
  const [teacherRoleId, setTeacherRoleId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    academicAccessSettingsService
      .getAcademicSettings()
      .then((s) => {
        setStudentRoleId(s.studentRoleId ? String(s.studentRoleId) : '');
        setTeacherRoleId(s.teacherRoleId ? String(s.teacherRoleId) : '');
      })
      .catch(() => undefined);
  }, [open]);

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
      setOpen(false);
    } catch (error) {
      showError('Não foi possível guardar', getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button variant="secondary" icon={<Settings2 size={15} />} onClick={() => setOpen(true)}>
        Perfis automáticos
      </Button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Perfis automáticos" size="sm">
        <p className={styles.text}>Perfil que recebe cada novo aluno ou professor quando a escola cria o acesso.</p>
        <div className={styles.stack}>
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
            <Button icon={<Save size={15} />} isLoading={saving} onClick={save} fullWidth>
              Guardar
            </Button>
          )}
        </div>
      </Modal>
    </>
  );
};
