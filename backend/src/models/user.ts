import pool from '../config/db';

export interface User {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  role: 'merchant' | 'admin';
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserDTO {
  username: string;
  email: string;
  password: string;
  role: 'merchant' | 'admin';
}

export interface LoginDTO {
  username: string;
  password: string;
}

export class UserModel {
  // 创建用户
  static async create(userData: CreateUserDTO): Promise<User> {
    const { username, email, password, role } = userData;
    const query = `
      INSERT INTO users (username, email, password_hash, role)
      VALUES (?, ?, ?, ?)
    `;
    
    const [result] = await pool.execute(query, [username, email, password, role]);
    const insertId = (result as any).insertId;
    
    const user = await this.findById(insertId);
    if (!user) {
      throw new Error('创建用户后无法找到用户');
    }
    return user;
  }

  // 根据ID查找用户
  static async findById(id: number): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE id = ?';
    const [rows] = await pool.execute(query, [id]);
    const users = rows as User[];
    
    return users.length > 0 ? users[0] : null;
  }

  // 根据用户名或邮箱查找用户
  static async findByUsernameOrEmail(identifier: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE username = ? OR email = ?';
    const [rows] = await pool.execute(query, [identifier, identifier]);
    const users = rows as User[];
    
    return users.length > 0 ? users[0] : null;
  }

  // 检查用户名是否存在
  static async usernameExists(username: string): Promise<boolean> {
    const query = 'SELECT COUNT(*) as count FROM users WHERE username = ?';
    const [rows] = await pool.execute(query, [username]);
    const result = rows as any[];
    
    return result[0].count > 0;
  }

  // 检查邮箱是否存在
  static async emailExists(email: string): Promise<boolean> {
    const query = 'SELECT COUNT(*) as count FROM users WHERE email = ?';
    const [rows] = await pool.execute(query, [email]);
    const result = rows as any[];
    
    return result[0].count > 0;
  }

  // 获取所有用户（可选，用于测试）
  static async findAll(): Promise<User[]> {
    const query = 'SELECT * FROM users ORDER BY id DESC';
    const [rows] = await pool.execute(query);
    return rows as User[];
  }
}