const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendSuccess, sendCreated, sendUpdated, sendDeleted } = require('../utils/response');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const { recordAudit } = require('../services/audit.service');
const Medicine = require('../models/Medicine');
const MedicineCategory = require('../models/MedicineCategory');
const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');
const PharmacySale = require('../models/PharmacySale');
const Prescription = require('../models/Prescription');

const medicineCrud = {
  list: asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.search) {
      const regex = new RegExp(req.query.search, 'i');
      filter.$or = [{ name: regex }, { genericName: regex }, { brandName: regex }, { code: regex }];
    }
    if (req.query.category) filter.category = req.query.category;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.lowStock === 'true') filter.$expr = { $lte: ['$stock', '$reorderLevel'] };
    if (req.query.expiringSoon === 'true') {
      const soon = new Date(Date.now() + 90 * 86400000);
      filter.expiryDate = { $lte: soon, $gte: new Date() };
    }
    const [total, rows] = await Promise.all([
      Medicine.countDocuments(filter),
      Medicine.find(filter)
        .populate('category', 'name')
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit),
    ]);
    return sendSuccess(res, rows, 'Medicines fetched successfully', 200, getPaginationMeta(total, page, limit));
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await Medicine.findById(req.params.id).populate('category', 'name');
    if (!doc) return next(new AppError('Medicine not found', 404));
    return sendSuccess(res, doc, 'Medicine fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const doc = await Medicine.create({ ...req.validated, createdBy: req.user.id });
    await recordAudit({ user: req.user.id, action: 'CREATE', module: 'Medicine', resourceType: 'Medicine', resourceId: doc._id, body: req.validated, req });
    return sendCreated(res, doc, 'Medicine created successfully');
  }),
  update: asyncHandler(async (req, res, next) => {
    const doc = await Medicine.findById(req.params.id);
    if (!doc) return next(new AppError('Medicine not found', 404));
    Object.assign(doc, req.validated);
    await doc.save();
    return sendUpdated(res, doc, 'Medicine updated successfully');
  }),
  remove: asyncHandler(async (req, res, next) => {
    const doc = await Medicine.findById(req.params.id);
    if (!doc) return next(new AppError('Medicine not found', 404));
    await doc.softDelete(req.user.id);
    return sendDeleted(res, 'Medicine deleted successfully');
  }),
  adjustStock: asyncHandler(async (req, res, next) => {
    const doc = await Medicine.findById(req.params.id);
    if (!doc) return next(new AppError('Medicine not found', 404));
    const { quantity, type, reason } = req.validated;
    if (type === 'increase') doc.stock += quantity;
    else {
      if (doc.stock < quantity) throw new AppError(`Insufficient stock. Available: ${doc.stock}`, 400);
      doc.stock -= quantity;
    }
    await doc.save();
    await recordAudit({ user: req.user.id, action: 'ADJUST_STOCK', module: 'Medicine', resourceType: 'Medicine', resourceId: doc._id, body: { quantity, type, reason }, req });
    return sendUpdated(res, doc, 'Stock adjusted successfully');
  }),
};

const categoryCrud = {
  list: asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.search) filter.name = new RegExp(req.query.search, 'i');
    if (req.query.status) filter.status = req.query.status;
    const rows = await MedicineCategory.find(filter).sort({ name: 1 });
    return sendSuccess(res, rows, 'Medicine categories fetched successfully');
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await MedicineCategory.findById(req.params.id);
    if (!doc) return next(new AppError('Category not found', 404));
    return sendSuccess(res, doc, 'Category fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const doc = await MedicineCategory.create({ ...req.validated, createdBy: req.user.id });
    return sendCreated(res, doc, 'Category created successfully');
  }),
  update: asyncHandler(async (req, res, next) => {
    const doc = await MedicineCategory.findById(req.params.id);
    if (!doc) return next(new AppError('Category not found', 404));
    Object.assign(doc, req.validated);
    await doc.save();
    return sendUpdated(res, doc, 'Category updated successfully');
  }),
  remove: asyncHandler(async (req, res, next) => {
    const doc = await MedicineCategory.findById(req.params.id);
    if (!doc) return next(new AppError('Category not found', 404));
    await doc.softDelete(req.user.id);
    return sendDeleted(res, 'Category deleted successfully');
  }),
};

