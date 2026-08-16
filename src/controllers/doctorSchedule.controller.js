const crudController = require('../utils/crud');
const DoctorSchedule = require('../models/DoctorSchedule');

const crud = crudController({
  model: DoctorSchedule,
  modelName: 'DoctorSchedule',
  populate: [
    { path: 'doctor', select: 'name specialization' },
    { path: 'hospital', select: 'name' },
    { path: 'branch', select: 'name' },
    { path: 'department', select: 'name' },
  ],
  searchable: [],
  exact: ['doctor', 'hospital', 'branch', 'department', 'dayOfWeek', 'isAvailable', 'status'],
});

module.exports = crud;
