import { ApiService } from '@/shared/services/api/api.service';
import { extractApiData } from '@/shared/utils/api.utils';

export type AcademicPeriodKey = 'FIRST' | 'SECOND' | 'THIRD' | 'FOURTH';
export type AssessmentWorkflow = 'DIRECT' | 'SUBMISSION' | 'VALIDATION';
export type PublishMode = 'MANUAL' | 'AUTOMATIC';

export interface SchoolAcademicSettings {
  configured: boolean;
  periods: { academicPeriod: AcademicPeriodKey; displayName: string }[];
  assessmentWorkflow: AssessmentWorkflow;
  publishMode: PublishMode;
  allowStudentViewBeforePublication: boolean;
  allowTeacherEditAfterSubmission: boolean;
  // peso do exame na classificação final (0–100)
  examWeight: number;
}

// Definições de avaliação da escola (uma por escola)
class AcademicSettingsService extends ApiService {
  private basePath = '/academic-settings';

  constructor() {
    super('company');
  }

  async load(): Promise<SchoolAcademicSettings> {
    return extractApiData<SchoolAcademicSettings>(await this.get<unknown>(this.basePath));
  }

  async save(data: Omit<SchoolAcademicSettings, 'configured'>): Promise<SchoolAcademicSettings> {
    return extractApiData<SchoolAcademicSettings>(await this.put<unknown>(this.basePath, data));
  }
}

export const academicSettingsService = new AcademicSettingsService();
