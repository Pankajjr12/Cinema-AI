import {
    Injectable,
    InternalServerErrorException,
} from "@nestjs/common";

import { v2 as cloudinary } from "cloudinary";

@Injectable()
export class CloudinaryTestService {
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
                "Unable to connect to Cloudinary. Check your credentials.",
            );
        }
    }
}