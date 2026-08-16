const Joi = require('joi');
const { objectId } = require('./common.validator');

const medicine = Joi.object({
  name: Joi.string().trim().max(200).required(),
  genericName: Joi.string().allow('', null),
  brandName: Joi.string().allow('', null),
  category: objectId().allow(null),
  code: Joi.string().max(50).allow('', null),
  unit: Joi.string().valid('tablet', 'capsule', 'ml', 'mg', 'piece', 'vial', 'bottle', 'pack', 'drop', 'unit').default('unit'),
  strength: Joi.string().allow('', null),
  price: Joi.number().min(0).default(0),
  costPrice: Joi.number().min(0).default(0),
  stock: Joi.number().min(0).default(0),
  reorderLevel: Joi.number().min(0).default(10),
  expiryDate: Joi.date().allow(null),
  batchNumber: Joi.string().allow('', null),
  manufacturer: Joi.string().allow('', null),
  requiresPrescription: Joi.boolean().default(false),
  description: Joi.string().allow('', null),
  status: Joi.string().valid('active', 'inactive', 'discontinued').default('active'),
});

const adjustStock = Joi.object({
  quantity: Joi.number().integer().min(1).required(),
  type: Joi.string().valid('increase', 'decrease').required(),
  reason: Joi.string().allow('', null),
});

const category = Joi.object({
  name: Joi.string().trim().max(100).required(),
  description: Joi.string().allow('', null),
  status: Joi.string().valid('active', 'inactive').default('active'),
});

const supplier = Joi.object({
  name: Joi.string().trim().max(200).required(),
  code: Joi.string().max(50).allow('', null),
  contactPerson: Joi.string().allow('', null),
  phone: Joi.string().max(20).allow('', null),
  email: Joi.string().email().allow('', null),
  address: Joi.string().allow('', null),
  status: Joi.string().valid('active', 'inactive').default('active'),
});

const purchaseCreate = Joi.object({
  supplier: objectId().required(),
  items: Joi.array()
    .min(1)
    .items(
      Joi.object({
        medicine: objectId().required(),
        quantity: Joi.number().integer().min(1).required(),
        costPrice: Joi.number().min(0).required(),
        batchNumber: Joi.string().allow('', null),
        expiryDate: Joi.date().allow(null),
      })
    )
    .required(),
  discount: Joi.number().min(0).default(0),
  tax: Joi.number().min(0).default(0),
  paidAmount: Joi.number().min(0).default(0),
  purchasedAt: Joi.date().allow(null),
  notes: Joi.string().allow('', null),
});

const saleCreate = Joi.object({
  patient: objectId().allow(null),
  prescription: objectId().allow(null),
  items: Joi.array()
    .min(1)
    .items(
      Joi.object({
        medicine: objectId().required(),
        quantity: Joi.number().integer().min(1).required(),
        price: Joi.number().min(0).allow(null),
      })
    )
    .required(),
  discount: Joi.number().min(0).default(0),
  tax: Joi.number().min(0).default(0),
  paymentMethod: Joi.string().valid('cash', 'card', 'mobile', 'insurance', 'other').default('cash'),
});

const refund = Joi.object({
  refundAmount: Joi.number().min(0).allow(null),
  refundReason: Joi.string().allow('', null),
});

module.exports = { medicine, adjustStock, category, supplier, purchaseCreate, saleCreate, refund };
