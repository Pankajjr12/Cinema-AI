import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
  InternalServerErrorException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import {
  randomBytes,
  createHmac,
  randomUUID,
  createHash,
} from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";

import { DatabaseService } from "../database/database.service.js";
import {
  users,
  refreshTokens,
  passwordResetTokens,
  emailVerificationTokens,
} from "../database/schema.js";

import { hashPassword, verifyPassword } from "./password.util.js";
import { LoginDto } from "./dto/login.dto.js";
import { RegisterDto } from "./dto/register.dto.js";

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // Send transactional email through Sendliberty HTTPS API.
  private async sendEmail(message: {
    from: string;
    to: string;
    subject: string;
    html: string;
    text: string;
  }): Promise<void> {
    const apiKey = this.config.getOrThrow<string>("SL_API_KEY");
    const frontendUrl = this.config.getOrThrow<string>("FRONTEND_URL");
    const origin = new URL(frontendUrl).origin;

    const response = await fetch("https://sendliberty.com/api/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Origin: origin,
      },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const errorBody = await response.text();

      console.error(
        `SENDLIBERTY API ERROR (${response.status}):`,
        errorBody.slice(0, 1000),
      );

      throw new Error(`Sendliberty email request failed: ${response.status}`);
    }
  }

  // Escape HTML content.
  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };

      return entities[character];
    });
  }

  // Send verification email through Sendliberty.
  private async sendVerificationEmail(
    userId: string,
    email: string,
    name: string,
  ): Promise<void> {
    const rawToken = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.database.db
      .insert(emailVerificationTokens)
      .values({
        id: randomUUID(),
        userId,
        tokenHash,
        expiresAt,
      });

    const frontendLink = this.config
      .getOrThrow<string>("FRONTEND_URL")
      .replace(/\/+$/, "");

    const verificationUrl =
      `${frontendLink}/verify-email?token=${encodeURIComponent(rawToken)}`;

    const safeName = this.escapeHtml(name);

    try {
      await this.sendEmail({
        from: this.config.getOrThrow<string>("SL_FROM"),
        to: email,
        subject: "Verify your Cinema AI email address",
        html: `
          <h2>Welcome to Cinema AI, ${safeName}</h2>
          <p>Please verify your email address by clicking below.</p>
          <a href="${verificationUrl}">Verify Email Address</a>
          <p>This link expires in 24 hours.</p>
        `,
        text: `Welcome to Cinema AI, ${name}! Verify your email: ${verificationUrl}. This link expires in 24 hours.`,
      });
    } catch (error) {
      console.error("SENDLIBERTY VERIFICATION ERROR:", error);

      await this.database.db
        .update(emailVerificationTokens)
        .set({ usedAt: new Date() })
        .where(eq(emailVerificationTokens.tokenHash, tokenHash));
      throw new InternalServerErrorException(
        "Unable to send verification email. Please try again later.",
      );
    }
  }

  // Generate refresh token.
  private generateRefreshToken(): string {
    return randomBytes(64).toString("base64url");
  }

  // Hash refresh token.
  private hashRefreshToken(token: string): string {
    const secret = this.config.getOrThrow<string>(
      "AUTH_REFRESH_TOKEN_SECRET",
    );

    return createHmac("sha256", secret)
      .update(token)
      .digest("hex");
  }

  // Get refresh token expiry.
  private getRefreshTokenExpiry(): Date {
    const ttl =
      this.config.get<string>("AUTH_REFRESH_TOKEN_TTL") ?? "7d";

    const match = /^(\d+)([smhd])$/.exec(ttl);

    if (!match) {
      throw new Error("Invalid AUTH_REFRESH_TOKEN_TTL");
    }

    const amount = Number(match[1]);

    const units: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };

    return new Date(Date.now() + amount * units[match[2]]);
  }

  // Create access token.
  private async createAccessToken(user: {
    id: string;
    email: string;
  }) {
    return this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
    });
  }

  // Register.
  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const name = dto.name.trim();

    const existingUser = await this.database.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingUser.length > 0) {
      throw new ConflictException("Email is already registered");
    }

    const passwordHash = await hashPassword(dto.password);
    const userId = randomUUID();

    await this.database.db.insert(users).values({
      id: userId,
      email,
      passwordHash,
      name,
    });

    await this.sendVerificationEmail(userId, email, name);

    return {
      success: true,
      message: "Account created successfully. Please verify your email.",
      user: {
        id: userId,
        email,
        name,
        emailVerified: false,
      },
    };
  }

  // Login.
  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const [user] = await this.database.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const passwordIsValid = await verifyPassword(
      dto.password,
      user.passwordHash,
    );

    if (!passwordIsValid) {
      throw new UnauthorizedException("Invalid email or password");
    }

    if (!user.emailVerified) {
      throw new UnauthorizedException(
        "Please verify your email address before logging in.",
      );
    }

    const accessToken = await this.createAccessToken(user);
    const refreshToken = this.generateRefreshToken();

    await this.database.db.insert(refreshTokens).values({
      id: randomUUID(),
      userId: user.id,
      tokenHash: this.hashRefreshToken(refreshToken),
      expiresAt: this.getRefreshTokenExpiry(),
    });

    return {
      success: true,
      accessToken,
      refreshToken,
      tokenType: "Bearer",
      expiresIn: "15m",
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  // Verify email.
  async verifyEmail(token: string) {
    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const result = await this.database.db.transaction(async (tx) => {
      const [verificationToken] = await tx
        .select()
        .from(emailVerificationTokens)
        .where(eq(emailVerificationTokens.tokenHash, tokenHash))
        .limit(1)
        .for("update");

      if (
        !verificationToken ||
        verificationToken.usedAt ||
        verificationToken.expiresAt.getTime() <= Date.now()
      ) {
        return false;
      }

      const now = new Date();

      await tx
        .update(users)
        .set({
          emailVerified: true,
          updatedAt: now,
        })
        .where(eq(users.id, verificationToken.userId));

      await tx
        .update(emailVerificationTokens)
        .set({ usedAt: now })
        .where(
          and(
            eq(
              emailVerificationTokens.userId,
              verificationToken.userId,
            ),
            isNull(emailVerificationTokens.usedAt),
          ),
        );

      return true;
    });

    if (!result) {
      throw new BadRequestException(
        "Invalid, expired, or already used verification token.",
      );
    }

    return {
      success: true,
      message: "Email address verified successfully.",
    };
  }

  // Resend verification email.
  async resendVerificationEmail(emailInput: string) {
    const email = emailInput.trim().toLowerCase();

    const genericMessage =
      "If the account exists and needs verification, a verification email will be sent.";

    const [user] = await this.database.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user || user.emailVerified) {
      return {
        success: true,
        message: genericMessage,
      };
    }

    await this.database.db
      .update(emailVerificationTokens)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(emailVerificationTokens.userId, user.id),
          isNull(emailVerificationTokens.usedAt),
        ),
      );

    await this.sendVerificationEmail(
      user.id,
      user.email,
      user.name,
    );

    return {
      success: true,
      message: genericMessage,
    };
  }

  // Refresh token.
  async refresh(refreshToken: string) {
    const tokenHash = this.hashRefreshToken(refreshToken);

    const result = await this.database.db.transaction(async (tx) => {
      const [storedToken] = await tx
        .select()
        .from(refreshTokens)
        .where(eq(refreshTokens.tokenHash, tokenHash))
        .limit(1)
        .for("update");

      if (!storedToken) {
        return { invalid: true as const };
      }

      // Detect refresh token reuse.
      if (storedToken.revokedAt) {
        const now = new Date();

        await tx
          .update(refreshTokens)
          .set({ revokedAt: now })
          .where(
            and(
              eq(refreshTokens.userId, storedToken.userId),
              isNull(refreshTokens.revokedAt),
            ),
          );

        return { reuseDetected: true as const };
      }

      if (storedToken.expiresAt.getTime() <= Date.now()) {
        return { invalid: true as const };
      }

      const [user] = await tx
        .select({
          id: users.id,
          email: users.email,
          name: users.name,
          emailVerified: users.emailVerified,
        })
        .from(users)
        .where(eq(users.id, storedToken.userId))
        .limit(1);

      if (!user || !user.emailVerified) {
        const now = new Date();

        await tx
          .update(refreshTokens)
          .set({ revokedAt: now })
          .where(
            and(
              eq(refreshTokens.id, storedToken.id),
              isNull(refreshTokens.revokedAt),
            ),
          );

        return { invalid: true as const };
      }

      const now = new Date();

      await tx
        .update(refreshTokens)
        .set({ revokedAt: now })
        .where(
          and(
            eq(refreshTokens.id, storedToken.id),
            isNull(refreshTokens.revokedAt),
          ),
        );

      const newRefreshToken = this.generateRefreshToken();

      await tx.insert(refreshTokens).values({
        id: randomUUID(),
        userId: user.id,
        tokenHash: this.hashRefreshToken(newRefreshToken),
        expiresAt: this.getRefreshTokenExpiry(),
      });

      const accessToken = await this.createAccessToken(user);

      return {
        success: true as const,
        accessToken,
        refreshToken: newRefreshToken,
        tokenType: "Bearer",
        expiresIn: "15m",
      };
    });

    if ("reuseDetected" in result) {
      throw new UnauthorizedException(
        "Refresh token reuse detected. Please log in again.",
      );
    }

    if ("invalid" in result) {
      throw new UnauthorizedException(
        "Invalid or expired refresh token",
      );
    }

    return result;
  }

  // Logout.
  async logout(refreshToken: string) {
    const tokenHash = this.hashRefreshToken(refreshToken);

    const [storedToken] = await this.database.db
      .select({ id: refreshTokens.id })
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);

    if (storedToken) {
      await this.database.db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(refreshTokens.id, storedToken.id),
            isNull(refreshTokens.revokedAt),
          ),
        );
    }

    return {
      success: true,
      message: "Logged out successfully",
    };
  }

  // Forgot password.
  async forgotPassword(emailInput: string) {
    const email = emailInput.trim().toLowerCase();

    const [user] = await this.database.db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      return {
        success: true,
        message:
          "If an account exists with this email, a password reset link will be sent.",
      };
    }

    const rawToken = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.database.db
      .insert(passwordResetTokens)
      .values({
        id: randomUUID(),
        userId: user.id,
        tokenHash,
        expiresAt,
      });

    const frontendLink = this.config
      .getOrThrow<string>("FRONTEND_URL")
      .replace(/\/+$/, "");

    const resetUrl =
      `${frontendLink}/reset-password?token=${encodeURIComponent(rawToken)}`;

    const safeName = this.escapeHtml(user.name);

    try {
      await this.sendEmail({
        from: this.config.getOrThrow<string>("SL_FROM"),
        to: user.email,
        subject: "Cinema AI - Reset Your Password",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 550px; margin: auto;">
            <h2>Reset Your Cinema AI Password</h2>
            <p>Hello ${safeName},</p>
            <p>We received a request to reset your password.</p>
            <p>
              <a href="${resetUrl}" style="background:#00008B;color:white;padding:12px 20px;text-decoration:none;border-radius:5px;">
                Reset Password
              </a>
            </p>
            <p>This link expires in 15 minutes and can only be used once.</p>
            <p>If you did not request this, you can ignore this email.</p>
          </div>
        `,
        text: `Hello ${user.name}, reset your Cinema AI password using this link: ${resetUrl}. This link expires in 15 minutes.`,
      });
    } catch (error) {
      console.error("SENDLIBERTY PASSWORD RESET ERROR:", error);

      await this.database.db
        .update(passwordResetTokens)
        .set({ usedAt: new Date() })
        .where(eq(passwordResetTokens.tokenHash, tokenHash));

      throw new InternalServerErrorException(
        "Unable to send password reset email. Please try again later.",
      );
    }

    return {
      success: true,
      message:
        "If an account exists with this email, a password reset link will be sent.",
    };
  }

  // Reset password.
  async resetPassword(token: string, newPassword: string) {
    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const result = await this.database.db.transaction(async (tx) => {
      const [storedToken] = await tx
        .select()
        .from(passwordResetTokens)
        .where(eq(passwordResetTokens.tokenHash, tokenHash))
        .limit(1)
        .for("update");

      if (
        !storedToken ||
        storedToken.usedAt ||
        storedToken.expiresAt.getTime() <= Date.now()
      ) {
        return { invalid: true as const };
      }

      const passwordHash = await hashPassword(newPassword);
      const now = new Date();

      await tx
        .update(users)
        .set({
          passwordHash,
          updatedAt: now,
        })
        .where(eq(users.id, storedToken.userId));

      // Invalidate every unused password reset token for this user.
      await tx
        .update(passwordResetTokens)
        .set({ usedAt: now })
        .where(
          and(
            eq(passwordResetTokens.userId, storedToken.userId),
            isNull(passwordResetTokens.usedAt),
          ),
        );

      // Revoke all active refresh-token sessions.
      await tx
        .update(refreshTokens)
        .set({ revokedAt: now })
        .where(
          and(
            eq(refreshTokens.userId, storedToken.userId),
            isNull(refreshTokens.revokedAt),
          ),
        );

      return { success: true as const };
    });

    if ("invalid" in result) {
      throw new BadRequestException(
        "Invalid, expired, or already used password reset token",
      );
    }

    return {
      success: true,
      message: "Password reset successfully. Please log in again.",
    };
  }
}


