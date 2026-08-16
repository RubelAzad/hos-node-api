const mongoose = require('mongoose');
const { env } = require('./env');

const DEFAULT_DB_NAME = 'hospital_management';

function resolveUri() {
  let uri = env.MONGO_URI.trim();
  if (uri.endsWith('/')) uri = uri.slice(0, -1);

  const hasPath = /\/[^/]+$/.test(uri) && !uri.endsWith('.net') && !uri.endsWith('.mongodb.net');
  if (!hasPath) {
    uri = `${uri}/${env.MONGO_DB || DEFAULT_DB_NAME}`;
  }
  return uri;
}

const connectDB = async () => {
  const uri = resolveUri();
  const options = {
    serverSelectionTimeoutMS: 30000,
  };
  if (!uri.includes('@') && env.MONGODB_USERNAME && env.MONGODB_PASSWORD) {
    options.user = env.MONGODB_USERNAME;
    options.pass = env.MONGODB_PASSWORD;
  }
  const conn = await mongoose.connect(uri, options);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};

module.exports = { connectDB, resolveUri };
