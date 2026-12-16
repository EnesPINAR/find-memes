import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RegisterPushTokenDto {
  @ApiProperty({
    example: 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]',
    description: 'Cihazın Expo Push Token bilgisi',
  })
  @IsString()
  @IsNotEmpty({ message: 'Push token boş olamaz' })
  token: string;
}
