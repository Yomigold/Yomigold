import Joi from 'joi'

export function validate(config: Record<string, unknown>) {
  const schema = Joi.object({
    NODE_ENV: Joi.string().valid('development', 'staging', 'production').default('development'),
    PORT: Joi.number().default(3001),
    DATABASE_URL: Joi.string().required(),
    REDIS_HOST: Joi.string().default('localhost'),
    REDIS_PORT: Joi.number().default(6379),
    REDIS_PASSWORD: Joi.string().optional(),
    JWT_SECRET: Joi.string().min(32).required(),
    JWT_REFRESH_SECRET: Joi.string().min(32).required(),
    ALLOWED_ORIGINS: Joi.string().default('http://localhost:3000'),
    GOOGLE_MAPS_API_KEY: Joi.string().required(),
    PAYSTACK_SECRET_KEY: Joi.string().required(),
    PAYSTACK_PUBLIC_KEY: Joi.string().required(),
    FLUTTERWAVE_SECRET_KEY: Joi.string().optional(),
    FLUTTERWAVE_PUBLIC_KEY: Joi.string().optional(),
    AWS_REGION: Joi.string().optional(),
    AWS_S3_BUCKET: Joi.string().optional(),
    FIREBASE_PROJECT_ID: Joi.string().optional(),
    FIREBASE_PRIVATE_KEY: Joi.string().optional(),
    FIREBASE_CLIENT_EMAIL: Joi.string().optional(),
    TERMII_API_KEY: Joi.string().optional(), // Nigerian SMS OTP provider
    HMAC_SECRET: Joi.string().min(32).required(),
  })

  const { error, value } = schema.validate(config, { allowUnknown: true, abortEarly: false })

  if (error) {
    const missing = error.details.map((d) => d.message).join(', ')
    throw new Error(`Configuration validation failed: ${missing}`)
  }

  return value
}
