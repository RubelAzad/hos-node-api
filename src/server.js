const { env } = require('./config/env');
const { connectDB } = require('./config/database');
const app = require('./app');

let server;

const start = async () => {
  try {
    await connectDB();
    server = app.listen(env.PORT, () => {
      console.log(`Hospital API server running on port ${env.PORT} (${env.NODE_ENV})`);
      console.log(`API base URL: http://localhost:${env.PORT}${env.API_PREFIX}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

const shutdown = (signal) => {
  console.log(`${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(() => {
      console.log('HTTP server closed');
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  } else {
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('UNHANDLED REJECTION:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION:', err);
});

start();
