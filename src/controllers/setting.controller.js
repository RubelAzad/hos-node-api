const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess, sendUpdated } = require('../utils/response');
const { recordAudit } = require('../services/audit.service');
const Setting = require('../models/Setting');

const list = asyncHandler(async (req, res) => {
  const rows = await Setting.find({}).sort({ key: 1 });
  return sendSuccess(res, rows, 'Settings fetched successfully');
});

const updateMany = asyncHandler(async (req, res) => {
  const settings = req.validated.settings || req.validated;
  if (!Array.isArray(settings)) throw new AppError('settings must be an array of {key, value}', 400);
  const updated = [];
  for (const s of settings) {
    const doc = await Setting.findOneAndUpdate(
      { key: s.key },
      { value: s.value, updatedBy: req.user.id },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: { isSystem: false } }
    );
    updated.push(doc);
  }
  await recordAudit({ user: req.user.id, action: 'UPDATE_SETTINGS', module: 'settings', body: settings, req });
  return sendUpdated(res, updated, 'Settings updated successfully');
});

const getByKey = asyncHandler(async (req, res, next) => {
  const setting = await Setting.findOne({ key: req.params.key });
  if (!setting) return next(new AppError('Setting not found', 404));
  return sendSuccess(res, setting, 'Setting fetched successfully');
});

module.exports = { list, updateMany, getByKey };
