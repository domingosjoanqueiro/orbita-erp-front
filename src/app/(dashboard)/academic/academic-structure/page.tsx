'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Layers,
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Sparkles,
  Flag,
  GraduationCap,
  CheckCircle2,
  ArrowRight,
  Library,
  Download,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import { Modal } from '@/shared/components/ui/Modal/Modal';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/shared/contexts/ToastContext';
import { usePermission } from '@/shared/hooks/usePermission';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { schoolLevelService } from '@/features/academic/school-levels/services/school-level.service';
import { programService } from '@/features/academic/programs/services/program.service';
import { gradeService } from '@/features/academic/grades/services/grade.service';
import { SchoolLevelForm } from '@/features/academic/school-levels/components/SchoolLevelForm';
import { ProgramForm } from '@/features/academic/programs/components/ProgramForm';
import { GradeForm } from '@/features/academic/grades/components/GradeForm';
import {
  curriculumTemplateService,
  type CurriculumImportResult,
  type CurriculumTemplate,
} from '@/features/academic/curriculum-templates/curriculum-template.service';
import type { SchoolLevel } from '@/features/academic/school-levels/types/school-level.types';
import type { Program } from '@/features/academic/programs/types/program.types';
import type { Grade } from '@/features/academic/grades/types/grade.types';
import styles from './page.module.css';

// A API devolve booleanos do MySQL como 0/1
const truthy = (v: unknown) => v === true || v === 1 || v === '1';

type Editor =
  | { kind: 'level'; level: SchoolLevel }
  | { kind: 'program'; program: Program | null; levelUuid?: string }
  | { kind: 'grade'; grade: Grade | null; programUuid?: string; order?: number };

type Removal =
  | { kind: 'level'; uuid: string; name: string }
  | { kind: 'program'; uuid: string; name: string }
  | { kind: 'grade'; uuid: string; name: string };

/*
 * Estrutura de ensino: níveis, ciclos/cursos e classes num só ecrã.
 * O nível é um agrupador (com um só nível aparece apenas como título).
 */
