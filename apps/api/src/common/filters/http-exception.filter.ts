import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import { Request, Response } from 'express'
import { Prisma } from '@prisma/client'

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name)

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest<Request>()

    let status = HttpStatus.INTERNAL_SERVER_ERROR
    let message = 'Internal server error'
    let errors: Array<{ field?: string; code: string; message: string }> = []

    if (exception instanceof HttpException) {
      status = exception.getStatus()
      const exceptionResponse = exception.getResponse()

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse
      } else if (typeof exceptionResponse === 'object') {
        const resp = exceptionResponse as Record<string, unknown>
        message = (resp.message as string) || message
        // class-validator error format
        if (Array.isArray(resp.message)) {
          message = 'Validation failed'
          errors = (resp.message as string[]).map((m) => ({
            code: 'VALIDATION_ERROR',
            message: m,
          }))
        }
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT
        message = 'Resource already exists'
        errors = [{ code: 'DUPLICATE_ENTRY', message: `Duplicate value on ${exception.meta?.target}` }]
      } else if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND
        message = 'Resource not found'
        errors = [{ code: 'NOT_FOUND', message: 'The requested resource does not exist' }]
      }
    } else if (exception instanceof Error) {
      this.logger.error(`Unhandled error: ${exception.message}`, exception.stack)
      // Don't leak internal error details in production
      if (process.env.NODE_ENV === 'production') {
        message = 'An unexpected error occurred'
      } else {
        message = exception.message
      }
    }

    response.status(status).json({
      success: false,
      message,
      errors: errors.length > 0 ? errors : undefined,
      path: request.url,
      timestamp: new Date().toISOString(),
    })
  }
}
