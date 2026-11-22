'use client';

/*
 * Nome completo num só campo.
 * Divide automaticamente: primeira palavra = nome, última = apelido,
 * as do meio = segundo nome. (A API continua a guardar as três partes.)
 */

import React, { useState } from 'react';
import { User } from 'lucide-react';
import { Input } from '@/shared/components/ui/Input/Input';
import styles from './FullNameInput.module.css';

export interface NameParts {
  firstName: string;
  middleName: string;
  lastName: string;
}

export function splitFullName(value: string): NameParts {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { firstName: '', middleName: '', lastName: '' };
  if (words.length === 1) return { firstName: words[0], middleName: '', lastName: '' };
  return {
    firstName: words[0],
    middleName: words.slice(1, -1).join(' '),
    lastName: words[words.length - 1],
  };
}

export function joinName(parts: Partial<NameParts>): string {
  return [parts.firstName, parts.middleName, parts.lastName].map((p) => (p ?? '').trim()).filter(Boolean).join(' ');
}

interface FullNameInputProps {
  value: Partial<NameParts>;
  onChange: (parts: NameParts) => void;
  error?: string;
  disabled?: boolean;
  label?: string;
  placeholder?: string;
}

export const FullNameInput: React.FC<FullNameInputProps> = ({
  value,
  onChange,
  error,
  disabled,
  label = 'Nome completo *',
  placeholder = 'Ex.: João Carlos Silva',
}) => {
  // O texto escrito mantém-se tal como o utilizador o escreve (espaços incluídos)
  const [text, setText] = useState(() => joinName(value));
  const parts = splitFullName(text);
  const hint = parts.firstName && !parts.lastName ? 'Escreva também o apelido (ex.: João Silva).' : undefined;

  return (
    <div className={styles.wrapper}>
      <Input
        label={label}
        placeholder={placeholder}
        leftIcon={<User size={16} />}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(splitFullName(e.target.value));
        }}
        error={error}
        fullWidth
        disabled={disabled}
        autoComplete="name"
      />
      {!error && (hint ? (
        <p className={styles.hint}>{hint}</p>
      ) : parts.lastName ? (
        <p className={styles.preview}>
          Nome: <strong>{parts.firstName}</strong>
          {parts.middleName && <> · Segundo nome: <strong>{parts.middleName}</strong></>}
          {' '}· Apelido: <strong>{parts.lastName}</strong>
        </p>
      ) : null)}
    </div>
  );
};