export default function AcademicStructurePage() {
  const { showSuccess, showError } = useToast();
  const { hasPermission } = usePermission();
  const canEdit = hasPermission('programs.create') || hasPermission('programs.update');
  const canEditGrades = hasPermission('grades.create') || hasPermission('grades.update');

  const [levels, setLevels] = useState<SchoolLevel[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [templates, setTemplates] = useState<CurriculumTemplate[]>([]);

  const [editor, setEditor] = useState<Editor | null>(null);
  const [removal, setRemoval] = useState<Removal | null>(null);
  const [removing, setRemoving] = useState(false);
  const [importing, setImporting] = useState<CurriculumTemplate | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importResult, setImportResult] = useState<CurriculumImportResult | null>(null);

  const load = useCallback(async () => {
    try {
      const [l, p, g] = await Promise.all([
        schoolLevelService.getAll({ page: 1, limit: 100 }),
        programService.getAll({ page: 1, limit: 100 }),
        gradeService.getAll({ page: 1, limit: 100 }),
      ]);
      setLevels(l.data);
      setPrograms(p.data);
      setGrades(g.data);
    } catch (error) {
      showError('Erro', getApiErrorMessage(error, 'Não foi possível carregar a estrutura de ensino.'));
    } finally {
      setLoaded(true);
    }
  }, [showError]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carregamento inicial dos dados
    load();
    curriculumTemplateService.list().then(setTemplates).catch(() => setTemplates([]));
  }, [load]);

  // Árvore nível → ciclos → classes (ordenadas)
  const tree = useMemo(() => {
    const byProgram = new Map<string, Grade[]>();
    for (const g of grades) {
      const list = byProgram.get(g.programUuid) ?? [];
      list.push(g);
      byProgram.set(g.programUuid, list);
    }
    for (const list of byProgram.values()) list.sort((a, b) => a.order - b.order);

    return levels.map((level) => ({
      level,
      programs: programs
        .filter((p) => p.schoolLevelUuid === level.uuid)
        .sort((a, b) => a.code.localeCompare(b.code, 'pt', { numeric: true }))
        .map((program) => ({ program, grades: byProgram.get(program.uuid) ?? [] })),
    }));
  }, [levels, programs, grades]);

  const singleLevel = levels.length === 1;
  const isEmpty = loaded && programs.length === 0;
  const template = templates[0];

  const closeEditor = () => setEditor(null);
  const afterSave = () => {
    setEditor(null);
    load();
  };

  const confirmRemoval = async () => {
    if (!removal) return;
    setRemoving(true);
    try {
      if (removal.kind === 'level') await schoolLevelService.remove(removal.uuid);
      if (removal.kind === 'program') await programService.remove(removal.uuid);
      if (removal.kind === 'grade') await gradeService.remove(removal.uuid);
      showSuccess('Removido', removal.name);
      setRemoval(null);
      await load();
    } catch (error) {
      showError('Não foi possível remover', getApiErrorMessage(error));
    } finally {
      setRemoving(false);
    }
  };

  const runImport = async () => {
    if (!importing) return;
    setImportBusy(true);
    try {
      const result = await curriculumTemplateService.import(importing.key);
      setImportResult(result);
      await load();
    } catch (error) {
      showError('Não foi possível importar', getApiErrorMessage(error));
    } finally {
      setImportBusy(false);
    }
  };

  const closeImport = () => {
    setImporting(null);
    setImportResult(null);
  };

  const totals = { levels: levels.length, programs: programs.length, grades: grades.length };

  return (
    <div className={styles.page}>
      {/* Cabeçalho */}
      <header className={styles.pageHeader}>
        <div className={styles.titleBlock}>
          <span className={styles.titleIcon}><Layers size={18} /></span>
          <div>
            <h1 className={styles.title}>Estrutura de ensino</h1>
            <p className={styles.subtitle}>
              Os ciclos ou cursos da escola e as classes de cada um.
            </p>
          </div>
        </div>
        <div className={styles.headerActions}>
          {template && canEdit && !isEmpty && (
            <Button variant="secondary" icon={<Download size={16} />} onClick={() => setImporting(template)}>
              Importar currículo oficial
            </Button>
          )}
          {canEdit && (
            <Button icon={<Plus size={16} />} onClick={() => setEditor({ kind: 'program', program: null, levelUuid: singleLevel ? levels[0].uuid : undefined })}>
              Novo ciclo
            </Button>
          )}
        </div>
      </header>

      {!loaded ? (
        <div className={styles.skeletonList}>
          {[0, 1, 2].map((i) => <div key={i} className={styles.skeleton} />)}
        </div>
      ) : isEmpty ? (
        /* Escola nova: importar o currículo oficial ou começar do zero */
        <div className={styles.onboarding}>
          {template && (
            <div className={`${styles.choice} ${styles.choiceFeatured}`}>
              <span className={styles.choiceBadge}><Sparkles size={13} /> Recomendado</span>
              <span className={styles.choiceIcon}><Library size={22} /></span>
              <h2 className={styles.choiceTitle}>Importar o currículo oficial</h2>
              <p className={styles.choiceText}>{template.name}. {template.description}</p>
              <ul className={styles.choiceStats}>
                <li><strong>{template.programs}</strong> ciclos</li>
                <li><strong>{template.grades}</strong> classes</li>
                <li><strong>{template.subjects}</strong> disciplinas</li>
              </ul>
              <p className={styles.choiceSource}>Fonte: {template.source}</p>
              {canEdit && (
                <Button icon={<Download size={16} />} onClick={() => setImporting(template)}>
                  Importar em 1 clique
                </Button>
              )}
            </div>
          )}
          <div className={styles.choice}>
            <span className={styles.choiceIcon}><Plus size={22} /></span>
            <h2 className={styles.choiceTitle}>Começar do zero</h2>
            <p className={styles.choiceText}>
              Crie os seus próprios ciclos ou cursos (ex.: 1º Ciclo, Curso de Contabilidade) e
              depois as classes de cada um.
            </p>
            {canEdit && (
              <Button variant="secondary" icon={<Plus size={16} />} onClick={() => setEditor({ kind: 'program', program: null })}>
                Criar o primeiro ciclo
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className={styles.summary}>
            <span><strong>{totals.programs}</strong> {totals.programs === 1 ? 'ciclo' : 'ciclos'}</span>
            <span className={styles.dot} />
            <span><strong>{totals.grades}</strong> {totals.grades === 1 ? 'classe' : 'classes'}</span>
            {totals.levels > 1 && (
              <>
                <span className={styles.dot} />
                <span><strong>{totals.levels}</strong> níveis de ensino</span>
              </>
            )}
            <Link href="/academic/grade-subjects" className={styles.summaryLink}>
              Ver plano curricular <ArrowRight size={14} />
            </Link>
          </div>

          {tree.map(({ level, programs: levelPrograms }) => (
            <section key={level.uuid} className={styles.levelSection}>
              <div className={styles.levelHeader}>
                <span className={styles.levelName}>
                  {level.name}
                  <span className={styles.code}>{level.code}</span>
                </span>
                {canEdit && (
                  <span className={styles.levelActions}>
                    <button type="button" className={styles.iconBtn} title="Editar nível" onClick={() => setEditor({ kind: 'level', level })}>
                      <Pencil size={14} />
                    </button>
                    {levelPrograms.length === 0 && (
                      <button type="button" className={`${styles.iconBtn} ${styles.danger}`} title="Remover nível" onClick={() => setRemoval({ kind: 'level', uuid: level.uuid, name: level.name })}>
                        <Trash2 size={14} />
                      </button>
                    )}
                    {!singleLevel && (
                      <button type="button" className={styles.textBtn} onClick={() => setEditor({ kind: 'program', program: null, levelUuid: level.uuid })}>
                        <Plus size={14} /> Ciclo
                      </button>
                    )}
                  </span>
                )}
              </div>

              <div className={styles.programGrid}>
                {levelPrograms.map(({ program, grades: programGrades }) => (
                  <article key={program.uuid} className={`${styles.program} ${!truthy(program.isActive) ? styles.inactive : ''}`}>
                    <div className={styles.programHead}>
                      <span className={styles.programIcon}><BookOpen size={16} /></span>
                      <div className={styles.programInfo}>
                        <h3 className={styles.programName}>
                          {program.name}
                          <span className={styles.code}>{program.code}</span>
                        </h3>
                        {program.description && <p className={styles.programDesc}>{program.description}</p>}
                      </div>
                      {canEdit && (
                        <div className={styles.programActions}>
                          <button type="button" className={styles.iconBtn} title="Editar ciclo" onClick={() => setEditor({ kind: 'program', program })}>
                            <Pencil size={14} />
                          </button>
                          <button type="button" className={`${styles.iconBtn} ${styles.danger}`} title="Remover ciclo" onClick={() => setRemoval({ kind: 'program', uuid: program.uuid, name: program.name })}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Classes como sequência: 7ª → 8ª → 9ª */}
                    <ol className={styles.gradeTrack}>
                      {programGrades.map((grade) => (
                        <li key={grade.uuid} className={styles.gradeStep}>
                          <button
                            type="button"
                            className={styles.gradeChip}
                            disabled={!canEditGrades}
                            onClick={() => setEditor({ kind: 'grade', grade })}
                            title={canEditGrades ? 'Editar classe' : grade.name}
                          >
                            <span className={styles.gradeOrder}>{grade.order}</span>
                            <span className={styles.gradeName}>{grade.name}</span>
                            {truthy(grade.isTerminal) && (
                              <span className={styles.terminal} title="Classe terminal (fim de ciclo)"><Flag size={11} /></span>
                            )}
                          </button>
                          {canEditGrades && (
                            <button
                              type="button"
                              className={styles.gradeRemove}
                              title="Remover classe"
                              onClick={() => setRemoval({ kind: 'grade', uuid: grade.uuid, name: grade.name })}
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </li>
                      ))}
                      {canEditGrades && (
                        <li className={styles.gradeStep}>
                          <button
                            type="button"
                            className={styles.addGrade}
                            onClick={() => setEditor({
                              kind: 'grade',
                              grade: null,
                              programUuid: program.uuid,
                              order: (programGrades[programGrades.length - 1]?.order ?? 0) + 1,
                            })}
                          >
                            <Plus size={14} /> Classe
                          </button>
                        </li>
                      )}
                    </ol>
                    {programGrades.length === 0 && (
                      <p className={styles.programEmpty}>
                        <GraduationCap size={14} /> Ainda sem classes. Adicione a primeira (ex.: 7ª Classe).
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </>
      )}

      {/* Formulários */}
      <Modal
        isOpen={!!editor}
        onClose={closeEditor}
        size="lg"
        title={
          editor?.kind === 'level' ? 'Editar nível de ensino'
            : editor?.kind === 'program' ? (editor.program ? 'Editar ciclo' : 'Novo ciclo')
              : editor?.kind === 'grade' ? (editor.grade ? 'Editar classe' : 'Nova classe') : ''
        }
      >
        {editor?.kind === 'level' && <SchoolLevelForm level={editor.level} onSuccess={afterSave} onCancel={closeEditor} />}
        {editor?.kind === 'program' && (
          <ProgramForm program={editor.program} defaultSchoolLevelUuid={editor.levelUuid} onSuccess={afterSave} onCancel={closeEditor} />
        )}
        {editor?.kind === 'grade' && (
          <GradeForm grade={editor.grade} defaultProgramUuid={editor.programUuid} defaultOrder={editor.order} onSuccess={afterSave} onCancel={closeEditor} />
        )}
      </Modal>

      {/* Importação do currículo oficial */}
      <Modal isOpen={!!importing} onClose={closeImport} size="md" title={importResult ? 'Currículo importado' : 'Importar currículo oficial'}>
        {importing && !importResult && (
          <div className={styles.importBody}>
            <div className={styles.importCard}>
              <span className={styles.choiceIcon}><Library size={20} /></span>
              <div>
                <strong>{importing.name}</strong>
                <p>{importing.description}</p>
                <p className={styles.choiceSource}>Fonte: {importing.source}</p>
              </div>
            </div>
            <ul className={styles.importList}>
              <li><CheckCircle2 size={15} /> {importing.programs} ciclos e {importing.grades} classes</li>
              <li><CheckCircle2 size={15} /> {importing.subjects} disciplinas</li>
              <li><CheckCircle2 size={15} /> Plano curricular com as cargas horárias semanais oficiais, no ano letivo ativo</li>
            </ul>
            <p className={styles.importNote}>
              Nada é duplicado: o que já existir (pelo código ou pelo nome) é reaproveitado. Pode ajustar tudo depois.
            </p>
            <div className={styles.importActions}>
              <Button variant="secondary" onClick={closeImport}>Cancelar</Button>
              <Button icon={<Download size={16} />} isLoading={importBusy} onClick={runImport}>Importar</Button>
            </div>
          </div>
        )}
        {importResult && (
          <div className={styles.importBody}>
            <div className={styles.resultGrid}>
              {([
                ['Ciclos', 'programs'],
                ['Classes', 'grades'],
                ['Disciplinas', 'subjects'],
                ['Plano curricular', 'gradeSubjects'],
              ] as const).map(([label, key]) => (
                <div key={key} className={styles.resultTile}>
                  <span className={styles.resultValue}>{importResult.created[key]}</span>
                  <span className={styles.resultLabel}>{label} criados</span>
                  {importResult.reused[key] > 0 && (
                    <span className={styles.resultReused}>{importResult.reused[key]} já existiam</span>
                  )}
                </div>
              ))}
            </div>
            {importResult.academicYear && (
              <p className={styles.importNote}>Plano curricular aplicado ao ano letivo {importResult.academicYear}.</p>
            )}
            {importResult.warnings.map((w) => (
              <p key={w} className={styles.warning}><AlertTriangle size={15} /> {w}</p>
            ))}
            <div className={styles.importActions}>
              <Button onClick={closeImport}>Concluir</Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!removal}
        onClose={() => setRemoval(null)}
        onConfirm={confirmRemoval}
        title={removal?.kind === 'grade' ? 'Remover classe' : removal?.kind === 'program' ? 'Remover ciclo' : 'Remover nível'}
        message={`Tem a certeza de que pretende remover "${removal?.name ?? ''}"? Se já tiver turmas ou matrículas associadas, a remoção será recusada.`}
        type="danger"
        confirmText="Remover"
        isLoading={removing}
      />
    </div>
  );
}
