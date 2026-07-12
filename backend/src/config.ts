import dotenv from 'dotenv'
import type { AppConfig } from './types.js'

dotenv.config()

function numberFromEnv(name: string, fallback: number): number {
  const value = process.env[name]
  if (!value) return fallback

  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive number`)
  }

  return parsed
}

export function loadConfig(): AppConfig {
  const openaiApiKey = process.env.OPENAI_API_KEY
  if (!openaiApiKey) {
    throw new Error('OPENAI_API_KEY is required for backend analysis')
  }

  return {
    openaiApiKey,
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
    maxImageBytes: numberFromEnv('MAX_IMAGE_BYTES', 10 * 1024 * 1024),
    openaiTimeoutMs: numberFromEnv('OPENAI_TIMEOUT_MS', 45_000),
    port: numberFromEnv('PORT', 3000),
  }
}
