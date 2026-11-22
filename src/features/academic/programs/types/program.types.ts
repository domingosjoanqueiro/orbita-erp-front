export interface Program {
    id: number;
    uuid: string;
    companyId: number;

    schoolLevelId: number;

    schoolLevelUuid: string;

    schoolLevel?: {
        id: number;
        uuid: string;
        name: string;
        code: string;
    };

    name: string;
    code: string;
    description?: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
    deletedAt?: string;
}

export interface CreateProgramRequest {
  name: string;
  code: string;
  schoolLevelUuid: string; // a API identifica o nível pelo uuid
  description?: string;
  isActive?: boolean;
}

export interface UpdateProgramRequest {
  name?: string;
  code?: string;
  schoolLevelUuid?: string;
  description?: string;
  isActive?: boolean;
}

export interface ProgramFilters {
  search?: string;
  schoolLevelUuid?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}