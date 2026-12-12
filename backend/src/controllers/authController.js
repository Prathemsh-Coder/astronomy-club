import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const loginAdmin = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }

  const admin = await Admin.findOne({ email }).select('+passwordHash');
  const valid = admin && await bcrypt.compare(password, admin.passwordHash);
  if (!valid) return res.status(401).json({ success: false, message: 'Invalid email or password.' });

  const token = jwt.sign({ sub: admin.id, role: admin.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  });

  res.json({
    success: true,
    token,
    admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role }
  });
});

export const getAdminProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, admin: req.admin });
});
