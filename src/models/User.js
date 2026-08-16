const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema, Types } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    password: { type: String, required: true, minlength: 8, select: false },
    roles: [{ type: Types.ObjectId, ref: 'Role' }],
    permissions: [{ type: String }],
    status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active' },
    patient: { type: Types.ObjectId, ref: 'Patient', default: null },
    doctor: { type: Types.ObjectId, ref: 'Doctor', default: null },
    staff: { type: Types.ObjectId, ref: 'Staff', default: null },
    lastLoginAt: { type: Date, default: null },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ status: 1 });
userSchema.index({ name: 1 });
userSchema.index({ roles: 1 });
userSchema.plugin(softDeletePlugin);

userSchema.pre('save', async function () {
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
