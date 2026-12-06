import { ApiService } from '@/shared/services/api/api.service';
import { extractApiData, extractApiList } from '@/shared/utils/api.utils';
import type {
  CreateUserDTO,
  UpdateUserDTO,
  User,
  UserFilters, UserType,
  UserListResult,
  UserRoleSummary,
} from '../types/user.types';

// A API devolve booleanos do MySQL como 0/1
const normalizeUser = (user: User): User => ({ ...user, isActive: Boolean(Number(user.isActive)) });

class UserService extends ApiService {
  private basePath = '/users';

  constructor() {
    super('company');
  }

  async getAll(filters?: UserFilters): Promise<UserListResult> {
    const response = await this.get<unknown>(this.basePath, { params: filters });
    const extracted = extractApiList<User>(response);
    return {
      data: extracted.data.map(normalizeUser),
      total: extracted.total,
      page: extracted.page || filters?.page || 1,
      limit: extracted.limit || filters?.limit || 10,
      totalPages: extracted.totalPages || 1,
    };
  }

  // Quantos utilizadores há em cada separador
  async counts(): Promise<Record<UserType, number>> {
    const response = await this.get<unknown>(`${this.basePath}/counts`);
    return extractApiData<Record<UserType, number>>(response);
  }

  async create(data: CreateUserDTO): Promise<User> {
    const response = await this.post<unknown>(this.basePath, data);
    return normalizeUser(extractApiData<User>(response));
  }

  async update(uuid: string, data: UpdateUserDTO): Promise<User> {
    const response = await this.patch<unknown>(`${this.basePath}/${uuid}`, data);
    return normalizeUser(extractApiData<User>(response));
  }

  async toggleStatus(uuid: string, isActive: boolean): Promise<void> {
    await this.patch(`${this.basePath}/${uuid}/status`, { isActive });
  }

  async remove(uuid: string): Promise<void> {
    await this.delete(`${this.basePath}/${uuid}`);
  }

  async getRoles(uuid: string): Promise<UserRoleSummary[]> {
    const response = await this.get<unknown>(`${this.basePath}/${uuid}/roles`);
    return extractApiData<{ roles?: UserRoleSummary[] }>(response)?.roles ?? [];
  }

  async syncRoles(uuid: string, roleUuids: string[]): Promise<void> {
    await this.put(`${this.basePath}/${uuid}/roles`, { roles: roleUuids });
  }
}

export const userService = new UserService();
