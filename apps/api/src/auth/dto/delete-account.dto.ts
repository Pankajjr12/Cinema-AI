import {
  IsString,
  IsNotEmpty,
  MaxLength,
} from "class-validator";

export class DeleteAccountDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password!: string;
}
