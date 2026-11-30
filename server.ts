import 'dotenv/config';
import express from 'express';
import { apiRouter } from './server/routes/api';

const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || '127.0.0.1';

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port between 1 and 65535.');
}

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use('/api/v1', apiRouter);

app.listen(port, host, () => {
  console.info(`WAO API listening on http://${host}:${port}`);
});
