import { NestFactory } from '@nestjs/core'
import { ValidationPipe, VersioningType } from '@nestjs/common'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { ConfigService } from '@nestjs/config'
import helmet from 'helmet'
import compression from 'compression'
import { AppModule } from './app.module'
import { HttpExceptionFilter } from './common/filters/http-exception.filter'
import { ResponseInterceptor } from './common/interceptors/response.interceptor'
import { LoggingInterceptor } from './common/interceptors/logging.interceptor'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug'],
  })

  const config = app.get(ConfigService)
  const PORT = config.get<number>('PORT', 3001)
  const NODE_ENV = config.get<string>('NODE_ENV', 'development')

  // Security headers
  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: NODE_ENV === 'production',
    }),
  )

  // Compression
  app.use(compression())

  // CORS — tightly scoped in production
  app.enableCors({
    origin: config.get<string>('ALLOWED_ORIGINS', 'http://localhost:3000').split(','),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Signature', 'X-Device-Id'],
    credentials: true,
  })

  // API versioning
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' })

  // Global prefix
  app.setGlobalPrefix('api')

  // Global pipes — server-side validation, never trust client
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,          // strip unknown properties
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  )

  // Global filters
  app.useGlobalFilters(new HttpExceptionFilter())

  // Global interceptors
  app.useGlobalInterceptors(new ResponseInterceptor(), new LoggingInterceptor())

  // Swagger — only in non-production
  if (NODE_ENV !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('SURF LOGISTICS API')
      .setDescription('African Freight & Dispatch Marketplace — Production API')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('auth', 'Authentication & OTP')
      .addTag('deliveries', 'Booking & Delivery management')
      .addTag('pricing', 'Freight pricing engine')
      .addTag('negotiation', 'Price negotiation system')
      .addTag('tracking', 'Real-time GPS tracking')
      .addTag('payments', 'Paystack/Flutterwave payments')
      .addTag('wallets', 'Driver/customer wallets')
      .addTag('admin', 'Admin operations')
      .build()

    const document = SwaggerModule.createDocument(app, swaggerConfig)
    SwaggerModule.setup('api/docs', app, document)
  }

  await app.listen(PORT, '0.0.0.0')
  console.log(`\n🏄 SURF LOGISTICS API running on port ${PORT}`)
  console.log(`📖 Swagger docs: http://localhost:${PORT}/api/docs\n`)
}

bootstrap()
