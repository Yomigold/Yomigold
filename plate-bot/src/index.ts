import express from 'express';
import { config } from './config.js';
import { logger } from './lib/logger.js';

// Phase 1 (Foundation): just enough to prove the service boots against a
// validated config. Webhook mount (Phase 3) and cron registration (Phase 5)
// attach to this app in later phases — not built yet, per the blueprint's
// "build in phase order" rule.

const app = express();
app.use(express.json());

app.get('/healthz', (_req, res) => {
  res.json({ status: 'ok', service: 'plate-bot' });
});

app.listen(config.PORT, () => {
  logger.info(`Plate Bot listening on port ${config.PORT}`, { tz: config.TZ });
});
