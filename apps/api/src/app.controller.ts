import {
  Controller,
  Get,
  UseGuards,
  Request,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "./auth/jwt-auth.guard.js";

@ApiTags("App")
@Controller()
export class AppController {
  @Get("health")
  getHealth() {
    return {
      success: true,
      message: "Cinema AI API is healthy",
    };
  }

  @Get("profile")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getProfile(@Request() req: any) {
    return {
      success: true,
      message: "Authenticated successfully",
      user: req.user,
    };
  }
}
