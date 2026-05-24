import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { AdminService } from './admin.service'
import { CurrentUser } from '../common/decorators/user.decorator'
import { Roles } from '../common/decorators/roles.decorator'

@ApiTags('admin')
@ApiBearerAuth()
@Roles('ADMIN', 'SUPER_ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('dashboard')
  async getDashboard() {
    return this.adminService.getDashboardStats()
  }

  @Get('users')
  async listUsers(@Query('page') page?: string, @Query('limit') limit?: string, @Query('search') search?: string, @Query('role') role?: string, @Query('status') status?: string) {
    return this.adminService.listUsers(page ? parseInt(page) : 1, limit ? parseInt(limit) : 20, search, role, status)
  }

  @Post('users/:id/suspend')
  async suspendUser(@Param('id') id: string, @Body() body: { reason: string }, @CurrentUser('sub') adminId: string) {
    return this.adminService.suspendUser(adminId, id, body.reason)
  }

  @Post('users/:id/activate')
  async activateUser(@Param('id') id: string, @CurrentUser('sub') adminId: string) {
    return this.adminService.activateUser(adminId, id)
  }

  @Get('fraud-alerts')
  async getFraudAlerts(@Query('riskLevel') riskLevel?: string) {
    return this.adminService.getFraudAlerts(1, 20, riskLevel)
  }

  @Get('deliveries')
  async getDeliveries(@Query('page') page?: string, @Query('status') status?: string) {
    return this.adminService.getDeliveries(page ? parseInt(page) : 1, 20, status)
  }
}
