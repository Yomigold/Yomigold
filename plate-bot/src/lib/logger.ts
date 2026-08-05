// Minimal structured logger. Per the blueprint: never log a full phone
// number at info level — callers should redact/truncate before passing a
// phone number in `meta`.

type Level = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_RANK: Record<Level, number> = { debug: 0, info: 1, warn: 2, error: 3 };

function configuredLevel(): Level {
  const raw = (process.env.LOG_LEVEL ?? 'info').toLowerCase();
  return raw in LEVEL_RANK ? (raw as Level) : 'info';
}

function emit(level: Level, message: string, meta?: Record<string, unknown>) {
  if (LEVEL_RANK[level] < LEVEL_RANK[configuredLevel()]) return;
  const line = { timestamp: new Date().toISOString(), level, message, ...meta };
  (level === 'error' ? console.error : console.log)(JSON.stringify(line));
}

export const logger = {
  debug: (message: string, meta?: Record<string, unknown>) => emit('debug', message, meta),
  info: (message: string, meta?: Record<string, unknown>) => emit('info', message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => emit('warn', message, meta),
  error: (message: string, meta?: Record<string, unknown>) => emit('error', message, meta),
};
