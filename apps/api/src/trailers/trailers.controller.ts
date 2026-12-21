
import {
    Controller,
    Get,
    Post,
    UseGuards,
    Param,
    Body,
    BadRequestException,
    Req,
  } from "@nestjs/common";

  import {
    ApiBearerAuth,
    ApiOperation,
    ApiTags,
    ApiBody,
  } from "@nestjs/swagger";

  import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
  import { RolesGuard } from "../auth/roles.guard.js";
  import { Roles } from "../auth/decorators/roles.decorator.js";

  import { TrailersService } from "./trailers.service.js";
  import { AdminActivityLogsService } from "../admin-activity-logs/admin-activity-logs.service.js";

  @ApiTags("Trailer Uploads")
  @ApiBearerAuth()
  @Controller("trailers")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin")
  export class TrailersController {
    constructor(
      private readonly trailersService: TrailersService,
      private readonly activityLogsService: AdminActivityLogsService,
    ) {}

    @Post("upload-signature")
    @ApiOperation({
      summary: "Generate secure Cloudinary video upload signature",
    })
    generateUploadSignature() {
      return {
        success: true,
        message: "Upload signature generated successfully",
        data: this.trailersService.generateUploadSignature(),
      };
    }

    @Get("connection")
    @ApiOperation({
      summary: "Test Cloudinary connection",
    })
    async testConnection() {
      return this.trailersService.testConnection();
    }

    @Post(":movieId/save-preview")
    @ApiOperation({
      summary: "Save uploaded Cloudinary movie preview",
    })
    @ApiBody({
      schema: {
        type: "object",
        properties: {
          publicId: {
            type: "string",
            example: "cinema-ai/previews/preview_example",
          },
        },
        required: ["publicId"],
      },
    })
    async savePreview(
      @Param("movieId") movieId: string,
      @Body() body: { publicId?: string },
      @Req() req: { user: { userId: string } },
    ) {
      if (
        !body ||
        typeof body.publicId !== "string" ||
        !body.publicId.trim()
      ) {
        throw new BadRequestException(
          "publicId is required in the request body",
        );
      }

      const result = await this.trailersService.savePreview(
        movieId,
        body.publicId.trim(),
      );

      await this.activityLogsService.createLog(
        req.user.userId,
        "UPLOAD_MOVIE_PREVIEW",
        "movie",
        movieId,
        `Admin uploaded or replaced preview for movie: ${movieId}`,
      );

      return {
        success: true,
        message: "Movie preview saved successfully",
        data: result,
      };
    }
  }
