
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from "@nestjs/common";

import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";

import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";

import { UpdateProfileDto } from "../auth/dto/update-profile.dto.js";
import { ChangePasswordDto } from "../auth/dto/change-password.dto.js";
import { DeleteAccountDto } from "../auth/dto/delete-account.dto.js";

import { ChangeUserRoleDto } from "./dto/change-user-role.dto.js";
import { AdminUpdateUserDto } from "./dto/admin-update-user.dto.js";
import { UsersService } from "./users.service.js";

import { AdminActivityLogsService } from "../admin-activity-logs/admin-activity-logs.service.js";

@ApiTags("Users")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("users")
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly activityLogsService: AdminActivityLogsService,
  ) { }

  // Normal user endpoints

  @Get("profile")
  @UseGuards(RolesGuard)
  @Roles("user")
  getProfile(@Request() req: { user: { userId: string } }) {
    return this.usersService.getProfile(req.user.userId);
  }

  @Patch("profile")
  @UseGuards(RolesGuard)
  @Roles("user")
  updateProfile(
    @Request() req: { user: { userId: string } },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(req.user.userId, dto);
  }

  @Post("change-password")
  @UseGuards(RolesGuard)
  @Roles("user")
  changePassword(
    @Request() req: { user: { userId: string } },
    @Body() dto: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(req.user.userId, dto);
  }

  @Delete("account")
  @UseGuards(RolesGuard)
  @Roles("user")
  deleteAccount(
    @Request() req: { user: { userId: string } },
    @Body() dto: DeleteAccountDto,
  ) {
    return this.usersService.deleteAccount(req.user.userId, dto);
  }

  // Admin-only endpoints

  @Get()
  @UseGuards(RolesGuard)
  @Roles("admin")
  getAllUsers() {
    return this.usersService.getAllUsers();
  }

  @Get(":id")
  @UseGuards(RolesGuard)
  @Roles("admin")
  getUserById(@Param("id") id: string) {
    return this.usersService.getUserById(id);
  }

  @Patch(":id/role")
  @UseGuards(RolesGuard)
  @Roles("admin")
  async changeUserRole(
    @Param("id") id: string,
    @Body() dto: ChangeUserRoleDto,
    @Request() req: { user: { userId: string } },
  ) {
    const result = await this.usersService.changeUserRole(
      id,
      dto,
      req.user.userId,
    );

    await this.activityLogsService.createLog(
      req.user.userId,
      "UPDATE_USER_ROLE",
      "user",
      id,
      `Admin changed role for user: ${id}`,
    );

    return result;
  }

  @Patch(":id")
  @UseGuards(RolesGuard)
  @Roles("admin")
  async adminUpdateUser(
    @Param("id") id: string,
    @Body() dto: AdminUpdateUserDto,
    @Request() req: { user: { userId: string } },
  ) {
    const result = await this.usersService.adminUpdateUser(id, dto);

    await this.activityLogsService.createLog(
      req.user.userId,
      "UPDATE_USER",
      "user",
      id,
      `Admin updated user: ${id}`,
    );

    return result;
  }

  @Delete(":id")
  @UseGuards(RolesGuard)
  @Roles("admin")
  async adminDeleteUser(
    @Param("id") id: string,
    @Request() req: { user: { userId: string } },
  ) {
    const result = await this.usersService.adminDeleteUser(
      id,
      req.user.userId,
    );

    await this.activityLogsService.createLog(
      req.user.userId,
      "DELETE_USER",
      "user",
      id,
      `Admin deleted user: ${id}`,
    );

    return result;
  }
}
