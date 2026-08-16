const Joi = require('joi');
const { objectId } = require('./common.validator');

const invoiceCreate = Joi.object({
  patient: objectId().required(),
  appointment: objectId().allow(null),
  admission: objectId().allow(null),
  items: Joi.array()
    .min(1)
    .items(
      Joi.object({
        description: Joi.string().trim().max(200).required(),
        type: Joi.string().valid('consultation', 'lab', 'pharmacy', 'room', 'procedure', 'admission', 'other').default('other'),
        reference: Joi.string().allow('', null),
        quantity: Joi.number().integer().min(1).default(1),
        unitPrice: Joi.number().min(0).required(),
      })
    )
    .required(),
  discount: Joi.number().min(0).default(0),
  tax: Joi.number().min(0).default(0),
  status: Joi.string().valid('draft', 'issued').default('draft'),
  dueDate: Joi.date().allow(null),
  notes: Joi.string().allow('', null),
});

const invoiceUpdate = Joi.object({
  patient: objectId(),
  appointment: objectId().allow(null),
  admission: objectId().allow(null),
  items: Joi.array()
    .items(
      Joi.object({
        description: Joi.string().trim().max(200).required(),
        type: Joi.string().valid('consultation', 'lab', 'pharmacy', 'room', 'procedure', 'admission', 'other').default('other'),
        reference: Joi.string().allow('', null),
        quantity: Joi.number().integer().min(1).default(1),
        unitPrice: Joi.number().min(0).required(),
      })
    ),
  discount: Joi.number().min(0),
  tax: Joi.number().min(0),
  dueDate: Joi.date().allow(null),
  notes: Joi.string().allow('', null),
}).min(1);

const paymentCreate = Joi.object({
  patient: objectId().required(),
  invoice: objectId().allow(null),
  amount: Joi.number().positive().required(),
  method: Joi.string().valid('cash', 'card', 'mobile', 'insurance', 'cheque', 'other').default('cash'),
  reference: Joi.string().allow('', null),
});

const paymentRefund = Joi.object({
  refundAmount: Joi.number().min(0).allow(null),
  refundReason: Joi.string().allow('', null),
});

module.exports = { invoiceCreate, invoiceUpdate, paymentCreate, paymentRefund };
