const crudController = require('../utils/crud');
const Insurance = require('../models/Insurance');

const crud = crudController({
  model: Insurance,
  modelName: 'Insurance',
  populate: [{ path: 'patient', select: 'patientId name phone' }],
  searchable: ['provider', 'policyNumber'],
  exact: ['patient', 'status'],
});

module.exports = crud;
