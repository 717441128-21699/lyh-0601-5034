import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { findUserByUsername, listUsers } from '../daos/auth.dao';
import { addLog } from '../daos/log.dao';
import { generateToken, authMiddleware, getClientIp, AuthRequest } from '../middleware/auth';
import { LoginResponse, ApiResponse } from '../../shared/types';

const router = Router();

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ success: false, error: '用户名和密码不能为空' });
      return;
    }

    const userWithPwd = findUserByUsername(username);
    if (!userWithPwd) {
      addLog({
        action: '登录失败',
        resourceType: 'auth',
        details: `用户名不存在: ${username}`,
        ip: getClientIp(req),
      });
      res.status(401).json({ success: false, error: '用户名或密码错误' });
      return;
    }

    const isValid = await bcrypt.compare(password, userWithPwd.passwordHash);
    if (!isValid) {
      addLog({
        userId: userWithPwd.id,
        action: '登录失败',
        resourceType: 'auth',
        details: '密码错误',
        ip: getClientIp(req),
      });
      res.status(401).json({ success: false, error: '用户名或密码错误' });
      return;
    }

    const token = generateToken(userWithPwd.id);
    const { passwordHash, ...user } = userWithPwd;

    addLog({
      userId: user.id,
      action: '用户登录',
      resourceType: 'auth',
      ip: getClientIp(req),
    });

    const response: ApiResponse<LoginResponse> = {
      success: true,
      data: { token, user },
    };
    res.json(response);
  } catch (err) {
    console.error('登录错误:', err);
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.get('/me', authMiddleware, (req: AuthRequest, res) => {
  res.json({ success: true, data: req.user });
});

router.get('/users', authMiddleware, (req, res) => {
  const users = listUsers();
  res.json({ success: true, data: users });
});

router.post('/logout', authMiddleware, (req: AuthRequest, res) => {
  addLog({
    userId: req.user?.id,
    action: '用户登出',
    resourceType: 'auth',
    ip: getClientIp(req),
  });
  res.json({ success: true, message: '登出成功' });
});

export default router;
