const crudController = require('../utils/crud');
const Hospital = require('../models/Hospital');
const Branch = require('../models/Branch');

const hospitalCrud = crudController({
  model: Hospital,
  modelName: 'Hospital',
  searchable: ['name', 'code', 'email'],
  exact: ['status', 'isDefault'],
});

const branchCrud = crudController({
  model: Branch,
  modelName: 'Branch',
  populate: [{ path: 'hospital', select: 'name code' }],
  searchable: ['name', 'code', 'email'],
  exact: ['hospital', 'status', 'isDefault'],
});

module.exports = {
  hospital: hospitalCrud,
  branch: branchCrud,
};