const supplierCrud = {
  list: asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.search) {
      const regex = new RegExp(req.query.search, 'i');
      filter.$or = [{ name: regex }, { phone: regex }, { email: regex }, { contactPerson: regex }];
    }
    if (req.query.status) filter.status = req.query.status;
    const [total, rows] = await Promise.all([
      Supplier.countDocuments(filter),
      Supplier.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    ]);
    return sendSuccess(res, rows, 'Suppliers fetched successfully', 200, getPaginationMeta(total, page, limit));
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await Supplier.findById(req.params.id);
    if (!doc) return next(new AppError('Supplier not found', 404));
    return sendSuccess(res, doc, 'Supplier fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const doc = await Supplier.create({ ...req.validated, createdBy: req.user.id });
    return sendCreated(res, doc, 'Supplier created successfully');
  }),
  update: asyncHandler(async (req, res, next) => {
    const doc = await Supplier.findById(req.params.id);
    if (!doc) return next(new AppError('Supplier not found', 404));
    Object.assign(doc, req.validated);
    await doc.save();
    return sendUpdated(res, doc, 'Supplier updated successfully');
  }),
  remove: asyncHandler(async (req, res, next) => {
    const doc = await Supplier.findById(req.params.id);
    if (!doc) return next(new AppError('Supplier not found', 404));
    await doc.softDelete(req.user.id);
    return sendDeleted(res, 'Supplier deleted successfully');
  }),
};

