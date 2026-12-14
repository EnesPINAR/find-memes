import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { CeoAnalyticsService } from './ceo-analytics.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminPermissionsDto } from './dto/update-admin-permissions.dto';
import {
  ApprovePendingMemeDto,
  RejectPendingMemeDto,
  RejectDeleteRequestDto,
  UpdateReportStatusDto,
  AdminUpdateMemeDto,
  AdminDeleteMemeDto,
} from './dto/admin-actions.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdminPermissionGuard } from '../../common/guards/admin-permission.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RequireAdminPermission } from '../../common/decorators/admin-permission.decorator';
import { Role, RequestStatus, ReportStatus } from '@prisma/client';

@ApiTags('Admin')
@Controller('api/admin')
@UseGuards(JwtAuthGuard, RolesGuard, AdminPermissionGuard)
@Roles(Role.ADMIN, Role.CEO)
@ApiBearerAuth()
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly ceoAnalyticsService: CeoAnalyticsService,
  ) {}

  @Get('stats')
  @ApiOperation({ summary: 'Admin genel istatistikleri ve kuyruk sayıları' })
  @ApiResponse({ status: 200, description: 'İstatistikler' })
  async getStats(@Req() req: any) {
    return this.adminService.getStats(req.user.role, req.user.adminPermissions);
  }

  @Get('history')
  @ApiOperation({ summary: 'Admin işlem geçmişi (onaylanan, silinen, eklenen etiketler, raporlar)' })
  @ApiResponse({ status: 200, description: 'İşlem geçmişi' })
  async getHistory(@Req() req: any) {
    return this.adminService.getHistory(req.user.id, req.user.role, req.user.adminPermissions);
  }

  // ==================== PENDING MEMES (UPLOAD REQUESTS) ====================

  @Get('pending-memes')
  @RequireAdminPermission('manageUploads')
  @ApiOperation({ summary: 'Onay bekleyen meme yüklemelerini listele' })
  @ApiResponse({ status: 200, description: 'Onay bekleyen memeler' })
  async getPendingMemes() {
    return this.adminService.getPendingMemes();
  }

  @Post('pending-memes/:id/approve')
  @RequireAdminPermission('manageUploads')
  @ApiOperation({ summary: 'Yüklenen memeyi onayla ve yayına al' })
  @ApiResponse({ status: 200, description: 'Meme onaylandı ve yayına alındı' })
  async approvePendingMeme(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto?: ApprovePendingMemeDto,
    @CurrentUser('id') adminUserId?: string,
  ) {
    return this.adminService.approvePendingMeme(id, dto, adminUserId);
  }

  @Post('pending-memes/:id/reject')
  @RequireAdminPermission('manageUploads')
  @ApiOperation({ summary: 'Yüklenen memeyi reddet' })
  @ApiResponse({ status: 200, description: 'Meme reddedildi' })
  async rejectPendingMeme(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body?: RejectPendingMemeDto,
    @CurrentUser('id') adminUserId?: string,
  ) {
    return this.adminService.rejectPendingMeme(id, body?.reason, adminUserId);
  }

  // ==================== DELETE REQUESTS ====================

  @Get('delete-requests')
  @RequireAdminPermission('manageDeletes')
  @ApiOperation({ summary: 'Silme talepleri onay kuyruğunu listele' })
  @ApiQuery({ name: 'status', enum: RequestStatus, required: false })
  async getDeleteRequests(@Query('status') status?: RequestStatus) {
    return this.adminService.getDeleteRequests(status);
  }

  @Post('delete-requests/:id/approve')
  @RequireAdminPermission('manageDeletes')
  @ApiOperation({
    summary: 'Meme silme talebini onayla (Meme DELETED olur, medya depolamadan silinir)',
  })
  @ApiResponse({ status: 200, description: 'Silme talebi onaylandı' })
  async approveDeleteRequest(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') adminUserId?: string,
  ) {
    return this.adminService.approveDeleteRequest(id, adminUserId);
  }

  @Post('delete-requests/:id/reject')
  @RequireAdminPermission('manageDeletes')
  @ApiOperation({
    summary: 'Meme silme talebini reddet (Meme tekrar ACTIVE olur)',
  })
  @ApiResponse({ status: 200, description: 'Silme talebi reddedildi' })
  async rejectDeleteRequest(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body?: RejectDeleteRequestDto,
    @CurrentUser('id') adminUserId?: string,
  ) {
    return this.adminService.rejectDeleteRequest(id, body?.note, adminUserId);
  }

  // ==================== SUGGESTED TAGS ====================

  @Get('suggested-tags')
  @RequireAdminPermission('manageTags')
  @ApiOperation({ summary: 'Önerilen etiketler onay kuyruğunu listele' })
  @ApiQuery({ name: 'status', enum: RequestStatus, required: false })
  async getSuggestedTags(@Query('status') status?: RequestStatus) {
    return this.adminService.getSuggestedTags(status);
  }

  @Post('suggested-tags/:id/approve')
  @RequireAdminPermission('manageTags')
  @ApiOperation({
    summary: 'Önerilen etiketi onayla (Tag oluşturulur ve meme ile ilişkilendirilir)',
  })
  @ApiResponse({ status: 200, description: 'Etiket onaylandı' })
  async approveSuggestedTag(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') adminUserId?: string,
  ) {
    return this.adminService.approveSuggestedTag(id, adminUserId);
  }

  @Post('suggested-tags/:id/reject')
  @RequireAdminPermission('manageTags')
  @ApiOperation({ summary: 'Önerilen etiketi reddet' })
  @ApiResponse({ status: 200, description: 'Etiket reddedildi' })
  async rejectSuggestedTag(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') adminUserId?: string,
  ) {
    return this.adminService.rejectSuggestedTag(id, adminUserId);
  }

  // ==================== REPORTS ====================

  @Get('reports')
  @RequireAdminPermission('manageReports')
  @ApiOperation({ summary: 'Kullanıcı şikayetlerini listele' })
  @ApiQuery({ name: 'status', enum: ReportStatus, required: false })
  async getReports(@Query('status') status?: ReportStatus) {
    return this.adminService.getReports(status);
  }

  @Patch('reports/:id/status')
  @RequireAdminPermission('manageReports')
  @ApiOperation({ summary: 'Şikayet durumunu güncelle (RESOLVED, DISMISSED)' })
  @ApiResponse({ status: 200, description: 'Şikayet durumu güncellendi' })
  async updateReportStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReportStatusDto,
    @CurrentUser('id') adminUserId?: string,
  ) {
    return this.adminService.updateReportStatus(
      id,
      dto.status,
      dto.dismissReason,
      adminUserId,
    );
  }

  @Post('reports/:id/remove-meme')
  @RequireAdminPermission('manageReports')
  @ApiOperation({ summary: 'Raporlanan memeyi yayından kaldır ve raporu çözüldü olarak kapat' })
  @ApiResponse({ status: 200, description: 'Meme yayından kaldırıldı' })
  async removeReportedMeme(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') adminUserId?: string,
  ) {
    return this.adminService.removeReportedMeme(id, adminUserId);
  }

  @Post('reports/:id/ban-user')
  @RequireAdminPermission('manageReports')
  @ApiOperation({ summary: 'Şikayet edilen memenin yükleyicisini yasakla ve memeyi kaldır' })
  @ApiResponse({ status: 200, description: 'Kullanıcı yasaklandı ve içerik kaldırıldı' })
  async banReportedUser(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') adminUserId?: string,
  ) {
    return this.adminService.banReportedUser(id, adminUserId);
  }

  // ==================== MEME MODERATION LOCK ====================

  @Post('memes/:id/lock')
  @RequireAdminPermission('manageUploads', 'manageDeletes', 'manageTags', 'manageReports')
  @ApiOperation({ summary: 'Meme moderasyon kilidi al' })
  async acquireMemeLock(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') adminUserId: string,
    @CurrentUser('username') adminUsername: string,
    @Body() body?: { action?: string },
  ) {
    return this.adminService.acquireMemeLock(id, adminUserId, adminUsername, body?.action);
  }

  @Delete('memes/:id/lock')
  @RequireAdminPermission('manageUploads', 'manageDeletes', 'manageTags', 'manageReports')
  @ApiOperation({ summary: 'Meme moderasyon kilidini bırak' })
  async releaseMemeLock(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') adminUserId: string,
  ) {
    return this.adminService.releaseMemeLock(id, adminUserId);
  }

  // ==================== EDIT MEME ====================

  @Patch('memes/:id')
  @RequireAdminPermission('manageUploads', 'manageTags', 'manageReports')
  @ApiOperation({ summary: 'Admin meme başlık ve etiketlerini düzenle' })
  @ApiResponse({ status: 200, description: 'Meme güncellendi' })
  async updateMeme(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminUpdateMemeDto,
    @CurrentUser('id') adminUserId: string,
  ) {
    return this.adminService.updateMeme(id, dto, adminUserId);
  }

  @Post('memes/:id/delete')
  @RequireAdminPermission('manageDeletes')
  @ApiOperation({ summary: 'Admin/CEO memeyi zorunlu silme sebebiyle doğrudan yayından kaldırır' })
  @ApiResponse({ status: 200, description: 'Meme silindi ve yönetici geçmişine kaydedildi' })
  async deleteMemeDirectly(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminDeleteMemeDto,
    @CurrentUser('id') adminUserId: string,
  ) {
    return this.adminService.deleteMemeDirectly(id, dto, adminUserId);
  }

  // ==================== CEO: ADMIN ACCOUNT MANAGEMENT ====================

  @Get('admins')
  @Roles(Role.CEO)
  @ApiOperation({ summary: 'Yönetici (Admin & CEO) hesaplarını listele (Sadece CEO)' })
  @ApiResponse({ status: 200, description: 'Yönetici hesap listesi' })
  async getAdminAccounts() {
    return this.adminService.getAdminAccounts();
  }

  @Post('admins')
  @Roles(Role.CEO)
  @ApiOperation({ summary: 'Yeni Admin hesabı oluştur (Sadece CEO)' })
  @ApiResponse({ status: 201, description: 'Yeni admin hesabı oluşturuldu' })
  async createAdminAccount(@Body() dto: CreateAdminDto) {
    return this.adminService.createAdminAccount(dto);
  }

  @Get('ceo-analytics')
  @Roles(Role.CEO)
  @ApiOperation({ summary: 'CEO kullanıcı istatistikleri ve kullanım alışkanlıkları (Sadece CEO)' })
  @ApiResponse({ status: 200, description: 'CEO analitik verileri' })
  async getCeoAnalytics(@Query('days') days?: string) {
    return this.ceoAnalyticsService.getAnalytics(days ? Number(days) : 30);
  }

  @Patch('admins/:id/permissions')
  @Roles(Role.CEO)
  @ApiOperation({ summary: 'Admin hesabının yetkilerini güncelle (Sadece CEO)' })
  @ApiResponse({ status: 200, description: 'Admin yetkileri güncellendi' })
  async updateAdminPermissions(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAdminPermissionsDto,
  ) {
    return this.adminService.updateAdminPermissions(id, dto);
  }
}
