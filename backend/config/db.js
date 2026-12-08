const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 500;

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 * Retries briefly on transient TLS/network errors; never hardcodes credentials.
 * @returns {Promise<typeof mongoose>}
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables (.env)');
  }

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const conn = await mongoose.connect(mongoUri);
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    } catch (error) {
      const isLastAttempt = attempt === MAX_RETRIES;
      const isTransientTls =
        error.message && error.message.includes('tlsv1 alert internal error');

      if (!isLastAttempt && isTransientTls) {
        await mongoose.disconnect().catch(() => {});
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
        continue;
      }

      console.error(`MongoDB connection error: ${error.message}`);
      throw error;
    }
  }
};

module.exports = connectDB;
