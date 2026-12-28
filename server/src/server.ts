// Load environment variables before anything else imports process.env.
import 'dotenv/config';
import { createApp } from './app';
import { connectDB } from './config/db';
import { validateEnv } from './config/env';

validateEnv();

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI as string;

async function start(): Promise<void> {
  try {
    await connectDB(MONGODB_URI);
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`[server] API listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[server] Failed to start:', err);
    process.exit(1);
  }
}

void start();
