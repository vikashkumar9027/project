const mongoose = require('mongoose');

const ShopSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  category: { type: String, default: 'General' },
  address: { type: String, required: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
  },
  phone: { type: String, required: true },
  whatsapp: { type: String },
  approved: { type: Boolean, default: false },
  subscribed: { type: Boolean, default: false },
  subscriptionExpires: { type: Date },
  images: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
});

ShopSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Shop', ShopSchema);
