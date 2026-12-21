
import {
  IsOptional,
  IsString,
  IsInt,
  Min,
  Max,
  IsIn,
  IsNumber,
  MaxLength,
} from "class-validator";

import { Type } from "class-transformer";

export class MovieQueryDto {
  // Search movie by title
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  // Filter by genre
  @IsOptional()
  @IsString()
  @MaxLength(100)
  genre?: string;

  // Filter by release year
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1888)
  @Max(2100)
  year?: number;

  // Minimum rating
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(10)
  minRating?: number;

  // Maximum rating
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(10)
  maxRating?: number;

  // Pagination page
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  // Pagination limit
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  // Sorting column
  @IsOptional()
  @IsIn(["title", "rating", "releaseDate"])
  sortBy?: "title" | "rating" | "releaseDate" = "releaseDate";

  // Sorting direction
  @IsOptional()
  @IsIn(["asc", "desc"])
  sortOrder?: "asc" | "desc" = "desc";
}