const purchaseCrud = {
  list: asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.supplier) filter.supplier = req.query.supplier;
    if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
    if (req.query.from || req.query.to) {
      const cond = {};
      if (req.query.from) cond.$gte = new Date(req.query.from);
      if (req.query.to) cond.$lte = new Date(req.query.to);
      filter.purchasedAt = cond;
    }
    const [total, rows] = await Promise.all([
      Purchase.countDocuments(filter),
      Purchase.find(filter)
        .populate('supplier', 'name phone')
        .populate('items.medicine', 'name unit')
        .sort({ purchasedAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);
    return sendSuccess(res, rows, 'Purchases fetched successfully', 200, getPaginationMeta(total, page, limit));
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await Purchase.findById(req.params.id)
      .populate('supplier', 'name phone email')
      .populate('items.medicine', 'name unit');
    if (!doc) return next(new AppError('Purchase not found', 404));
    return sendSuccess(res, doc, 'Purchase fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const body = req.validated;
    if (!body.items || !body.items.length) throw new AppError('At least one item is required', 400);
    const meds = await Medicine.find({ _id: { $in: body.items.map((i) => i.medicine) } });
    if (meds.length !== body.items.length) throw new AppError('One or more medicines not found', 400);

    const items = body.items.map((item) => {
      const med = meds.find((m) => String(m._id) === String(item.medicine));
      const subtotal = item.quantity * item.costPrice;
      return {
        medicine: med._id,
        name: med.name,
        quantity: item.quantity,
        costPrice: item.costPrice,
        batchNumber: item.batchNumber || '',
        expiryDate: item.expiryDate || null,
        subtotal,
      };
    });

    const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
    const discount = body.discount || 0;
    const tax = body.tax || 0;
    const totalAmount = subtotal - discount + tax;

    const purchase = await Purchase.create({
      supplier: body.supplier,
      items,
      subtotal,
      discount,
      tax,
      totalAmount,
      paidAmount: body.paidAmount || 0,
      paymentStatus: (body.paidAmount || 0) >= totalAmount ? 'paid' : body.paidAmount > 0 ? 'partial' : 'pending',
      purchasedAt: body.purchasedAt || new Date(),
      notes: body.notes || '',
      createdBy: req.user.id,
    });

    await Promise.all(
      items.map((it) =>
        Medicine.findByIdAndUpdate(it.medicine, {
          $inc: { stock: it.quantity },
          ...(it.costPrice ? { costPrice: it.costPrice } : {}),
          ...(it.batchNumber ? { batchNumber: it.batchNumber } : {}),
          ...(it.expiryDate ? { expiryDate: it.expiryDate } : {}),
        })
      )
    );

    await recordAudit({ user: req.user.id, action: 'CREATE', module: 'Purchase', resourceType: 'Purchase', resourceId: purchase._id, body, req });
    return sendCreated(res, purchase, 'Purchase created and stock updated');
  }),
  remove: asyncHandler(async (req, res, next) => {
    const doc = await Purchase.findById(req.params.id);
    if (!doc) return next(new AppError('Purchase not found', 404));
    await doc.softDelete(req.user.id);
    return sendDeleted(res, 'Purchase deleted successfully');
  }),
};

const saleCrud = {
  list: asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.patient) filter.patient = req.query.patient;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;
    if (req.query.from || req.query.to) {
      const cond = {};
      if (req.query.from) cond.$gte = new Date(req.query.from);
      if (req.query.to) cond.$lte = new Date(req.query.to);
      filter.createdAt = cond;
    }
    const [total, rows] = await Promise.all([
      PharmacySale.countDocuments(filter),
      PharmacySale.find(filter)
        .populate('patient', 'patientId name phone')
        .populate('prescription', 'prescriptionNo')
        .populate('soldBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);
    return sendSuccess(res, rows, 'Pharmacy sales fetched successfully', 200, getPaginationMeta(total, page, limit));
  }),
  get: asyncHandler(async (req, res, next) => {
    const doc = await PharmacySale.findById(req.params.id)
      .populate('patient', 'patientId name phone')
      .populate('prescription', 'prescriptionNo')
      .populate('items.medicine', 'name unit strength');
    if (!doc) return next(new AppError('Pharmacy sale not found', 404));
    return sendSuccess(res, doc, 'Pharmacy sale fetched successfully');
  }),
  create: asyncHandler(async (req, res) => {
    const body = req.validated;
    if (!body.items || !body.items.length) throw new AppError('At least one item is required', 400);
    const meds = await Medicine.find({ _id: { $in: body.items.map((i) => i.medicine) } });
    if (meds.length !== body.items.length) throw new AppError('One or more medicines not found', 400);

    const items = body.items.map((item) => {
      const med = meds.find((m) => String(m._id) === String(item.medicine));
      if (med.stock < item.quantity) throw new AppError(`Insufficient stock for "${med.name}". Available: ${med.stock}`, 400);
      const price = item.price !== undefined ? item.price : med.price;
      const total = item.quantity * price;
      return { medicine: med._id, name: med.name, quantity: item.quantity, price, total };
    });

    const subtotal = items.reduce((s, i) => s + i.total, 0);
    const discount = body.discount || 0;
    const tax = body.tax || 0;
    const totalAmount = subtotal - discount + tax;

    const sale = await PharmacySale.create({
      patient: body.patient || null,
      prescription: body.prescription || null,
      items,
      subtotal,
      discount,
      tax,
      totalAmount,
      paymentMethod: body.paymentMethod || 'cash',
      soldBy: req.user.id,
    });

    await Promise.all(
      items.map((it) => Medicine.findByIdAndUpdate(it.medicine, { $inc: { stock: -it.quantity } }))
    );

    if (body.prescription) {
      await Prescription.findByIdAndUpdate(body.prescription, { status: 'dispensed' });
    }

    await recordAudit({ user: req.user.id, action: 'CREATE', module: 'PharmacySale', resourceType: 'PharmacySale', resourceId: sale._id, body, req });
    return sendCreated(res, sale, 'Pharmacy sale completed');
  }),
  refund: asyncHandler(async (req, res, next) => {
    const doc = await PharmacySale.findById(req.params.id);
    if (!doc) return next(new AppError('Pharmacy sale not found', 404));
    if (doc.status !== 'completed') throw new AppError(`Sale is already ${doc.status}`, 400);
    const refundAmount = req.validated.refundAmount || doc.totalAmount;
    if (refundAmount > doc.totalAmount) throw new AppError('Refund amount cannot exceed sale total', 400);

    await Promise.all(
      doc.items.map((it) => Medicine.findByIdAndUpdate(it.medicine, { $inc: { stock: it.quantity } }))
    );
    doc.status = 'refunded';
    doc.refundAmount = refundAmount;
    doc.refundReason = req.validated.refundReason || '';
    await doc.save();
    await recordAudit({ user: req.user.id, action: 'REFUND', module: 'PharmacySale', resourceType: 'PharmacySale', resourceId: doc._id, body: req.validated, req });
    return sendUpdated(res, doc, 'Pharmacy sale refunded and stock restored');
  }),
};

module.exports = { medicineCrud, categoryCrud, supplierCrud, purchaseCrud, saleCrud };
