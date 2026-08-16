const asyncHandler = require('./asyncHandler');
const AppError = require('./AppError');
const { sendSuccess, sendCreated, sendUpdated, sendDeleted } = require('./response');
const { getPagination, getPaginationMeta } = require('./pagination');
const { recordAudit } = require('../services/audit.service');

const crudController = ({
  model,
  modelName,
  populate = [],
  searchable = [],
  exact = [],
  range = [],
  boolean = [],
  sort = { createdAt: -1 },
  ownScope = null,
  preCreate = null,
  preUpdate = null,
  beforeRespond = null,
}) => {
  const applyScope = (req) => {
    const base = {};
    if (ownScope) return { ...base, ...ownScope(req) };
    return base;
  };

  const list = asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = { ...applyScope(req) };

    if (req.query.search && searchable.length) {
      const regex = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = searchable.map((f) => ({ [f]: regex }));
    }
    exact.forEach((f) => {
      if (req.query[f] !== undefined && req.query[f] !== '') filter[f] = req.query[f];
    });
    boolean.forEach((f) => {
      if (req.query[f] !== undefined && req.query[f] !== '') filter[f] = req.query[f] === 'true';
    });
    range.forEach((f) => {
      if (req.query[f] !== undefined && req.query[f] !== '') {
        const parts = String(req.query[f]).split(',');
        const cond = {};
        if (parts[0]) cond.$gte = new Date(parts[0]);
        if (parts[1]) cond.$lte = new Date(parts[1]);
        if (Object.keys(cond).length) filter[f] = cond;
      }
    });

    const [total, rows] = await Promise.all([
      model.countDocuments(filter),
      model.find(filter).populate(populate).sort(sort).skip(skip).limit(limit),
    ]);

    let data = rows;
    if (beforeRespond) data = rows.map((r) => beforeRespond(r, req));
    return sendSuccess(res, data, `${modelName} fetched successfully`, 200, getPaginationMeta(total, page, limit));
  });

  const get = asyncHandler(async (req, res, next) => {
    const doc = await model.findById(req.params.id).populate(populate);
    if (!doc) return next(new AppError(`${modelName} not found`, 404));
    if (ownScope) {
      const scoped = applyScope(req);
      const keys = Object.keys(scoped);
      for (const k of keys) {
        if (String(doc[k]) !== String(scoped[k])) return next(new AppError('Access denied to this resource', 403));
      }
    }
    return sendSuccess(res, doc, `${modelName} fetched successfully`);
  });

  const create = asyncHandler(async (req, res) => {
    const body = preCreate ? await preCreate(req) : req.validated || req.body;
    const doc = await model.create(body);
    if (preCreate) {
      Object.assign(doc, body);
      await doc.save();
    }
    await recordAudit({ user: req.user.id, action: 'CREATE', module: modelName, resourceType: modelName, resourceId: doc._id, body, req });
    return sendCreated(res, doc, `${modelName} created successfully`);
  });

  const update = asyncHandler(async (req, res, next) => {
    const doc = await model.findById(req.params.id);
    if (!doc) return next(new AppError(`${modelName} not found`, 404));
    if (ownScope) {
      const scoped = applyScope(req);
      for (const k of Object.keys(scoped)) {
        if (String(doc[k]) !== String(scoped[k])) return next(new AppError('Access denied to this resource', 403));
      }
    }
    const body = preUpdate ? await preUpdate(req, doc) : req.validated || req.body;
    Object.assign(doc, body);
    await doc.save();
    await recordAudit({ user: req.user.id, action: 'UPDATE', module: modelName, resourceType: modelName, resourceId: doc._id, body, req });
    return sendUpdated(res, doc, `${modelName} updated successfully`);
  });

  const remove = asyncHandler(async (req, res, next) => {
    const doc = await model.findById(req.params.id);
    if (!doc) return next(new AppError(`${modelName} not found`, 404));
    if (ownScope) {
      const scoped = applyScope(req);
      for (const k of Object.keys(scoped)) {
        if (String(doc[k]) !== String(scoped[k])) return next(new AppError('Access denied to this resource', 403));
      }
    }
    await doc.softDelete(req.user.id);
    await recordAudit({ user: req.user.id, action: 'DELETE', module: modelName, resourceType: modelName, resourceId: doc._id, body: { _id: doc._id }, req });
    return sendDeleted(res, `${modelName} deleted successfully`);
  });

  const restore = asyncHandler(async (req, res, next) => {
    const doc = await model.findByIdAndUpdate(req.params.id, { deletedAt: null, deletedBy: null }, { returnDocument: 'after' });
    if (!doc) return next(new AppError(`${modelName} not found`, 404));
    return sendSuccess(res, doc, `${modelName} restored successfully`);
  });

  return { list, get, create, update, remove, restore };
};

module.exports = crudController;
