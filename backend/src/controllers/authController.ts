import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserModel, CreateUserDTO, LoginDTO } from '../models/user';

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key_change_this_in_production';
const SALT_ROUNDS = 10;

export class AuthController {
  // 用户注册
  static async register(req: Request, res: Response) {
    try {
      const { username, email, password, role }: CreateUserDTO = req.body;

      // 验证必填字段
      if (!username || !email || !password || !role) {
        return res.status(400).json({
          success: false,
          message: '所有字段都是必填的'
        });
      }

      // 验证角色
      if (!['merchant', 'admin'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: '角色必须是 merchant 或 admin'
        });
      }

      // 检查用户名是否存在
      if (await UserModel.usernameExists(username)) {
        return res.status(400).json({
          success: false,
          message: '用户名已存在'
        });
      }

      // 检查邮箱是否存在
      if (await UserModel.emailExists(email)) {
        return res.status(400).json({
          success: false,
          message: '邮箱已存在'
        });
      }

      // 验证密码长度
      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: '密码至少需要6个字符'
        });
      }

      // 哈希密码
      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

      // 创建用户
      const user = await UserModel.create({
        username,
        email,
        password: passwordHash,
        role
      });

      // 移除密码哈希
      const { password_hash, ...userWithoutPassword } = user;

      res.status(201).json({
        success: true,
        message: '注册成功',
        data: userWithoutPassword
      });

    } catch (error) {
      console.error('注册错误:', error);
      res.status(500).json({
        success: false,
        message: '服务器内部错误'
      });
    }
  }

  // 用户登录
  static async login(req: Request, res: Response) {
    try {
      const { username, password }: LoginDTO = req.body;

      // 验证必填字段
      if (!username || !password) {
        return res.status(400).json({
          success: false,
          message: '用户名和密码是必填的'
        });
      }

      // 查找用户
      const user = await UserModel.findByUsernameOrEmail(username);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: '用户名或密码错误'
        });
      }

      // 验证密码
      const isPasswordValid = await bcrypt.compare(password, user.password_hash);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: '用户名或密码错误'
        });
      }

      // 生成 JWT token
      const token = jwt.sign(
        {
          id: user.id,
          username: user.username,
          role: user.role
        },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      // 移除密码哈希
      const { password_hash, ...userWithoutPassword } = user;

      res.status(200).json({
        success: true,
        message: '登录成功',
        data: {
          token,
          user: userWithoutPassword
        }
      });

    } catch (error) {
      console.error('登录错误:', error);
      res.status(500).json({
        success: false,
        message: '服务器内部错误'
      });
    }
  }

  // 获取当前用户信息
  static async getCurrentUser(req: Request, res: Response) {
    try {
      // 从 JWT 中间件获取用户ID
      const userId = (req as any).user?.id;
      
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: '未授权'
        });
      }

      const user = await UserModel.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }

      // 移除密码哈希
      const { password_hash, ...userWithoutPassword } = user;

      res.status(200).json({
        success: true,
        data: userWithoutPassword
      });

    } catch (error) {
      console.error('获取用户错误:', error);
      res.status(500).json({
        success: false,
        message: '服务器内部错误'
      });
    }
  }
}