
import { Type } from "class-transformer";
import {
    IsInt,
    Min,
} from "class-validator";

export class UpdateWatchProgressDto {
    @Type(() => Number)
    @IsInt()
    @Min(0)
    progress!: number;

    @Type(() => Number)
    @IsInt()
    @Min(0)
    duration!: number;
}
