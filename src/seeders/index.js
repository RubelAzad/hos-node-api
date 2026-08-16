const { connectDB } = require('../config/database');
const Permission = require('../models/Permission');
const Role = require('../models/Role');
const User = require('../models/User');
const Hospital = require('../models/Hospital');
const Branch = require('../models/Branch');
const Department = require('../models/Department');
const Doctor = require('../models/Doctor');
const MedicineCategory = require('../models/MedicineCategory');
const Medicine = require('../models/Medicine');
const LabCategory = require('../models/LabCategory');
const LabTest = require('../models/LabTest');
const Ward = require('../models/Ward');
const Room = require('../models/Room');
const Bed = require('../models/Bed');
const Supplier = require('../models/Supplier');
const Setting = require('../models/Setting');
const { env } = require('../config/env');
const { PERMISSIONS, ROLES } = require('./data');

const fresh = process.argv.includes('--fresh');
const sample = process.argv.includes('--sample');

const syncPermissions = async () => {
  if (fresh) await Permission.deleteMany({});
  let created = 0;
  for (const p of PERMISSIONS) {
    const existing = await Permission.findOne({ key: p.key });
    if (!existing) {
      await Permission.create({ ...p, isSystem: true });
      created += 1;
    }
  }
  console.log(`Permissions synced (${created} new, ${PERMISSIONS.length} total)`);
};

const syncRoles = async () => {
  if (fresh) await Role.deleteMany({});
  for (const role of ROLES) {
    await Role.findOneAndUpdate(
      { key: role.key },
      { $setOnInsert: { ...role } },
      { upsert: true, returnDocument: 'after' }
    );
  }
  console.log(`Roles synced (${ROLES.length} system roles)`);
};

const seedAdmin = async () => {
  const role = await Role.findOne({ key: 'super_admin' });
  const email = env.ADMIN_EMAIL.toLowerCase().trim();
  let admin = await User.findOne({ email });
  if (!admin) {
    admin = await User.create({
      name: env.ADMIN_NAME,
      email,
      phone: env.ADMIN_PHONE || '',
      password: env.ADMIN_PASSWORD,
      roles: role ? [role._id] : [],
      status: 'active',
    });
    console.log(`Super admin created: ${email} / ${env.ADMIN_PASSWORD}`);
  } else {
    if (fresh || process.argv.includes('--reset-admin')) {
      admin.password = env.ADMIN_PASSWORD;
      admin.status = 'active';
      if (!admin.roles.some((r) => String(r) === String(role._id))) admin.roles.push(role._id);
      await admin.save();
      console.log(`Super admin reset: ${email}`);
    } else {
      console.log(`Super admin already exists: ${email}`);
    }
  }
  return admin;
};

