import mongoose from 'mongoose';

export const connectDatabase = async (): Promise<boolean> => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.warn('[Database] MONGODB_URI is not defined. Skipping MongoDB connection.');
    return false;
  }

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(uri);
    console.log(`[Database] Connected to MongoDB: ${mongoose.connection.name}`);
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown connection error';
    console.error(`[Database] Connection failed: ${message}`);
    return false;
  }
};

export const getDatabaseStatus = (): 'connected' | 'connecting' | 'disconnecting' | 'disconnected' => {
  switch (mongoose.connection.readyState) {
    case 1:
      return 'connected';
    case 2:
      return 'connecting';
    case 3:
      return 'disconnecting';
    default:
      return 'disconnected';
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('[Database] MongoDB disconnected.');
});

mongoose.connection.on('error', (err) => {
  console.error('[Database] MongoDB error:', err.message);
});
