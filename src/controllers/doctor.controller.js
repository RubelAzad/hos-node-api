const crudController = require('../utils/crud');
const Doctor = require('../models/Doctor');

const crud = crudController({
  model: Doctor,
  modelName: 'Doctor',
  populate: [
    { path: 'user', select: 'name email status' },
    { path: 'hospital', select: 'name' },
    { path: 'branch', select: 'name' },
    { path: 'departments', select: 'name code' },
  ],
  searchable: ['name', 'email', 'phone', 'specialization', 'employeeId', 'licenseNumber'],
  exact: ['hospital', 'branch', 'status', 'specialization'],
});

module.exports = crud;
