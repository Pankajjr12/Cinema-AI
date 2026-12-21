
import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";

import { JwtService } from "@nestjs/jwt";
import { and, eq, isNull } from "drizzle-orm";
import { users, refreshTokens } from "../database/schema.js";
import { DatabaseService } from "../database/database.service.js";
import { UpdateProfileDto } from "../auth/dto/update-profile.dto.js";
import { ChangePasswordDto } from "../auth/dto/change-password.dto.js";
import { DeleteAccountDto } from "../auth/dto/delete-account.dto.js";
import { ChangeUserRoleDto } from "./dto/change-user-role.dto.js";
import { AdminUpdateUserDto } from "./dto/admin-update-user.dto.js";
import { hashPassword, verifyPassword } from "../auth/password.util.js";

@Injectable()
export class UsersService {
  constructor(
    private readonly database: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  async getProfile(userId: string) {
    const [user] = await this.database.db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        emailVerified: users.emailVerified,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return { success: true, user };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    await this.database.db
      .update(users)
      .set({
        name: dto.name,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    return this.getProfile(userId);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const [user] = await this.database.db
      .select({
        id: users.id,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const isValid = await verifyPassword(
      dto.currentPassword,
      user.passwordHash,
    );

    if (!isValid) {
      throw new UnauthorizedException("Current password is incorrect");
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        "New password must be different from current password",
      );
    }

    const newPasswordHash = await hashPassword(dto.newPassword);
    const now = new Date();

    await this.database.db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({
          passwordHash: newPasswordHash,
          updatedAt: now,
        })
        .where(eq(users.id, userId));

      await tx
        .update(refreshTokens)
        .set({
          revokedAt: now,
        })
        .where(
          and(
            eq(refreshTokens.userId, userId),
            isNull(refreshTokens.revokedAt),
          ),
        );
    });

    return {
      success: true,
      message:
        "Password changed successfully. Please log in again on all devices.",
    };
  }

  async deleteAccount(userId: string, dto: DeleteAccountDto) {
    const [user] = await this.database.db
      .select({
        id: users.id,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const isValid = await verifyPassword(dto.password, user.passwordHash);

    if (!isValid) {
      throw new UnauthorizedException("Password is incorrect");
    }

    await this.database.db.delete(users).where(eq(users.id, userId));

    return {
      success: true,
      message: "Account deleted successfully",
    };
  }

  async getAllUsers() {
    const allUsers = await this.database.db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        emailVerified: users.emailVerified,
        createdAt: users.createdAt,
      })
      .from(users);

    return {
      success: true,
      count: allUsers.length,
      users: allUsers,
    };
  }

  async getUserById(userId: string) {
    const [user] = await this.database.db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        emailVerified: users.emailVerified,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return { success: true, user };
  }

  async changeUserRole(
    userId: string,
    dto: ChangeUserRoleDto,
    actorUserId: string,
  ) {
    if (userId === actorUserId && dto.role !== "admin") {
      throw new BadRequestException(
        "You cannot remove your own admin role",
      );
    }

    const [targetUser] = await this.database.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!targetUser) {
      throw new NotFoundException("User not found");
    }

    await this.database.db
      .update(users)
      .set({
        role: dto.role,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    return this.getUserById(userId);
  }

  async adminUpdateUser(userId: string, dto: AdminUpdateUserDto) {
    const [targetUser] = await this.database.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!targetUser) {
      throw new NotFoundException("User not found");
    }

    if (dto.email) {
      const [existingUser] = await this.database.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, dto.email))
        .limit(1);

      if (existingUser && existingUser.id !== userId) {
        throw new ConflictException("Email is already in use");
      }
    }

    await this.database.db
      .update(users)
      .set({
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.email !== undefined ? { email: dto.email } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    return this.getUserById(userId);
  }

  async adminDeleteUser(userId: string, actorUserId: string) {
    if (userId === actorUserId) {
      throw new BadRequestException(
        "You cannot delete your own account using this endpoint",
      );
    }

    const [targetUser] = await this.database.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!targetUser) {
      throw new NotFoundException("User not found");
    }

    await this.database.db.delete(users).where(eq(users.id, userId));

    return {
      success: true,
      message: "User deleted successfully",
    };
  }
}
