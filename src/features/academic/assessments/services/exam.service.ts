import { ApiService } from '@/shared/services/api/api.service';
import { extractApiData } from '@/shared/utils/api.utils';

export interface ExamStudentRow {
  studentUuid: string;
  studentNumber: string;
  studentName: string;
  periodScores: Record<string, number | null>;
  annualAverage: number | null;
  examScore: number | null;
  finalScore: number | null;
  isApproved: boolean | null;
}

export interface ExamSheet {
  teacherAssignment: {
    uuid: string;
    className: string;
    gradeName: string;
    subjectName: string;
    teacherName: string;
    academicYearName: string;
    hasExam: boolean;
  };
  examWeight: number;
  scale: number;
  passingScore: number;
  periods: { academicPeriod: string; displayName: string }[];
  students: ExamStudentRow[];
}

// Notas de exame por turma e disciplina (classes com exame)
class ExamService extends ApiService {
  private basePath = '/exam-scores';

  constructor() {
    super('company');
  }

  async load(teacherAssignmentUuid: string): Promise<ExamSheet> {
    return extractApiData<ExamSheet>(await this.get<unknown>(this.basePath, { params: { teacherAssignmentUuid } }));
  }

  async save(teacherAssignmentUuid: string, scores: { studentUuid: string; score: number | null }[]): Promise<ExamSheet> {
    return extractApiData<ExamSheet>(await this.put<unknown>(this.basePath, { teacherAssignmentUuid, scores }));
  }
}

export const examService = new ExamService();
