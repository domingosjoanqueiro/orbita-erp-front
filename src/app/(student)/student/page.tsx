'use client';

/*
 * Início do aluno: o mesmo desenho do painel da escola
 * (cabeçalho com saudação, indicadores e cartões em duas colunas).
 */

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, BookOpen, CalendarCheck, GraduationCap, TrendingUp } from 'lucide-react';
import {
  useStudentAttendance,
  useStudentGrades,
  useStudentProfile,
} from '@/features/student-portal/hooks/useStudentPortal';
import { ErrorState } from '@/features/student-portal/components/PortalUI/PortalUI';
import { StatCard } from '@/shared/components/ui/StatCard/StatCard';
import { ATTENDANCE_LABEL, formatDate, greeting, SHIFT_LABEL } from '@/features/student-portal/utils/format';
import type { AttendanceStatus } from '@/features/student-portal/types/student-portal.types';
import dash from '@/app/(dashboard)/dashboard/page.module.css';
import styles from './home.module.css';

const STATUS_CLASS: Record<AttendanceStatus, string> = {
  PRESENT: styles.ok,
  ABSENT: styles.bad,
  LATE: styles.warn,
  EXCUSED: styles.info,
};

const score = (value: number | null | undefined) =>
  value === null || value === undefined ? null : value.toLocaleString('pt-PT', { maximumFractionDigits: 1 });

export default function StudentHomePage() {
  const router = useRouter();
  const profileQuery = useStudentProfile();
  const gradesQuery = useStudentGrades();
  const attendanceQuery = useStudentAttendance(1, undefined, 5);

  const profile = profileQuery.data;
  const grades = gradesQuery.data;
  const attendance = attendanceQuery.data;
  const enrollment = profile?.enrollment;

  if (profileQuery.isError) {
    return <ErrorState error={profileQuery.error} onRetry={() => profileQuery.refetch()} />;
  }

  const average = score(grades?.summary.average);
  const rate = attendance?.summary.rate ?? null;
  const subjects = (grades?.subjects ?? []).filter((subject) => subject.visibility !== 'PENDING');
  const room = enrollment?.room ? (/^sala/i.test(String(enrollment.room)) ? enrollment.room : `Sala ${enrollment.room}`) : null;
  const today = new Date().toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className={`${dash.dashboard} ${dash.visible}`}>
      {/* Cabeçalho: o mesmo do painel da escola */}
      <div className={dash.hero}>
        <div className={dash.heroText}>
          <span className={dash.heroDate}>{today}</span>
          <h1 className={dash.heroTitle}>
            {greeting()}, {profile?.student.firstName || profile?.student.fullName || 'aluno'}
          </h1>
          {enrollment && (
            <p className={dash.heroSubtitle}>
              {enrollment.gradeName} · Turma {enrollment.className}
              {enrollment.shift ? ` · ${SHIFT_LABEL[enrollment.shift] ?? enrollment.shift}` : ''}
              {room ? ` · ${room}` : ''}
            </p>
          )}
        </div>
      </div>

      {/* Indicadores */}
      <div className={dash.statsGrid}>
        <StatCard
          title={grades?.period ? `Média · ${grades.period.displayName}` : 'Média'}
          value={gradesQuery.isLoading ? '…' : average ?? 'Sem notas'}
          icon={<TrendingUp size={24} />}
          color="orange"
          onClick={() => router.push('/student/grades')}
        />
        <StatCard
          title="Presença"
          value={attendanceQuery.isLoading ? '…' : rate === null ? 'Sem registos' : `${Math.round(rate)}%`}
          icon={<CalendarCheck size={24} />}
          color="green"
          onClick={() => router.push('/student/attendance')}
        />
        <StatCard
          title="Disciplinas"
          value={profile ? profile.subjectsCount : '…'}
          icon={<BookOpen size={24} />}
          color="blue"
          onClick={() => router.push('/student/subjects')}
        />
      </div>

      <div className={dash.layout}>
        {/* Notas do período */}
        <div className={dash.layoutMain}>
          <section className={dash.sideCard}>
            <div className={dash.sideHead}>
              <h2 className={dash.sideTitle}>{grades?.period ? `Notas do ${grades.period.displayName}` : 'Notas'}</h2>
              <Link href="/student/grades" className={dash.sideLink}>Ver todas <ArrowUpRight size={13} /></Link>
            </div>
            {gradesQuery.isLoading ? (
              <p className={dash.sideEmpty}>A carregar…</p>
            ) : gradesQuery.isError ? (
              <ErrorState error={gradesQuery.error} onRetry={() => gradesQuery.refetch()} />
            ) : subjects.length === 0 ? (
              <p className={dash.sideEmpty}>Ainda não há notas publicadas.</p>
            ) : (
              <ul className={styles.rows}>
                {subjects.slice(0, 6).map((subject) => {
                  const value = score(subject.finalScore);
                  return (
                    <li key={subject.subjectUuid}>
                      <Link href="/student/grades" className={styles.row}>
                        <span className={styles.subjectMark}>{subject.subjectName.slice(0, 2).toUpperCase()}</span>
                        <span className={styles.rowText}>
                          <span>{subject.subjectName}</span>
                          <small>{subject.teacherName ?? 'Professor por atribuir'}</small>
                        </span>
                        {subject.visibility === 'PROVISIONAL' && <span className={`${styles.tag} ${styles.warn}`}>Provisória</span>}
                        <span className={`${styles.score} ${subject.isApproved === false ? styles.scoreBad : ''}`}>
                          {value ?? <small>Sem nota</small>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Coluna lateral */}
        <aside className={dash.layoutSide}>
          {enrollment && (
            <section className={dash.sideCard}>
              <h2 className={dash.sideTitle}>A minha turma</h2>
              <dl className={styles.facts}>
                <div><dt>Turma</dt><dd>{enrollment.gradeName} · {enrollment.className}</dd></div>
                <div><dt>Ano letivo</dt><dd>{enrollment.academicYearName}</dd></div>
                {enrollment.shift && <div><dt>Turno</dt><dd>{SHIFT_LABEL[enrollment.shift] ?? enrollment.shift}</dd></div>}
                {room && <div><dt>Sala</dt><dd>{room}</dd></div>}
                <div><dt>Diretor(a) de turma</dt><dd>{enrollment.classDirectorName ?? 'Por definir'}</dd></div>
              </dl>
            </section>
          )}

          <section className={dash.sideCard}>
            <div className={dash.sideHead}>
              <h2 className={dash.sideTitle}>Presenças recentes</h2>
              <Link href="/student/attendance" className={dash.sideLink}>Ver todas <ArrowUpRight size={13} /></Link>
            </div>
            {attendanceQuery.isLoading ? (
              <p className={dash.sideEmpty}>A carregar…</p>
            ) : !attendance?.records.length ? (
              <p className={dash.sideEmpty}>Ainda não há presenças marcadas.</p>
            ) : (
              <ul className={styles.rows}>
                {attendance.records.map((record) => (
                  <li key={record.uuid} className={styles.row}>
                    <span className={styles.rowText}>
                      <span>{record.subjectName}</span>
                      <small>{formatDate(record.date, { weekday: 'short', day: '2-digit', month: 'short' })}</small>
                    </span>
                    <span className={`${styles.tag} ${STATUS_CLASS[record.status]}`}>{ATTENDANCE_LABEL[record.status]}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      {!profile && profileQuery.isLoading && (
        <p className={dash.sideEmpty}>
          <GraduationCap size={14} /> A carregar…
        </p>
      )}
    </div>
  );
}
