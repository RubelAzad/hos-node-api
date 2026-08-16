const softDeletePlugin = (schema, options = {}) => {
  schema.add({
    deletedAt: { type: Date, default: null },
    deletedBy: { type: 'ObjectId', ref: 'User', default: null },
  });

  const excludeDeleted = function () {
    this.where({ deletedAt: null });
  };

  schema.pre(['find', 'findOne', 'findOneAndUpdate', 'countDocuments', 'findOneAndDelete', 'findOneAndReplace'], excludeDeleted);

  schema.pre('aggregate', function () {
    this.pipeline().unshift({ $match: { deletedAt: null } });
  });

  schema.methods.softDelete = async function (userId) {
    this.deletedAt = new Date();
    this.deletedBy = userId || null;
    return this.save();
  };

  schema.statics.softDeleteById = async function (id, userId) {
    return this.findByIdAndUpdate(id, { deletedAt: new Date(), deletedBy: userId || null }, { returnDocument: 'after' });
  };

  schema.statics.restoreById = async function (id) {
    return this.findByIdAndUpdate(id, { deletedAt: null, deletedBy: null }, { returnDocument: 'after' });
  };

  if (options.index !== false) {
    schema.index({ deletedAt: 1 });
  }
};

module.exports = softDeletePlugin;
