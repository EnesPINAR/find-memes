import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { MemesService } from './memes.service';
import { CreateMemeDto } from './dto/create-meme.dto';
import { ExploreQueryDto } from './dto/explore-query.dto';
import { SuggestTagDto } from './dto/suggest-tag.dto';
import { MemeDeleteRequestDto } from './dto/delete-request.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Memes')
@Controller('api/memes')
export class MemesController {
  constructor(private readonly memesService: MemesService) {}

  @Get('explore')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Pinterest tarzı keşfet akışı (Çoklu etiket ve sayfalama destekli)',
  })
  @ApiResponse({ status: 200, description: 'Filtrelenmiş ve sayfalanmış memeler' })
  async getExplore(
    @Query() query: ExploreQueryDto,
    @CurrentUser('id') currentUserId?: string,
  ) {
    return this.memesService.getExplore(query, currentUserId);
  }

  @Get('random')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Zar butonu için rastgele 1 aktif meme getirir',
  })
  @ApiResponse({ status: 200, description: 'Rastgele seçilen meme' })
  async getRandom(@CurrentUser('id') currentUserId?: string) {
    return this.memesService.getRandom(currentUserId);
  }

  @Get('popular-tags')
  @ApiOperation({
    summary: 'En popüler etiketleri kullanım sayısına göre sıralı getirir',
  })
  @ApiResponse({ status: 200, description: 'Popüler etiketler listesi' })
  async getPopularTags(@Query('limit') limit?: string) {
    return this.memesService.getPopularTags(limit ? Number(limit) : 15);
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Meme detayını getirir' })
  @ApiResponse({ status: 200, description: 'Meme detayı' })
  @ApiResponse({ status: 404, description: 'Meme bulunamadı' })
  async getById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') currentUserId?: string,
  ) {
    return this.memesService.getById(id, currentUserId);
  }

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'file', maxCount: 1 },
        { name: 'files', maxCount: 10 },
      ],
      {
        limits: { fileSize: 25 * 1024 * 1024 },
      },
    ),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Yeni meme yükle (Tekli veya kaydırmalı çoklu Görsel/Video)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['title', 'tags'],
      properties: {
        file: { type: 'string', format: 'binary' },
        files: { type: 'array', items: { type: 'string', format: 'binary' } },
        title: { type: 'string', example: 'Pazartesi Sabahı Alarm Çalınca' },
        tags: { type: 'string', example: 'pazartesi,alarm,uyku,komik' },
        aspectRatio: { type: 'number', example: 0.77 },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Meme başarıyla yüklendi' })
  async upload(
    @UploadedFiles()
    uploaded: { file?: Express.Multer.File[]; files?: Express.Multer.File[] } | undefined,
    @Body() dto: CreateMemeDto,
    @CurrentUser('id') userId: string,
  ) {
    const uploadedFiles = [
      ...(uploaded?.file || []),
      ...(uploaded?.files || []),
    ];
    return this.memesService.create(uploadedFiles, dto, userId);
  }

  @Post(':id/suggest-tag')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Meme için yeni bir etiket öner (Admin onayına gider)' })
  @ApiResponse({ status: 201, description: 'Etiket önerisi kuyruğa alındı' })
  @ApiResponse({ status: 409, description: 'Etiket zaten mevcut veya önerilmiş' })
  async suggestTag(
    @Param('id', ParseUUIDPipe) memeId: string,
    @Body() dto: SuggestTagDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.memesService.suggestTag(memeId, dto, userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Onay bekleyen (PENDING) meme yüklemesini doğrudan siler',
  })
  @ApiResponse({ status: 200, description: 'Onay bekleyen meme doğrudan silindi' })
  @ApiResponse({ status: 403, description: 'Sadece yükleyici silebilir' })
  async deletePending(
    @Param('id', ParseUUIDPipe) memeId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.memesService.deletePendingMeme(memeId, userId);
  }

  @Post(':id/delete-request')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Kullanıcının kendi memeini silme talebi oluşturması (İki aşamalı onay)',
  })
  @ApiResponse({ status: 201, description: 'Silme talebi oluşturuldu ve meme beklemeye alındı' })
  @ApiResponse({ status: 403, description: 'Sadece yükleyici talepte bulunabilir' })
  async createDeleteRequest(
    @Param('id', ParseUUIDPipe) memeId: string,
    @Body() dto: MemeDeleteRequestDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.memesService.createDeleteRequest(memeId, dto, userId);
  }
}
