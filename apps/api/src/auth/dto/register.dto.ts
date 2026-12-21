
import {
    IsEmail,
    IsString,
    MinLength,
    MaxLength,
    Matches,
  } from "class-validator";

  export class RegisterDto {
    @IsString()
    @IsEmail()
    @MaxLength(254)
    email!: string;

    @IsString()
    @MinLength(12)
    @MaxLength(128)
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/, {
      message:
        "Password must contain uppercase, lowercase, number, and special character",
    })
    password!: string;

    @IsString()
    @MinLength(2)
    @MaxLength(50)
    @Matches(/^[\p{L}\p{M} .'-]+$/u, {
      message: "Name contains invalid characters",
    })
    name!: string;
  }
