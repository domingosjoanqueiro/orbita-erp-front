'use client';

import React, { useEffect, useState } from 'react';
import { BookOpen, Hash, Layers, X, CheckCircle, Plus } from 'lucide-react';
import { Input } from '@/shared/components/ui/Input/Input';
import { Select } from '@/shared/components/ui/Select/Select';
import { Textarea } from '@/shared/components/ui/Textarea/Textarea';
import { Button } from '@/shared/components/ui/Button/Button';
import { useToast } from '@/shared/contexts/ToastContext';
import { getApiErrorMessage } from '@/shared/utils/api.utils';
import { schoolLevelService } from '@/features/academic/school-levels/services/school-level.service';
import { programService } from '../services/program.service';
import type { Program } from '../types/program.types';
import styles from './ProgramForm.module.css';

interface ProgramFormProps {
  program?: Program | null;
  // Nível já escolhido (ex.: ao criar a partir da árvore da estrutura de ensino)
  defaultSchoolLevelUuid?: string;
  onSuccess: () => void;
  onCancel: () => void;
}

interface LevelOption {
  uuid: string;
  name: string;
  code: string;
}

// Tipos de ensino mais comuns, para criar o nível sem sair do formulário
const LEVEL_PRESETS = [
  { name: 'Ensino Secundário Geral', code: 'ESG' },
  { name: 'Ensino Primário', code: 'EP' },
  { name: 'Ensino Técnico-Profissional', code: 'ETP' },
  { name: 'Ensino Superior', code: 'ESUP' },
];

const NEW_LEVEL = '__new__';

/*
 * Ciclo ou curso (na API: "programa"). O nível de ensino é só um campo:
 * se a escola ainda não tem nenhum, é criado aqui mesmo.
 */
