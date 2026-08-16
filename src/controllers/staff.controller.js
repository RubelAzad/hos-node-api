const crudController = require('../utils/crud');
const Staff = require('../models/Staff');

const crud = crudController({
  model: Staff,
  modelName: 'Staff',
  populate: [
    { path: 'user', select: 'name email status' },
    { path: 'hospital', select: 'name' },
    { path: 'branch', select: 'name' },
    { path: 'department', select: 'name' },
  ],
  searchable: ['name', 'email', 'phone', 'employeeId', 'designation'],
  exact: ['hospital', 'branch', 'department', 'status', 'designation'],
});

module.exports = crud;
