export type Role = 'admin' | 'engineer';

export interface User {
  id: string;
  username: string;
  name: string;
  role: Role;
  active: boolean;
  created_at?: string;
  last_login?: string | null;
  must_change_password?: boolean;
  locked?: boolean;
  /** only in the answer to create / reset: the generated password, shown once */
  temp_password?: string;
}

export type { Paged } from '@/types';

export interface UserQuery {
  page?: number;
  page_size?: number;
  search?: string;
  role?: Role | '';
  sort?: 'username' | 'name' | 'role' | 'created_at' | 'last_login';
  order?: 'asc' | 'desc';
}

export interface UserInput {
  username?: string;
  password?: string;
  name?: string;
  role?: Role;
  active?: boolean;
  reset_password?: boolean;
}
