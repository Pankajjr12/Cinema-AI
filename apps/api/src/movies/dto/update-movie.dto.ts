import {
  IsString,
  IsOptional,
  IsDateString,
  IsInt,
  Min,
  Max,
  IsNumber,
  MaxLength,
  IsUrl,
} from "class-validator";
import { Type } from "class-transformer";

export class UpdateMovieDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsDateString()
  releaseDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  duration?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  genre?: string;

  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  posterUrl?: string;

  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  trailerUrl?: string;

  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  previewUrl?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(10)
  rating?: number;
}
