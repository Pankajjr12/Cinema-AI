import { Type } from "class-transformer";
import {
  IsInt,
  IsOptional,
  Min,
} from "class-validator";

export class WatchProgressDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  progress?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  duration?: number;
}
