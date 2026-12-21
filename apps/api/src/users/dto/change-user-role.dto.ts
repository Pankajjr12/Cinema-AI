import { IsIn, IsString } from "class-validator";

export class ChangeUserRoleDto {
  @IsString()
  @IsIn(["user", "admin"])
  role: "user" | "admin";
}
