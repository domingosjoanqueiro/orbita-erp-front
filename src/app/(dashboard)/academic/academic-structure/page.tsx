'use client';

/*
 * Estrutura de ensino — as classes da escola.
 * Sem níveis nem ciclos: cada classe tem número, área opcional (ex.: CCS, MCN)
 * e as opções "tem exame" e "última classe".
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  FileCheck2,
  GraduationCap,
  Layers,
  Library,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  BookOpen,
} from 'lucide-react';
import { Button } from '@/shared/components/ui/Button/Button';
import { Modal } from '@/shared/components/ui/Modal/Modal';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '@/shared/contexts/ToastContext';
import { usePermission } from '@/shared/hooks/usePermission';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { gradeService } from '@/features/academic/grades/services/grade.service';
import { GradeForm } from '@/features/academic/grades/components/GradeForm';
import {
  curriculumTemplateService,
  type CurriculumImportResult,
  type CurriculumTemplate,
} from '@/features/academic/curriculum-templates/curriculum-template.service';
import type { Grade } from '@/features/academic/grades/types/grade.types';
import styles from './page.module.css';

export default function AcademicStructurePage() {
  const { showSuccess, showError } = useToast();
  const { hasAnyPermission } = usePermission();
  const canEdit = hasAnyPermission(['grades.create', 'grades.update']);

  const [grades, setGrades] = useState<Grade[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [templates, setTemplates] = useState<CurriculumTemplate[]>([]);
  const [editor, setEditor] = useState<{ grade: Grade | null; order?: number } | null>(null);
  const [removal, setRemoval] = useState<Grade | null>(null);
  const [removing, setRemoving] = useState(false);
  const [importing, setImporting] = useState<CurriculumTemplate | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importResult, setImportResult] = useState<CurriculumImportResult | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await gradeService.getAll({ page: 1, limit: 200 });
      setGrades(response.data ?? []);
    } catch (error) {
      showError('Erro', getApiErrorMessage(error, 'Não foi possível carregar as classes.'));
    } finally {
      setLoaded(true);
    }
  }, [showError]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial
    load();
    curriculumTemplateService.list().then(setTemplates).catch(() => setTemplates([]));
  }, [load]);

  // Classes agrupadas pelo número (ex.: 11ª CCS e 11ª MCN na mesma linha)
  const rows = useMemo(() => {
    const byOrder = new Map<number, Grade[]>();
    for (const g of [...grades].sort((a, b) => a.order - b.order || (a.track ?? '').localeCompare(b.track ?? ''))) {
      byOrder.set(g.order, [...(byOrder.get(g.order) ?? []), g]);
    }
    return [...byOrder.entries()];
  }, [grades]);

  const template = templates[0];
  const isEmpty = loaded && grades.length === 0;
  const nextOrder = grades.length ? Math.max(...grades.map((g) => g.order)) + 1 : undefined;
  const withExam = grades.filter((g) => g.hasExam).length;
  const tracks = [...new Set(grades.map((g) => g.track).filter(Boolean))];

  const confirmRemoval = async () => {
    if (!removal) return;
    setRemoving(true);
    try {
      await gradeService.remove(removal.uuid);
      showSuccess('Classe removida', removal.name);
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

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div className={styles.titleBlock}>
          <span className={styles.titleIcon}><Layers size={18} /></span>
          <div>
            <h1 className={styles.title}>Estrutura de ensino</h1>
            <p className={styles.subtitle}>As classes da escola, com a área (quando existe) e as que têm exame.</p>
          </div>
        </div>
        <div className={styles.headerActions}>
          {template && canEdit && !isEmpty && (
            <Button variant="secondary" icon={<Download size={16} />} onClick={() => setImporting(template)}>
              Importar currículo oficial
            </Button>
          )}
          {canEdit && !isEmpty && (
            <Button icon={<Plus size={16} />} onClick={() => setEditor({ grade: null, order: nextOrder })}>
              Nova classe
            </Button>
          )}
        </div>
      </header>

      {!loaded ? (
        <div className={styles.skeletonList}>
          {[0, 1, 2].map((i) => <div key={i} className={styles.skeleton} />)}
        </div>
      ) : isEmpty ? (
        <div className={styles.onboarding}>
          {template && (
            <div className={`${styles.choice} ${styles.choiceFeatured}`}>
              <span className={styles.choiceBadge}><Sparkles size={13} /> Recomendado</span>
              <span className={styles.choiceIcon}><Library size={22} /></span>
              <h2 className={styles.choiceTitle}>Importar o currículo oficial</h2>
              <p className={styles.choiceText}>{template.name}. {template.description}</p>
              <ul className={styles.choiceStats}>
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
            <p className={styles.choiceText}>Crie as classes que a escola tem (ex.: 8ª, 9ª, 10ª Classe).</p>
            {canEdit && (
              <Button variant="secondary" icon={<Plus size={16} />} onClick={() => setEditor({ grade: null, order: 1 })}>
                Criar a primeira classe
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className={styles.summary}>
            <span><strong>{grades.length}</strong> {grades.length === 1 ? 'classe' : 'classes'}</span>
            {tracks.length > 0 && (
              <>
                <span className={styles.dot} />
                <span><strong>{tracks.length}</strong> {tracks.length === 1 ? 'área' : 'áreas'} ({tracks.join(', ')})</span>
              </>
            )}
            <span className={styles.dot} />
            <span><strong>{withExam}</strong> com exame</span>
            <Link href="/academic/grade-subjects" className={styles.summaryLink}>
              <BookOpen size={14} /> Disciplinas por classe
            </Link>
          </div>

          <div className={styles.classList}>
            {rows.map(([order, items]) => (
              <div key={order} className={styles.classRow}>
                <span className={styles.classNumber}>{order}ª</span>
                <div className={styles.classCards}>
                  {items.map((g) => (
                    <div key={g.uuid} className={`${styles.classCard} ${!g.isActive ? styles.classInactive : ''}`}>
                      <span className={styles.classIcon}><GraduationCap size={16} /></span>
                      <div className={styles.classInfo}>
                        <strong>{g.name}</strong>
                        <div className={styles.classTags}>
                          <span className={styles.tagCode}>{g.code}</span>
                          {g.track && <span className={styles.tagTrack}>{g.track}</span>}
                          {g.hasExam && <span className={styles.tagExam}><FileCheck2 size={11} /> Exame</span>}
                          {g.isTerminal && <span className={styles.tagFinal}><Award size={11} /> Última</span>}
                          {!g.isActive && <span className={styles.tagOff}>Inativa</span>}
                        </div>
                      </div>
                      {canEdit && (
                        <div className={styles.classActions}>
                          <button type="button" className={styles.iconBtn} onClick={() => setEditor({ grade: g })} aria-label={`Editar ${g.name}`} title="Editar">
                            <Pencil size={14} />
                          </button>
                          <button type="button" className={`${styles.iconBtn} ${styles.iconDanger}`} onClick={() => setRemoval(g)} aria-label={`Remover ${g.name}`} title="Remover">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Criar / editar classe */}
      <Modal
        isOpen={!!editor}
        onClose={() => setEditor(null)}
        title={editor?.grade ? `Editar ${editor.grade.name}` : 'Nova classe'}
        size="md"
      >
        {editor && (
          <GradeForm
            key={editor.grade?.uuid ?? 'new'}
            grade={editor.grade}
            defaultOrder={editor.order}
            onCancel={() => setEditor(null)}
            onSuccess={() => {
              setEditor(null);
              load();
            }}
          />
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
              <li><CheckCircle2 size={15} /> {importing.grades} classes (com as áreas CCS e MCN no 2º ciclo)</li>
              <li><CheckCircle2 size={15} /> {importing.subjects} disciplinas</li>
              <li><CheckCircle2 size={15} /> Plano curricular com as cargas horárias semanais oficiais, no ano letivo ativo</li>
              <li><CheckCircle2 size={15} /> 9ª e 12ª classes marcadas com exame</li>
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
        title="Remover classe"
        message={`Tem a certeza de que pretende remover "${removal?.name ?? ''}"? Se já tiver turmas ou matrículas associadas, a remoção será recusada.`}
        type="danger"
        confirmText="Remover"
        isLoading={removing}
      />
    </div>
  );
}
