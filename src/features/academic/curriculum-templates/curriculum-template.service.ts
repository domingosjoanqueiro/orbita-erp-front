import { ApiService } from '@/shared/services/api/api.service';
import { extractApiData } from '@/shared/utils/api.utils';

export interface CurriculumTemplate {
  key: string;
  name: string;
  description: string;
  source: string;
  programs: number;
  grades: number;
  subjects: number;
}

type Counts = Record<'levels' | 'programs' | 'grades' | 'subjects' | 'gradeSubjects', number>;

export interface CurriculumImportResult {
  template: string;
  created: Counts;
  reused: Counts;
  academicYear: string | null;
  warnings: string[];
}

// Currículos oficiais prontos a importar (ex.: Ensino Secundário Geral de Moçambique)
class CurriculumTemplateService extends ApiService {
  private basePath = '/curriculum-templates';

  constructor() {
    super('company');
  }

  async list(): Promise<CurriculumTemplate[]> {
    const response = await this.get<unknown>(this.basePath);
    return extractApiData<CurriculumTemplate[]>(response) ?? [];
  }

  async import(key: string): Promise<CurriculumImportResult> {
    const response = await this.post<unknown>(`${this.basePath}/${key}/import`);
    return extractApiData<CurriculumImportResult>(response);
  }
}

export const curriculumTemplateService = new CurriculumTemplateService();
