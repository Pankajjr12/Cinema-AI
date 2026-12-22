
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
import { movies } from "../database/schema.js";

@Injectable()
export class TrailersService {
    private readonly cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    private readonly apiKey = process.env.CLOUDINARY_API_KEY;
    private readonly apiSecret = process.env.CLOUDINARY_API_SECRET;

    // Maximum preview file size: 7 MB
    private readonly maxSize = 7 * 1024 * 1024;

    constructor(private readonly database: DatabaseService) {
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

    generateUploadSignature() {
        const timestamp = Math.floor(Date.now() / 1000);
        const publicId = `preview_${randomUUID()}`;

        const paramsToSign = {
            timestamp,
            folder: "cinema-ai/previews",
            public_id: publicId,
            allowed_formats: "mp4",
            overwrite: false,
            max_file_size: this.maxSize,
        };

        const signature = cloudinary.utils.api_sign_request(
            paramsToSign,
            this.apiSecret!,
        );

        return {
            cloudName: this.cloudName,
            apiKey: this.apiKey,
            timestamp,
            folder: paramsToSign.folder,
            publicId,
            allowedFormats: paramsToSign.allowed_formats,
            overwrite: paramsToSign.overwrite,
            signature,
            resourceType: "video",
        };
    }

    async deletePreviewAsset(publicId: string): Promise<boolean> {
        if (!publicId?.trim()) {
            return true;
        }

        try {
            const result = await cloudinary.uploader.destroy(
                publicId,
                {
                    resource_type: "video",
                    invalidate: true,
                },
            );

            return (
                result.result === "ok" ||
                result.result === "not found"
            );
        } catch (error) {
            console.error("Cloudinary preview cleanup failed:", error);
            return false;
        }
    }


    async savePreview(movieId: string, publicId: string) {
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

        if (
            typeof publicId !== "string" ||
            !publicId.trim() ||
            publicId.length > 255 ||
            publicId.includes("://")
        ) {
            throw new BadRequestException("Invalid Cloudinary preview ID");
        }

        publicId = publicId.trim();

        let video: any;

        try {
            video = await cloudinary.api.resource(publicId, {
                resource_type: "video",
                media_metadata: true,
            });
        } catch {
            throw new NotFoundException(
                "Uploaded preview was not found in Cloudinary. Check the Public ID and Cloudinary account.",
            );
        }

        if (video.format?.toLowerCase() !== "mp4") {
            throw new BadRequestException("Only MP4 previews are allowed");
        }

        if (
            !Number.isFinite(video.bytes) ||
            video.bytes <= 0 ||
            video.bytes > this.maxSize
        ) {
            throw new BadRequestException(
                "Preview file must not exceed 7 MB",
            );
        }

        const previewUrl = video.secure_url;
        const actualPublicId = video.public_id;

        if (!previewUrl || !actualPublicId) {
            throw new InternalServerErrorException(
                "Cloudinary did not return valid preview information",
            );
        }

        // Save the new preview in PostgreSQL first
        await this.database.db
            .update(movies)
            .set({
                previewUrl,
                previewPublicId: actualPublicId,
                previewProvider: "cloudinary",
                previewDuration:
                    Number.isFinite(Number(video.duration)) &&
                        Number(video.duration) > 0
                        ? Math.ceil(Number(video.duration))
                        : null,
                updatedAt: new Date(),
            })
            .where(eq(movies.id, movieId));

        // Delete the previous preview only after the new one is saved
        let oldPreviewCleanup: "deleted" | "failed" | "not_required" =
            "not_required";

        if (
            movie.previewPublicId &&
            movie.previewPublicId !== actualPublicId
        ) {
            const deleted = await this.deletePreviewAsset(
                movie.previewPublicId,
            );

            oldPreviewCleanup = deleted ? "deleted" : "failed";
        }

        return {
            success: true,
            message: "Movie preview saved successfully",
            preview: {
                movieId,
                previewUrl,
                publicId: actualPublicId,
                duration: video.duration ?? null,
                size: video.bytes,
                sizeMB: Number(
                    (video.bytes / (1024 * 1024)).toFixed(2),
                ),
                format: video.format,
            },
            oldPreviewCleanup,
        };
    }


    async testConnection() {
        try {
            const result = await cloudinary.api.ping();

            return {
                success: true,
                message: "Cloudinary connection successful",
                status: result.status,
            };
        } catch {
            throw new InternalServerErrorException(
                "Cloudinary connection failed",
            );
        }
    }
}
