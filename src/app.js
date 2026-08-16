const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const { corsOptions } = require('./config/cors');
const { env } = require('./config/env');
const { globalLimiter } = require('./middleware/rateLimit.middleware');
const { notFound, errorHandler } = require('./middleware/error.middleware');
const routes = require('./routes');

const app = express();

app.set('trust proxy', 1);

app.disable('x-powered-by');
app.use(helmet());
app.use(cors(corsOptions));
app.use(compression());
if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  if (req.body) mongoSanitize.sanitize(req.body);
  if (req.params) mongoSanitize.sanitize(req.params);
  if (req.query) mongoSanitize.sanitize(req.query);
  next();
});
app.use(hpp());

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Hospital Management System API',
    data: {
      version: 'v1',
      docs: `${env.API_PREFIX}/health`,
    },
  });
});

app.use(env.API_PREFIX, globalLimiter, routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
