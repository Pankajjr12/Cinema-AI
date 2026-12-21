
import {
    IsEmail,
    IsOptional,
    IsString,
    MaxLength,
  } from "class-validator";

  export class AdminUpdateUserDto {
    @IsOptional()
    @IsString()
    @MaxLength(100)
    name?: string;

    @IsOptional()
    @IsEmail()
    @MaxLength(254)
    email?: string;
  }
