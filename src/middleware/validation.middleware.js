const AppError = require('../utils/AppError');

const validate = (schema, source = 'body') => (req, res, next) => {
  const value = req[source];
  if (!value) return next(new AppError(`Invalid request: no ${source} provided`, 400));
  const { error, value: validated } = schema.validate(value, {
    abortEarly: false,
    stripUnknown: true,
    allowUnknown: true,
    convert: true,
  });
  if (error) {
    const details = error.details.map((d) => ({ field: d.path.join('.'), message: d.message }));
    return next(new AppError('Validation failed', 400, details));
  }
  req.validated = validated;
  if (source === 'body') req.body = validated;
  return next();
};

module.exports = { validate };
