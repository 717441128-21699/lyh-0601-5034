import { query, queryOne } from '../db/connection';
import { User } from '../../shared/types';

interface UserDb {
  id: number;
  username: string;
  password_hash: string;
  name: string;
  role: string;
  department_id?: number;
  email?: string;
  phone?: string;
  created_at: string;
}

export function findUserByUsername(username: string): (User & { passwordHash: string }) | null {
  const user = queryOne<UserDb>(
    'SELECT * FROM users WHERE username = ?',
    [username]
  );
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    passwordHash: user.password_hash,
    name: user.name,
    role: user.role as User['role'],
    departmentId: user.department_id,
    email: user.email,
    phone: user.phone,
    createdAt: user.created_at,
  };
}

export function findUserById(id: number): User | null {
  const user = queryOne<UserDb>(
    'SELECT u.*, d.name as department FROM users u LEFT JOIN departments d ON u.department_id = d.id WHERE u.id = ?',
    [id]
  );
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role as User['role'],
    departmentId: user.department_id,
    department: (user as unknown as { department: string }).department,
    email: user.email,
    phone: user.phone,
    createdAt: user.created_at,
  };
}

export function listUsers(): User[] {
  const users = query<UserDb & { department: string }>(
    `SELECT u.*, d.name as department 
     FROM users u 
     LEFT JOIN departments d ON u.department_id = d.id
     ORDER BY u.id`
  );
  return users.map(user => ({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role as User['role'],
    departmentId: user.department_id,
    department: user.department,
    email: user.email,
    phone: user.phone,
    createdAt: user.created_at,
  }));
}
