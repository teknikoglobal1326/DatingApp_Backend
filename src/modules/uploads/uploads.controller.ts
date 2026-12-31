import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';
import { randomUUID } from 'crypto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

class SignUploadDto {
  @IsIn(['host_media', 'host_kyc', 'admin_override', 'chat_image', 'gift_asset'])
  purpose: string;

  @IsString()
  contentType: string;

  @IsString()
  extension: string;
}

@ApiTags('Uploads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('uploads')
export class UploadsController {
  @Post('sign')
  signUpload(@Body() dto: SignUploadDto) {
    const objectKey = `${dto.purpose}/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${dto.extension}`;
    return {
      objectKey,
      contentType: dto.contentType,
      uploadUrl: `https://s3-placeholder.local/${objectKey}`,
      publicUrl: `https://cdn-placeholder.local/${objectKey}`,
      expiresInSeconds: 300,
    };
  }
}
