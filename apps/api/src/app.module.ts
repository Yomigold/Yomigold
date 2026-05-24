import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { ThrottlerModule } from '@nestjs/throttler'
import { ScheduleModule } from '@nestjs/schedule'
import { BullModule } from '@nestjs/bull'
import { PrismaModule } from './common/prisma/prisma.module'
import { AuthModule } from './auth/auth.module'
import { UsersModule } from './users/users.module'
import { DriversModule } from './drivers/drivers.module'
import { DeliveriesModule } from './deliveries/deliveries.module'
import { PricingModule } from './pricing/pricing.module'
import { NegotiationModule } from './negotiation/negotiation.module'
import { TrackingModule } from './tracking/tracking.module'
import { PaymentsModule } from './payments/payments.module'
import { WalletsModule } from './wallets/wallets.module'
import { NotificationsModule } from './notifications/notifications.module'
import { AdminModule } from './admin/admin.module'
import { SupportModule } from './support/support.module'
import { ChatModule } from './chat/chat.module'
import { RealtimeModule } from './realtime/realtime.module'
import { validate } from './common/config/env.validation'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate,
      envFilePath: ['.env.local', '.env'],
    }),

    // Rate limiting — global protection
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          name: 'short',
          ttl: 1000,
          limit: 20,
        },
        {
          name: 'medium',
          ttl: 60000,
          limit: 100,
        },
        {
          name: 'long',
          ttl: 900000, // 15 minutes
          limit: 500,
        },
      ],
    }),

    // Job queues for async operations
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        redis: {
          host: config.get('REDIS_HOST', 'localhost'),
          port: config.get<number>('REDIS_PORT', 6379),
          password: config.get('REDIS_PASSWORD'),
        },
      }),
    }),

    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    UsersModule,
    DriversModule,
    DeliveriesModule,
    PricingModule,
    NegotiationModule,
    TrackingModule,
    PaymentsModule,
    WalletsModule,
    NotificationsModule,
    AdminModule,
    SupportModule,
    ChatModule,
    RealtimeModule,
  ],
})
export class AppModule {}
