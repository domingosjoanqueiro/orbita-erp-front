'use client';

/*
 * Perfil do aluno (só leitura). Abre numa janela a partir do menu do avatar;
 * a página /student/profile mostra o mesmo conteúdo.
 */

import React from 'react';
import { useStudentProfile } from '../../hooks/useStudentPortal';
import { formatDate, GENDER_LABEL, initials, RELATIONSHIP_LABEL, SHIFT_LABEL } from '../../utils/format';
import styles from './StudentProfileView.module.css';

const EMPTY = 'Não indicado';

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className={styles.field}>
      <dt>{label}</dt>
      <dd className={value ? undefined : styles.empty}>{value || EMPTY}</dd>
    </div>
  );
}

export function StudentProfileView() {
  const { data, isLoading, isError } = useStudentProfile();

  if (isLoading) return <p className={styles.note}>A carregar…</p>;
  if (isError || !data) return <p className={styles.note}>Não foi possível carregar o perfil.</p>;

  const { student, enrollment } = data;
  const room = enrollment?.room ? (/^sala/i.test(String(enrollment.room)) ? enrollment.room : `Sala ${enrollment.room}`) : null;

  return (
    <div className={styles.view}>
      <header className={styles.head}>
        <span className={styles.avatar}>{initials(student.fullName)}</span>
        <div>
          <h3 className={styles.name}>{student.fullName}</h3>
          <p className={styles.sub}>
            Nº {student.studentNumber}
            {enrollment ? ` · ${enrollment.gradeName} · Turma ${enrollment.className}` : ''}
          </p>
        </div>
      </header>

      <section className={styles.section}>
        <h4 className={styles.title}>Matrícula</h4>
        {enrollment ? (
          <dl className={styles.grid}>
            <Field label="Nº de matrícula" value={enrollment.enrollmentNumber} />
            <Field label="Ano letivo" value={enrollment.academicYearName} />
            <Field label="Turno" value={enrollment.shift ? SHIFT_LABEL[enrollment.shift] ?? enrollment.shift : null} />
            <Field label="Sala" value={room} />
            <Field label="Diretor(a) de turma" value={enrollment.classDirectorName ?? 'Por definir'} />
            <Field label="Data de matrícula" value={enrollment.enrollmentDate ? formatDate(enrollment.enrollmentDate) : null} />
          </dl>
        ) : (
          <p className={styles.note}>Sem matrícula ativa neste ano letivo.</p>
        )}
      </section>

      <section className={styles.section}>
        <h4 className={styles.title}>Dados pessoais</h4>
        <dl className={styles.grid}>
          <Field label="Data de nascimento" value={student.birthDate ? formatDate(student.birthDate) : null} />
          <Field label="Género" value={student.gender ? GENDER_LABEL[student.gender] ?? student.gender : null} />
          <Field label="Nacionalidade" value={student.nationality} />
          <Field label="Telefone" value={student.phone} />
          <Field label="Email" value={student.email} />
          <Field label="Morada" value={student.address} />
        </dl>
      </section>

      {student.guardianName && (
        <section className={styles.section}>
          <h4 className={styles.title}>Encarregado de educação</h4>
          <dl className={styles.grid}>
            <Field label="Nome" value={student.guardianName} />
            <Field
              label="Parentesco"
              value={student.guardianRelationship ? RELATIONSHIP_LABEL[student.guardianRelationship] ?? student.guardianRelationship : null}
            />
            <Field label="Telefone" value={student.guardianPhone} />
          </dl>
        </section>
      )}

      <p className={styles.note}>Algum dado está errado? Fale com a secretaria da escola.</p>
    </div>
  );
}
