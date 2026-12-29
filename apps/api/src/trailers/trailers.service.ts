
import {
    Injectable,
    InternalServerErrorException,
    NotFoundException,
    BadRequestException,
} from "@nestjs/common";
import { v2 as cloudinary } from "cloudinary";

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { DatabaseService } from "../database/database.service.js";
import { RedisService } from "../redis/redis.service.js";
import { movies } from "../database/schema.js";

@Injectable()
export class TrailersService {
    private readonly cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    private readonly apiKey = process.env.CLOUDINARY_API_KEY;
    private readonly apiSecret = process.env.CLOUDINARY_API_SECRET;

    // Maximum preview file size: 10 MB
    private readonly maxSize = 10 * 1024 * 1024;

    // Maximum preview duration: 5 minutes
    private readonly maxDuration = 300;

    constructor(private readonly database: DatabaseService, private readonly redis: RedisService,) {
        if (!this.cloudName || !this.apiKey || !this.apiSecret) {
            throw new InternalServerErrorException(
                "Cloudinary environment variables are missing",
            );
        }

        cloudinary.config({
            cloud_name: this.cloudName,
            api_key: this.apiKey,
            api_secret: this.apiSecret,
            secure: true,
        });
    }

    /**
     * Generate a signed Cloudinary upload request.
     */
    generateUploadSignature() {
        const timestamp = Math.floor(Date.now() / 1000);
        const publicId = `preview_${randomUUID()}`;

        const paramsToSign = {
            timestamp,
            folder: "cinema-ai/previews",
            public_id: publicId,
            allowed_formats: "mp4",
            overwrite: false,
        };

        const signature = cloudinary.utils.api_sign_request(
            paramsToSign,
            this.apiSecret!,
        );

        return {
            cloudName: this.cloudName,
            apiKey: this.apiKey,
            timestamp,
            folder: "cinema-ai/previews",
            publicId,
            allowedFormats: "mp4",
            overwrite: false,
            signature,
            resourceType: "video",
            maxSize: this.maxSize,
            maxSizeMB: 10,
            maxDuration: this.maxDuration,
            maxDurationMinutes: 5,
        };
    }

    async deletePreviewAsset(publicId: string): Promise<boolean> {
        try {
            const result = await cloudinary.uploader.destroy(publicId, {
                resource_type: "video",
                invalidate: true,
            });

            return result.result === "ok" || result.result === "not found";
        } catch (error) {
            console.error("CLOUDINARY PREVIEW DELETE ERROR:", error);
            return false;
        }
    }


    async savePreview(movieId: string, publicId: string) {
        if (!publicId || typeof publicId !== "string") {
            throw new BadRequestException(
                "A valid Cloudinary public ID is required",
            );
        }

        const [movie] = await this.database.db
            .select({
                id: movies.id,
                previewPublicId: movies.previewPublicId,
            })
            .from(movies)
            .where(eq(movies.id, movieId))
            .limit(1);

        if (!movie) {
            throw new NotFoundException("Movie not found");
        }

        let video: Awaited<ReturnType<typeof cloudinary.api.resource>>;

        try {
            video = await cloudinary.api.resource(publicId, {
                resource_type: "video",
                media_metadata: true,
            });
        } catch (error) {
            console.error("CLOUDINARY PREVIEW LOOKUP ERROR:", error);

            throw new BadRequestException(
                "Uploaded preview video could not be found on Cloudinary",
            );
        }

        // Only MP4 videos are accepted.
        if (video.format?.toLowerCase() !== "mp4") {
            throw new BadRequestException(
                "Only MP4 preview videos are allowed",
            );
        }

        // Verify file size.
        if (
            !Number.isFinite(Number(video.bytes)) ||
            Number(video.bytes) <= 0 ||
            Number(video.bytes) > this.maxSize
        ) {
            throw new BadRequestException(
                "Preview file must be greater than 0 and no larger than 10 MB",
            );
        }

        // Verify video duration.
        const duration = Number(video.duration);

        if (
            !Number.isFinite(duration) ||
            duration <= 0 ||
            duration > this.maxDuration
        ) {
            throw new BadRequestException(
                "Preview duration must be greater than 0 and no longer than 5 minutes",
            );
        }

        if (!video.secure_url || !video.public_id) {
            throw new BadRequestException(
                "Cloudinary did not return a valid preview URL",
            );
        }

        const actualPublicId = video.public_id;

        const [updatedMovie] = await this.database.db
            .update(movies)
            .set({
                previewUrl: video.secure_url,
                previewPublicId: actualPublicId,
                previewProvider: "cloudinary",
                previewDuration: Math.ceil(duration),
                updatedAt: new Date(),
            })
            .where(eq(movies.id, movieId))
            .returning({
                id: movies.id,
                title: movies.title,
                previewUrl: movies.previewUrl,
                previewPublicId: movies.previewPublicId,
                previewProvider: movies.previewProvider,
                previewDuration: movies.previewDuration,
            });

        // Invalidate cached movie data after preview update.
        await Promise.all([
            this.redis.delByPattern("cinema:movies:list:*"),
            this.redis.del(`cinema:movies:detail:${movieId}`),
            this.redis.delByPattern("cinema:movies:trending:*"),
            this.redis.delByPattern("cinema:movies:top-rated:*"),
            this.redis.delByPattern("cinema:movies:related:*"),
        ]);

        // Track previous preview cleanup.
        let previousPreviewCleanup:
            | "deleted"
            | "failed"
            | "not_required" = "not_required";

        // Delete the old preview only after the new preview is saved.
        if (
            movie.previewPublicId &&
            movie.previewPublicId !== actualPublicId
        ) {
            const deleted = await this.deletePreviewAsset(
                movie.previewPublicId,
            );

            previousPreviewCleanup = deleted ? "deleted" : "failed";

            if (!deleted) {
                console.warn(
                    `Previous Cloudinary preview cleanup failed: ${movie.previewPublicId}`,
                );
            }
        }

        return {
            success: true,
            message: "Movie preview uploaded and saved successfully",
            data: {
                ...updatedMovie,
                size: video.bytes,
                sizeMB: Number(
                    (video.bytes / (1024 * 1024)).toFixed(2),
                ),
                format: video.format,
                duration,
                maxDuration: this.maxDuration,
                maxDurationMinutes: 5,
                maxSizeMB: 10,
                previousPreviewCleanup,
            },
        };
    }


    /**
     * Test Cloudinary connection.
     */
    async testConnection() {
        try {
            const result = await cloudinary.api.ping();

            return {
                success: true,
                message: "Cloudinary connection successful",
                data: result,
            };
        } catch (error) {
            console.error("CLOUDINARY CONNECTION ERROR:", error);

            throw new InternalServerErrorException(
                "Unable to connect to Cloudinary",
            );
        }
    }
}
