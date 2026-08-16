const mongoose = require('mongoose');
const softDeletePlugin = require('./plugins/softDelete');

const { Schema } = mongoose;

const permissionSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },
    module: { type: String, required: true },
    description: { type: String, default: '' },
    isSystem: { type: Boolean, default: false },
  },
  { timestamps: true }
);

permissionSchema.index({ key: 1 }, { unique: true });
permissionSchema.index({ module: 1 });
permissionSchema.plugin(softDeletePlugin, { index: false });

module.exports = mongoose.model('Permission', permissionSchema);
