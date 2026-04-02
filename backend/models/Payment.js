const mongoose = require('mongoose');

const PaymentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop' },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  provider: { type: String, default: 'razorpay' },
  orderId: { type: String },
  paymentId: { type: String },
  status: { type: String, enum: ['created', 'paid', 'failed'], default: 'created' },
  type: { type: String, enum: ['subscription', 'order'], default: 'subscription' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Payment', PaymentSchema);
