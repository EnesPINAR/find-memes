import {
  Controller,
  Get,
  Patch,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { SetNotificationReadDto } from './dto/set-notification-read.dto';
import { RegisterPushTokenDto } from './dto/register-push-token.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Users')
@Controller('api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mevcut kullanıcının detaylı profil ve istatistik bilgileri' })
  @ApiResponse({ status: 200, description: 'Kullanıcı profili ve sayaçlar' })
  async getMyProfile(@CurrentUser('id') userId: string) {
    return this.usersService.getProfile(userId);
  }

  @Patch('me/profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Profil bilgilerini güncelle (Biyografi, avatar, isim vb.)' })
  @ApiResponse({ status: 200, description: 'Güncellenmiş profil' })
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(userId, dto);
  }

  @Put('me/password')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Hesap şifresini değiştir' })
  @ApiResponse({ status: 200, description: 'Şifre başarıyla güncellendi' })
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(userId, dto);
  }

  @Delete('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Hesabı pasife al ve tüm aktiviteleri geçersiz kıl' })
  @ApiResponse({ status: 200, description: 'Hesap pasife alındı' })
  async deleteMyAccount(
    @CurrentUser('id') userId: string,
    @Body() dto: DeleteAccountDto,
  ) {
    return this.usersService.deleteAccount(userId, dto);
  }

  @Get('me/uploaded')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Kullanıcının yüklediği memeler ("Onay Bekliyor" rozeti dahil)',
  })
  @ApiResponse({ status: 200, description: 'Yüklenen memeler listesi' })
  async getUploadedMemes(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.usersService.getUploadedMemes(
      userId,
      page !== undefined ? Number(page) : undefined,
      limit !== undefined ? Number(limit) : undefined,
    );
  }

  @Get('me/starred')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Kullanıcının puan verdiği memeler ve verilen yıldız sayısı (userScore)',
  })
  @ApiResponse({ status: 200, description: 'Puanlanan memeler listesi' })
  async getStarredMemes(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.usersService.getStarredMemes(
      userId,
      page !== undefined ? Number(page) : undefined,
      limit !== undefined ? Number(limit) : undefined,
    );
  }

  @Get('me/saved')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kullanıcının kaydettiği memeler koleksiyonu' })
  @ApiResponse({ status: 200, description: 'Kaydedilen memeler listesi' })
  async getSavedMemes(
    @CurrentUser('id') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.usersService.getSavedMemes(
      userId,
      page !== undefined ? Number(page) : undefined,
      limit !== undefined ? Number(limit) : undefined,
    );
  }

  @Get('me/notifications')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kullanıcının bildirimlerini listele' })
  async getMyNotifications(@CurrentUser('id') userId: string) {
    return this.usersService.getNotifications(userId);
  }

  @Patch('me/notifications/:id/read')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bildirim okundu durumunu güncelle' })
  async setNotificationRead(
    @CurrentUser('id') userId: string,
    @Param('id') notificationId: string,
    @Body() body: SetNotificationReadDto,
  ) {
    return this.usersService.setNotificationRead(
      userId,
      notificationId,
      body?.isRead !== undefined ? Boolean(body.isRead) : true,
    );
  }

  @Post('me/notifications/read-all')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tüm bildirimleri okundu işaretle' })
  async markAllNotificationsRead(@CurrentUser('id') userId: string) {
    return this.usersService.markAllNotificationsRead(userId);
  }

  @Delete('me/notifications/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tek bir bildirimi sil' })
  async deleteNotification(
    @CurrentUser('id') userId: string,
    @Param('id') notificationId: string,
  ) {
    return this.usersService.deleteNotification(userId, notificationId);
  }

  @Delete('me/notifications')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tüm bildirimleri temizle' })
  async clearNotifications(@CurrentUser('id') userId: string) {
    return this.usersService.clearNotifications(userId);
  }

  @Get('me/blocked')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Engellenen kullanıcıları listele' })
  async getBlockedUsers(@CurrentUser('id') userId: string) {
    return this.usersService.getBlockedUsers(userId);
  }

  @Post('me/push-token')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cihazın Expo push bildirim tokenını kaydet' })
  async registerPushToken(
    @CurrentUser('id') userId: string,
    @Body() dto: RegisterPushTokenDto,
  ) {
    return this.usersService.registerPushToken(userId, dto.token);
  }

  @Delete('me/push-token')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cihazın Expo push bildirim tokenını kaldır' })
  async unregisterPushToken(@CurrentUser('id') userId: string) {
    return this.usersService.unregisterPushToken(userId);
  }

  @Post('block/:username')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kullanıcıyı engelle' })
  async blockUser(
    @CurrentUser('id') userId: string,
    @Param('username') username: string,
  ) {
    return this.usersService.blockUser(userId, username);
  }

  @Delete('block/:username')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Kullanıcı engelini kaldır' })
  async unblockUser(
    @CurrentUser('id') userId: string,
    @Param('username') username: string,
  ) {
    return this.usersService.unblockUser(userId, username);
  }

  @Get('public/:username/memes')
  @ApiOperation({ summary: 'Herkese açık profil memelerini sayfalı getir' })
  @ApiResponse({ status: 200, description: 'Sayfalı profil memeleri' })
  async getPublicProfileMemes(
    @Param('username') username: string,
    @Query('tab') tab?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const safeTab = tab === 'starred' || tab === 'saved' ? tab : 'uploaded';
    return this.usersService.getPublicProfileMemes(
      username,
      safeTab,
      page ? Number(page) : 1,
      limit ? Number(limit) : 24,
    );
  }

  @Get('public/:username')
  @ApiOperation({ summary: 'Kullanıcı adına göre herkese açık profil ve memeleri' })
  @ApiResponse({ status: 200, description: 'Herkese açık profil bilgileri' })
  async getPublicProfileAlias(@Param('username') username: string) {
    return this.usersService.getPublicProfile(username);
  }

  @Get(':username')
  @ApiOperation({ summary: 'Kullanıcı adına göre herkese açık profil' })
  @ApiResponse({ status: 200, description: 'Herkese açık profil bilgileri' })
  async getPublicProfile(@Param('username') username: string) {
    return this.usersService.getPublicProfile(username);
  }
}
