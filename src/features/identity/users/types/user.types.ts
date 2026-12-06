// Utilizador da escola, tal como a API o devolve (GET /users)
export interface User {
  id: number;
  uuid: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  avatar: string | null;
  username: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface UserRoleSummary {
  uuid: string;
  name: string;
  description: string | null;
}

export interface CreateUserDTO {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone?: string;
  password: string;
}

export interface UpdateUserDTO {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone?: string;
}

export type UserType = 'staff' | 'teacher' | 'student';

export interface UserFilters {
  search?: string;
  isActive?: boolean;
  /** equipa da escola, professores ou alunos */
  type?: UserType;
  page?: number;
  limit?: number;
}

export interface UserListResult {
  data: User[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
