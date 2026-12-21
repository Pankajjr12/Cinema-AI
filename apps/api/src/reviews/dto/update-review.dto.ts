import {
    IsInt,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
  } from "class-validator";

  export class UpdateReviewDto {
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(10)
    rating?: number;

    @IsOptional()
    @IsString()
    @MaxLength(5000)
    reviewText?: string;
  }
