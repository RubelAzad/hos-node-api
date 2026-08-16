const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const Permission = require('../models/Permission');

const list = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.module) filter.module = req.query.module;
  const rows = await Permission.find(filter).sort({ module: 1, key: 1 });
  return sendSuccess(res, rows, 'Permissions fetched successfully');
});

const grouped = asyncHandler(async (req, res) => {
  const rows = await Permission.find({}).sort({ module: 1, key: 1 });
  const groups = rows.reduce((acc, p) => {
    if (!acc[p.module]) acc[p.module] = [];
    acc[p.module].push(p);
    return acc;
  }, {});
  return sendSuccess(res, groups, 'Permissions grouped by module');
});

module.exports = { list, grouped };
