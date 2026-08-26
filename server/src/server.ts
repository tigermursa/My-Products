// Load environment variables before anything else imports process.env.
import 'dotenv/config';
import { createApp } from './app';
import { connectDB } from './config/db';

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/product-vault';

if (!process.env.JWT_SECRET) {
  console.warn(
    '[server] Warning: JWT_SECRET is not set — sign up and login will fail until you add it to .env.',
  );
}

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
