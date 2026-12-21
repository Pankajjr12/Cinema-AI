import {
  IsBooleanString,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { Type } from "class-transformer";

export class AdminUsersQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search = "";

  @IsOptional()
  @IsIn(["user", "admin"])
  role?: string;

  @IsOptional()
  @IsBooleanString()
  emailVerified?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  fromDate?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  toDate?: string;

  @IsOptional()
  @IsIn(["name", "email", "createdAt"])
  sortBy = "createdAt";

  @IsOptional()
  @IsIn(["asc", "desc"])
  sortOrder = "desc";
}