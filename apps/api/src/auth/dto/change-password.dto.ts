
import {
    IsNotEmpty,
    IsString,
    Matches,
    MaxLength,
    MinLength,
    NotEquals,
  } from "class-validator";

  export class ChangePasswordDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(128)
    currentPassword!: string;

    @IsString()
    @MinLength(12)
    @MaxLength(128)
    @NotEquals(undefined)
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/, {
      message:
        "New password must contain uppercase, lowercase, number, and special character",
    })
    newPassword!: string;
  }
