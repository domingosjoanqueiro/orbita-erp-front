export interface Grade {
  id: number;
  uuid: string;
  companyId: number;
  name: string;
  code: string;
  // área/curso opcional (ex.: CCS, MCN)
  track: string | null;
  order: number;
  isTerminal: boolean;
  // "esta classe tem exame"
  hasExam: boolean;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface CreateGradeRequest {
  name: string;
  code: string;
  track?: string | null;
  hasExam?: boolean;
  order: number;
  isTerminal?: boolean;
  description?: string;
  isActive?: boolean;
}

export interface UpdateGradeRequest {
  name?: string;
  code?: string;
  track?: string | null;
  hasExam?: boolean;
  order?: number;
  isTerminal?: boolean;
  description?: string;
  isActive?: boolean;
}

export interface GradeFilters {
  search?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}