import app from './app.js';
import { initDb } from './config/initDb.js';

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    // Initialize Database
    await initDb();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    if (error instanceof Error) {
      console.error('Error stack:', error.stack);
    }
    process.exit(1);
  }
};

startServer();
