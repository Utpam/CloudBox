import { Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import {
  createAccessToken,
  createRefreshToken,
  hashRefreshToken,
  REFRESH_TOKEN_TTL_MS,
} from '../utils/tokens.js';
import type { LoginInput, RegisterInput } from '../validators/auth.validator.js';

export const authService = {
  // Creates an account with a bcrypt hash and returns only public user fields.
  async register(input: RegisterInput) {
    const existingUser = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });

    if (existingUser) {
      throw new ApiError(409, 'An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, 12);

    try {
      return await prisma.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash,
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const target = error.meta?.target;
        const isEmailConstraint = Array.isArray(target)
          ? target.includes('email')
          : typeof target === 'string' && target.includes('email');

        if (isEmailConstraint) {
          throw new ApiError(409, 'An account with this email already exists');
        }
      }

      throw error;
    }
  },
  // Verifies credentials and stores only a hash of the refresh token.
  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
      },
    });

    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new ApiError(401, 'Invalid email or password');
    }

    const accessToken = createAccessToken(user.id);
    const refreshToken = createRefreshToken();
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    await prisma.refreshSession.create({
      data: {
        userId: user.id,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    };
  },
  // Rotates an active refresh session atomically, allowing its token to be used once.
  async refresh(refreshToken: string | undefined) {
    if (!refreshToken) {
      throw new ApiError(401, 'Invalid or expired refresh token');
    }

    const session = await prisma.refreshSession.findUnique({
      where: { tokenHash: hashRefreshToken(refreshToken) },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        revokedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      throw new ApiError(401, 'Invalid or expired refresh token');
    }

    const nextRefreshToken = createRefreshToken();
    const nextAccessToken = createAccessToken(session.userId);
    const nextTokenHash = hashRefreshToken(nextRefreshToken);

    await prisma.$transaction(async (transaction) => {
      const rotatedAt = new Date();
      const { count } = await transaction.refreshSession.updateMany({
        where: {
          id: session.id,
          revokedAt: null,
          expiresAt: { gt: rotatedAt },
        },
        data: { revokedAt: rotatedAt },
      });

      if (count !== 1) {
        throw new ApiError(401, 'Invalid or expired refresh token');
      }

      await transaction.refreshSession.create({
        data: {
          userId: session.userId,
          tokenHash: nextTokenHash,
          expiresAt: new Date(rotatedAt.getTime() + REFRESH_TOKEN_TTL_MS),
        },
      });
    });

    return {
      accessToken: nextAccessToken,
      refreshToken: nextRefreshToken,
      user: session.user,
    };
  },
  // Revokes only the active session represented by the supplied refresh token.
  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }

    await prisma.refreshSession.updateMany({
      where: {
        tokenHash: hashRefreshToken(refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  },
  // Returns the public profile for an existing authenticated user.
  async getCurrentUser(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new ApiError(401, 'Unauthorized');
    }

    return user;
  },
};
