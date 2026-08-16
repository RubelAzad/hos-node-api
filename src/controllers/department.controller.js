const crudController = require('../utils/crud');
const Department = require('../models/Department');

const crud = crudController({
  model: Department,
  modelName: 'Department',
  populate: [
    { path: 'hospital', select: 'name code' },
    { path: 'branch', select: 'name code' },
    { path: 'headDoctor', select: 'name specialization' },
  ],
  searchable: ['name', 'code'],
  exact: ['hospital', 'branch', 'status'],
});

module.exports = crud;
