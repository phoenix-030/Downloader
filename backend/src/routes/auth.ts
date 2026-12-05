import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { z } from 'zod';
import { RowDataPacket } from 'mysql2';
import { pool } from '../db/pool';
import { AuthRequest, requireAuth } from '../middleware/auth';

const router = Router();

const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(128),
});

function signToken(userId: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured');
  return jwt.sign({ sub: userId }, secret, {
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'],
  });
}

router.post('/register', async (req, res, next) => {
  try {
    const { email, password } = authSchema.parse(req.body);
    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM users WHERE email = ?',
      [email.toLowerCase()]
    );
    if (existing.length > 0) {
      res.status(409).json({ message: 'An account with this email already exists.' });
      return;
    }

    const id = `usr_${crypto.randomUUID()}`;
    const hash = await bcrypt.hash(password, 12);
    await pool.query('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', [
      id,
      email.toLowerCase(),
      hash,
    ]);

    const token = signToken(id);
    res.status(201).json({
      token,
      user: { id, email: email.toLowerCase() },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = authSchema.parse(req.body);
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, email, password_hash FROM users WHERE email = ?',
      [email.toLowerCase()]
    );
    if (rows.length === 0) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash as string);
    if (!valid) {
      res.status(401).json({ message: 'Invalid email or password.' });
      return;
    }

    const token = signToken(user.id as string);
    res.json({
      token,
      user: { id: user.id, email: user.email },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, email, created_at FROM users WHERE id = ?',
      [req.userId]
    );
    if (rows.length === 0) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
