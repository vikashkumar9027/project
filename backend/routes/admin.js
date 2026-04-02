const express = require('express');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const Shop = require('../models/Shop');
const User = require('../models/User');
const Payment = require('../models/Payment');

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

router.get('/shops', async (req, res) => {
  try {
    const shops = await Shop.find().populate('owner', 'name phone email');
    res.json(shops);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Cannot fetch shops' });
  }
});

router.put('/shops/:id/approve', async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.id);
    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }
    shop.approved = true;
    await shop.save();
    res.json(shop);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Cannot approve shop' });
  }
});

router.delete('/shops/:id', async (req, res) => {
  try {
    const shop = await Shop.findByIdAndDelete(req.params.id);
    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }
    res.json({ message: 'Shop removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Cannot remove shop' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password -otpCode -otpExpires');
    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Cannot fetch users' });
  }
});

router.get('/payments', async (req, res) => {
  try {
    const payments = await Payment.find().populate('user', 'name email phone').populate('shop', 'name');
    res.json(payments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Cannot fetch payments' });
  }
});

module.exports = router;
