import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên đăng nhập.' })
  @MaxLength(64, { message: 'Tên đăng nhập tối đa 64 ký tự.' })
  username!: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mật khẩu.' })
  @MaxLength(128, { message: 'Mật khẩu tối đa 128 ký tự.' })
  password!: string;
}

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập mật khẩu hiện tại.' })
  @MaxLength(128, { message: 'Mật khẩu tối đa 128 ký tự.' })
  currentPassword!: string;

  @IsString()
  @MinLength(8, { message: 'Mật khẩu mới cần ít nhất 8 ký tự.' })
  @MaxLength(128, { message: 'Mật khẩu mới tối đa 128 ký tự.' })
  newPassword!: string;
}
