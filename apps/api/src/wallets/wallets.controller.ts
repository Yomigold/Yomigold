import { Controller, Get, Post, Body, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { WalletsService } from './wallets.service'
import { CurrentUser } from '../common/decorators/user.decorator'

@ApiTags('wallets')
@ApiBearerAuth()
@Controller('wallets')
export class WalletsController {
  constructor(private walletsService: WalletsService) {}

  @Get('balance')
  async getBalance(@CurrentUser('sub') userId: string) {
    return this.walletsService.getBalance(userId)
  }

  @Get('transactions')
  async getTransactions(@CurrentUser('sub') userId: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.walletsService.getTransactions(userId, page ? parseInt(page) : 1, limit ? parseInt(limit) : 20)
  }

  @Post('withdraw')
  async withdraw(
    @CurrentUser('sub') userId: string,
    @Body() body: { amountKobo: number; bankCode: string; accountNumber: string; accountName: string },
  ) {
    return this.walletsService.initiateWithdrawal(userId, body.amountKobo, { bankCode: body.bankCode, accountNumber: body.accountNumber, accountName: body.accountName })
  }
}
