// src/shared/types/permission.types.ts

// Permissão tal como a API a devolve (o código identifica-a, ex.: students.read)
export interface Permission {
  id: string;
  uuid?: string;
  name: string;
  code: string;
  module: string;
  description?: string;
  resource?: string;
  action?: 'create' | 'read' | 'update' | 'delete' | 'manage';
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PermissionFilters {
  search?: string;
  module?: string;
  resource?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}