import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../common/prisma/prisma.service'

@Injectable()
export class WalletsService {
  constructor(private prisma: PrismaService) {}

  async getBalance(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException('Wallet not found')
    return {
      balanceKobo: Number(wallet.balanceKobo),
      ledgerBalanceKobo: Number(wallet.ledgerBalance),
      currency: wallet.currency,
    }
  }

  async getTransactions(userId: string, page = 1, limit = 20) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException()

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where: { walletId: wallet.id },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.transaction.count({ where: { walletId: wallet.id } }),
    ])

    return {
      data: transactions.map(t => ({ ...t, amountKobo: Number(t.amountKobo), balanceAfterKobo: Number(t.balanceAfterKobo) })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    }
  }

  async fundWallet(userId: string, amountKobo: number, reference: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException()

    const newBalance = Number(wallet.balanceKobo) + amountKobo
    await this.prisma.$transaction(async (tx) => {
      await tx.wallet.update({ where: { id: wallet.id }, data: { balanceKobo: newBalance } })
      await tx.transaction.create({
        data: {
          walletId: wallet.id,
          type: 'DEPOSIT',
          amountKobo,
          balanceAfterKobo: newBalance,
          reference,
          description: 'Wallet top-up',
        },
      })
    })

    return { newBalanceKobo: newBalance }
  }

  async initiateWithdrawal(userId: string, amountKobo: number, bankDetails: { bankCode: string; accountNumber: string; accountName: string }) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } })
    if (!wallet) throw new NotFoundException()
    if (Number(wallet.balanceKobo) < amountKobo) throw new BadRequestException('Insufficient balance')

    // Real implementation would call Paystack Transfer API
    return { success: true, message: 'Withdrawal initiated', amountKobo }
  }
}
