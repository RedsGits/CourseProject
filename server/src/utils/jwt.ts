import jwt from 'jsonwebtoken';

export type Role = 'USER' | 'LABEL' | 'ADMIN';

export interface JwtPayload {
  id: number;
  role: Role;
}

const SECRET = (() => {
  const value = process.env.JWT_SECRET;
  if (!value) {
    throw new Error('JWT_SECRET is not set. Create server/.env from server/.env.example.');
  }
  return value;
})();

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, SECRET) as JwtPayload;
}