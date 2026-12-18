import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './db/connect.js';
import { config } from './config.js';

await connectDatabase();
const app = createApp();
const server = app.listen(config.PORT, '0.0.0.0', () => {
  console.info(`Tracepath API listening on port ${config.PORT}`);
});

const shutdown = async (): Promise<void> => {
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
};

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
