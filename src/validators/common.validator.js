const Joi = require('joi');

const objectId = () => Joi.string().regex(/^[0-9a-fA-F]{24}$/).message('{{#label}} must be a valid ObjectId');

const paginationQuery = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
  search: Joi.string().max(100),
  sortBy: Joi.string(),
  sortOrder: Joi.string().valid('asc', 'desc'),
});

const idParams = Joi.object({
  id: objectId().required(),
});

const docIdParams = Joi.object({
  id: objectId().required(),
  docId: objectId().required(),
});

const passwordPolicy = Joi.string()
  .min(8)
  .max(72)
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])/)
  .message('Password must be at least 8 characters and include uppercase, lowercase, number and special character');

module.exports = { objectId, paginationQuery, idParams, docIdParams, passwordPolicy };