export const ProgramForm: React.FC<ProgramFormProps> = ({
  program,
  defaultSchoolLevelUuid,
  onSuccess,
  onCancel,
}) => {
  const isEditing = !!program;
  const { showSuccess, showError } = useToast();

  const [levels, setLevels] = useState<LevelOption[]>([]);
  const [loadingLevels, setLoadingLevels] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [name, setName] = useState(program?.name ?? '');
  const [code, setCode] = useState(program?.code ?? '');
  const [description, setDescription] = useState(program?.description ?? '');
  const [levelUuid, setLevelUuid] = useState(
    program?.schoolLevel?.uuid || program?.schoolLevelUuid || defaultSchoolLevelUuid || ''
  );
  const [changingLevel, setChangingLevel] = useState(false);
  const [newLevelName, setNewLevelName] = useState(LEVEL_PRESETS[0].name);
  const [newLevelCode, setNewLevelCode] = useState(LEVEL_PRESETS[0].code);
  const [errors, setErrors] = useState<{ name?: string; code?: string; level?: string }>({});

  useEffect(() => {
    let cancelled = false;
    programService
      .getSchoolLevels()
      .then((list) => {
        if (cancelled) return;
        setLevels(list);
        // Escola com um único nível: fica escolhido sem perguntar
        setLevelUuid((current) => current || (list.length === 1 ? list[0].uuid : list.length === 0 ? NEW_LEVEL : ''));
      })
      .catch((error) => showError('Erro', getApiErrorMessage(error, 'Não foi possível carregar os níveis de ensino.')))
      .finally(() => !cancelled && setLoadingLevels(false));
    return () => {
      cancelled = true;
    };
  }, [showError]);

  const creatingLevel = levelUuid === NEW_LEVEL;
  const currentLevel = levels.find((l) => l.uuid === levelUuid);
  // Com um só nível (e sem pedido de mudança) mostra-se apenas um resumo
  const compactLevel = !changingLevel && !creatingLevel && levels.length === 1 && !!currentLevel;

  const validate = () => {
    const next: typeof errors = {};
    if (name.trim().length < 3) next.name = 'Indique um nome com pelo menos 3 caracteres.';
    if (code.trim().length < 2) next.code = 'Indique um código com pelo menos 2 caracteres.';
    if (!levelUuid) next.level = 'Escolha o nível de ensino.';
    if (creatingLevel && (newLevelName.trim().length < 3 || newLevelCode.trim().length < 2)) {
      next.level = 'Indique o nome e o código do novo nível.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  // Cria o nível (se for o caso) e devolve o uuid a usar
  const resolveLevelUuid = async (): Promise<string> => {
    if (!creatingLevel) return levelUuid;
    await schoolLevelService.create({ name: newLevelName.trim(), code: newLevelCode.trim().toUpperCase() });
    const list = await programService.getSchoolLevels();
    const created = list.find((l) => l.code === newLevelCode.trim().toUpperCase());
    if (!created) throw new Error('O nível foi criado mas não foi encontrado.');
    setLevels(list);
    return created.uuid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        code: code.trim(),
        schoolLevelUuid: await resolveLevelUuid(),
        description: description.trim() || undefined,
      };
      if (isEditing && program) {
        await programService.update(program.uuid, payload);
        showSuccess('Ciclo atualizado', payload.name);
      } else {
        await programService.create(payload);
        showSuccess('Ciclo criado', payload.name);
      }
      onSuccess();
    } catch (error) {
      showError('Erro', getApiErrorMessage(error, 'Não foi possível guardar o ciclo.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const levelOptions = [
    ...levels.map((l) => ({ value: l.uuid, label: `${l.name} (${l.code})` })),
    { value: NEW_LEVEL, label: '+ Novo nível de ensino…' },
  ];

  return (
    <form onSubmit={handleSubmit} className={styles.form} noValidate>
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>
          <BookOpen size={16} />
          Ciclo ou curso
        </h4>
        <div className={styles.fields}>
          <div className={styles.field}>
            <Input
              label="Nome"
              placeholder="Ex.: 1º Ciclo, Curso de Contabilidade"
              leftIcon={<BookOpen size={16} />}
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              fullWidth
            />
          </div>
          <div className={styles.field}>
            <Input
              label="Código"
              placeholder="Ex.: ES1"
              leftIcon={<Hash size={16} />}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              error={errors.code}
              fullWidth
            />
          </div>
          <div className={styles.field}>
            <Textarea
              label="Descrição"
              placeholder="Opcional"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              fullWidth
              rows={2}
            />
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>
          <Layers size={16} />
          Nível de ensino
        </h4>

        {loadingLevels ? (
          <p className={styles.levelHint}>A carregar…</p>
        ) : compactLevel ? (
          <p className={styles.levelHint}>
            <strong>{currentLevel!.name}</strong>
            <button type="button" className={styles.linkButton} onClick={() => setChangingLevel(true)}>
              Alterar
            </button>
          </p>
        ) : (
          <div className={styles.fields}>
            {levels.length > 0 && (
              <div className={styles.field}>
                <Select
                  label="Nível"
                  options={levelOptions}
                  placeholder="Escolha o nível"
                  value={levelUuid}
                  onChange={(e) => setLevelUuid(e.target.value)}
                  error={!creatingLevel ? errors.level : undefined}
                  fullWidth
                />
              </div>
            )}
            {creatingLevel && (
              <>
                <div className={styles.presets}>
                  {LEVEL_PRESETS.map((preset) => (
                    <button
                      key={preset.code}
                      type="button"
                      className={`${styles.preset} ${newLevelCode === preset.code ? styles.presetActive : ''}`}
                      onClick={() => {
                        setNewLevelName(preset.name);
                        setNewLevelCode(preset.code);
                      }}
                    >
                      {newLevelCode === preset.code ? <CheckCircle size={14} /> : <Plus size={14} />}
                      {preset.name}
                    </button>
                  ))}
                </div>
                <div className={styles.field}>
                  <Input
                    label="Nome do nível"
                    value={newLevelName}
                    onChange={(e) => setNewLevelName(e.target.value)}
                    error={errors.level}
                    fullWidth
                  />
                </div>
                <div className={styles.field}>
                  <Input
                    label="Código do nível"
                    value={newLevelCode}
                    onChange={(e) => setNewLevelCode(e.target.value)}
                    fullWidth
                  />
                </div>
                <p className={styles.levelHint}>O nível é criado automaticamente ao guardar.</p>
              </>
            )}
          </div>
        )}
      </div>

      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={onCancel} icon={<X size={18} />}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={isSubmitting} icon={<CheckCircle size={18} />}>
          {isEditing ? 'Guardar' : 'Criar ciclo'}
        </Button>
      </div>
    </form>
  );
};
