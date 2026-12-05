/*
 * Nome curto de uma classe para listas e seletores.
 *   "10ª Classe (GA)" + área "GRUPO A"  →  "10ª Classe – Grupo A"
 *   "12ª Classe (MCN)" + área "MCN"     →  "12ª Classe – MCN"
 *   "8ª Classe" sem área                →  "8ª Classe"
 */

interface GradeLike {
  name: string;
  track?: string | null;
  order?: number | null;
}

// Siglas curtas (CCS, MCN, GB) ficam em maiúsculas; nomes ("GRUPO A") ficam "Grupo A"
function prettyTrack(track: string): string {
  const t = track.trim();
  if (!t.includes(' ') && t.length <= 4) return t.toUpperCase();
  return t
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w.length <= 1 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

export function gradeLabel(grade: GradeLike): string {
  // tira o sufixo entre parêntesis (ex.: "(GA)", "(CCS)") — a área vem a seguir
  const base = grade.name.replace(/\s*\([^)]*\)\s*$/, '').trim() || grade.name;
  return grade.track ? `${base} – ${prettyTrack(grade.track)}` : base;
}

// Ordena pelo número da classe e depois pela área
export function compareGrades(a: GradeLike, b: GradeLike): number {
  return (a.order ?? 0) - (b.order ?? 0) || (a.track ?? '').localeCompare(b.track ?? '') || a.name.localeCompare(b.name);
}
