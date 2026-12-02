import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { DetectiveService } from './detective.service';
import { StorageService } from '../storage/storage.service';
import { CreateDetectiveRequestDto } from './dto/create-detective-request.dto';
import { CreateDetectiveSuggestionDto } from './dto/create-detective-suggestion.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Detective')
@Controller('api/detective')
export class DetectiveController {
  constructor(
    private readonly detectiveService: DetectiveService,
    private readonly storageService: StorageService,
  ) {}

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Dedektif önerisi için görsel veya video yükle' })
  async uploadSuggestionMedia(
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    if (!file) {
      throw new BadRequestException('Lütfen yüklenecek bir görsel veya video seçin');
    }
    const result = await this.storageService.uploadFile(file);
    return {
      url: result.url,
      thumbnailUrl: result.thumbnailUrl,
    };
  }

  @Get('requests')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Tüm Meme Dedektifi isteklerini listele' })
  async getRequests(@CurrentUser('id') userId?: string) {
    return this.detectiveService.getRequests(userId);
  }

  @Post('requests')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Yeni Meme Dedektifi isteği oluştur' })
  async createRequest(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateDetectiveRequestDto,
  ) {
    return this.detectiveService.createRequest(userId, dto);
  }

  @Post('requests/:id/suggestions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'İsteğe meme önerisi ekle' })
  async addSuggestion(
    @Param('id', ParseUUIDPipe) requestId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateDetectiveSuggestionDto,
  ) {
    return this.detectiveService.addSuggestion(requestId, userId, dto);
  }

  @Post('requests/:id/suggestions/:suggestionId/mark-correct')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Öneriyi doğru çözüm olarak işaretle' })
  async markAsCorrect(
    @Param('id', ParseUUIDPipe) requestId: string,
    @Param('suggestionId', ParseUUIDPipe) suggestionId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: Role,
  ) {
    return this.detectiveService.markAsCorrect(requestId, suggestionId, userId, userRole);
  }

  @Post('requests/:id/unmark-correct')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Çözüm işaretini kaldır' })
  async unmarkCorrect(
    @Param('id', ParseUUIDPipe) requestId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: Role,
  ) {
    return this.detectiveService.unmarkCorrect(requestId, userId, userRole);
  }

  @Post('requests/:id/suggestions/:suggestionId/upvote')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Öneri beğenisini aç/kapa' })
  async toggleUpvote(
    @Param('id', ParseUUIDPipe) requestId: string,
    @Param('suggestionId', ParseUUIDPipe) suggestionId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.detectiveService.toggleUpvote(requestId, suggestionId, userId);
  }

  @Post('requests/:id/mark-added')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Dedektif isteğinin meme olarak sisteme eklendiğini işaretle' })
  async markAddedToSystem(
    @Param('id', ParseUUIDPipe) requestId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.detectiveService.markAddedToSystem(requestId, userId);
  }

  @Delete('requests/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Dedektif gönderisini sahibi tarafından sil' })
  async deleteRequest(
    @Param('id', ParseUUIDPipe) requestId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.detectiveService.deleteRequest(requestId, userId);
  }
}
