const express = require('express');
const Razorpay = require('razorpay');
const { body, validationResult } = require('express-validator');
const { authMiddleware } = require('../middleware/auth');
const Payment = require('../models/Payment');
const Shop = require('../models/Shop');

const router = express.Router();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_demo',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret',
});

router.post('/subscribe', authMiddleware, [body('shopId').notEmpty().withMessage('Shop ID is required')], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { shopId } = req.body;
  const amount = 49900;
  try {
    const shop = await Shop.findById(shopId);
    if (!shop || shop.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized shop subscription' });
    }

    const order = await razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt: `sub_${shopId}_${Date.now()}`,
      payment_capture: 1,
    });

    const payment = new Payment({
      user: req.user._id,
      shop: shop._id,
      amount: amount / 100,
      orderId: order.id,
      status: 'created',
      type: 'subscription',
    });
    await payment.save();
    res.json({ order, paymentId: payment._id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Subscription order creation failed' });
  }
});

router.post('/verify', authMiddleware, [body('paymentId').notEmpty(), body('razorpayPaymentId').notEmpty(), body('razorpaySignature').notEmpty()], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { paymentId, razorpayPaymentId, razorpaySignature } = req.body;
  try {
    const payment = await Payment.findById(paymentId).populate('shop');
    if (!payment) {
      return res.status(404).json({ message: 'Payment record not found' });
    }

    const generatedSignature = Razorpay.validateWebhookSignature(
      JSON.stringify({ order_id: payment.orderId, payment_id: razorpayPaymentId }),
      process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret'
    );

    payment.paymentId = razorpayPaymentId;
    payment.status = generatedSignature ? 'paid' : 'failed';
    await payment.save();

    if (payment.status === 'paid') {
      const expiry = new Date();
      expiry.setFullYear(expiry.getFullYear() + 1);
      const shop = await Shop.findById(payment.shop);
      if (shop) {
        shop.subscribed = true;
        shop.subscriptionExpires = expiry;
        await shop.save();
      }
    }

    res.json({ success: payment.status === 'paid', payment });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Payment verification failed' });
  }
});

module.exports = router;