const seedSample = async (admin) => {
  const hospital = await Hospital.create({
    name: 'City General Hospital',
    code: 'CGH',
    email: 'info@citygeneral.com',
    phone: '+1 555 0100',
    isDefault: true,
    status: 'active',
    createdBy: admin._id,
  });
  console.log('Sample hospital created');

  const branch = await Branch.create({
    hospital: hospital._id,
    name: 'Main Branch',
    code: 'CGH-MAIN',
    isDefault: true,
    status: 'active',
    createdBy: admin._id,
  });

  const deptDefs = ['Cardiology', 'Pediatrics', 'Orthopedics', 'Neurology', 'General Medicine', 'Emergency'];
  const departments = [];
  for (const name of deptDefs) {
    const d = await Department.create({
      hospital: hospital._id,
      branch: branch._id,
      name,
      code: name.replace(/\s+/g, '_').toUpperCase(),
      status: 'active',
      createdBy: admin._id,
    });
    departments.push(d);
  }
  console.log('Sample departments created');

  const docNames = [
    ['Dr. Sarah Mitchell', 'Cardiology', 'Interventional Cardiology'],
    ['Dr. James Carter', 'Pediatrics', 'Pediatric Care'],
    ['Dr. Emily Watson', 'Orthopedics', 'Joint Replacement'],
    ['Dr. Robert Hayes', 'General Medicine', 'Internal Medicine'],
  ];
  const doctors = [];
  for (let i = 0; i < docNames.length; i += 1) {
    const dept = departments.find((d) => d.name === docNames[i][1]);
    const doc = await Doctor.create({
      hospital: hospital._id,
      branch: branch._id,
      departments: dept ? [dept._id] : [],
      employeeId: `DOC-${1000 + i}`,
      name: docNames[i][0],
      email: `dr${i + 1}@citygeneral.com`,
      phone: `+1 555 01${i}0`,
      gender: i % 2 === 0 ? 'female' : 'male',
      specialization: docNames[i][2],
      qualification: ['MD'],
      consultationFee: 100 + i * 25,
      status: 'active',
      createdBy: admin._id,
    });
    doctors.push(doc);
  }
  console.log('Sample doctors created');

  const medCategories = await MedicineCategory.insertMany([
    { name: 'Analgesics', status: 'active', createdBy: admin._id },
    { name: 'Antibiotics', status: 'active', createdBy: admin._id },
    { name: 'Cardiovascular', status: 'active', createdBy: admin._id },
  ]);
  await Medicine.insertMany([
    { name: 'Paracetamol 500mg', genericName: 'Paracetamol', category: medCategories[0]._id, unit: 'tablet', price: 2.5, costPrice: 1.2, stock: 500, reorderLevel: 100, requiresPrescription: false, status: 'active', createdBy: admin._id },
    { name: 'Amoxicillin 250mg', genericName: 'Amoxicillin', category: medCategories[1]._id, unit: 'capsule', price: 5.0, costPrice: 2.4, stock: 300, reorderLevel: 80, requiresPrescription: true, status: 'active', createdBy: admin._id },
    { name: 'Aspirin 75mg', genericName: 'Aspirin', category: medCategories[2]._id, unit: 'tablet', price: 3.0, costPrice: 1.5, stock: 200, reorderLevel: 60, requiresPrescription: false, status: 'active', createdBy: admin._id },
    { name: 'Metformin 500mg', genericName: 'Metformin', category: medCategories[1]._id, unit: 'tablet', price: 4.0, costPrice: 1.8, stock: 40, reorderLevel: 50, requiresPrescription: true, status: 'active', createdBy: admin._id },
  ]);
  await Supplier.create({ name: 'MedSupply Co.', code: 'MS-01', contactPerson: 'John Doe', phone: '+1 555 0200', status: 'active', createdBy: admin._id });
  console.log('Sample pharmacy data created');

  const labCats = await LabCategory.insertMany([
    { name: 'Hematology', status: 'active', createdBy: admin._id },
    { name: 'Biochemistry', status: 'active', createdBy: admin._id },
  ]);
  await LabTest.insertMany([
    { name: 'Complete Blood Count', code: 'CBC', category: labCats[0]._id, specimenType: 'blood', price: 15, status: 'active', createdBy: admin._id },
    { name: 'Blood Glucose', code: 'GLU', category: labCats[1]._id, specimenType: 'blood', unit: 'mg/dL', referenceRange: '70-99', price: 8, status: 'active', createdBy: admin._id },
    { name: 'Lipid Profile', code: 'LIP', category: labCats[1]._id, specimenType: 'blood', price: 20, status: 'active', createdBy: admin._id },
  ]);
  console.log('Sample laboratory data created');

  const ward = await Ward.create({ name: 'General Ward A', code: 'WA', department: departments[4]._id, capacity: 10, status: 'active', createdBy: admin._id });
  const room1 = await Room.create({ ward: ward._id, roomNumber: 'A-101', roomType: 'general', capacity: 2, chargePerDay: 50, status: 'active', createdBy: admin._id });
  const room2 = await Room.create({ ward: ward._id, roomNumber: 'A-102', roomType: 'private', capacity: 1, chargePerDay: 150, status: 'active', createdBy: admin._id });
  await Bed.insertMany([
    { ward: ward._id, room: room1._id, bedNumber: 'A-101-1', status: 'available', createdBy: admin._id },
    { ward: ward._id, room: room1._id, bedNumber: 'A-101-2', status: 'available', createdBy: admin._id },
    { ward: ward._id, room: room2._id, bedNumber: 'A-102-1', status: 'available', createdBy: admin._id },
  ]);
  console.log('Sample ward/room/bed created');

  await Setting.insertMany([
    { key: 'hospital_name', value: 'City General Hospital', type: 'string', description: 'Hospital display name', isSystem: false },
    { key: 'currency', value: 'USD', type: 'string', description: 'Default currency', isSystem: true },
    { key: 'default_consultation_fee', value: 100, type: 'number', description: 'Default consultation fee', isSystem: false },
    { key: 'enable_online_appointments', value: true, type: 'boolean', description: 'Allow patients to book online', isSystem: false },
  ], { ordered: false });
  console.log('Sample settings created');

  console.log('Sample data seeded.');
};

const run = async () => {
  try {
    await connectDB();
    await syncPermissions();
    await syncRoles();
    const admin = await seedAdmin();
    if (sample) {
      if (fresh) {
        await Promise.all([
          Hospital.deleteMany({}),
          Branch.deleteMany({}),
          Department.deleteMany({}),
          Doctor.deleteMany({}),
          MedicineCategory.deleteMany({}),
          Medicine.deleteMany({}),
          LabCategory.deleteMany({}),
          LabTest.deleteMany({}),
          Ward.deleteMany({}),
          Room.deleteMany({}),
          Bed.deleteMany({}),
          Supplier.deleteMany({}),
          Setting.deleteMany({}),
        ]);
      }
      await seedSample(admin);
    }
    console.log('Seeding completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
};

run();
