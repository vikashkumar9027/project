const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');

const router = express.Router();

const createToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET || 'localprice_secret', {
    expiresIn: '30d',
  });
};

router.post(
  '/register',
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').isMobilePhone('en-IN').withMessage('Valid phone is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 chars'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, phone, password, role } = req.body;
    try {
      let user = await User.findOne({ $or: [{ email }, { phone }] });
      if (user) {
        return res.status(400).json({ message: 'Email or phone already registered' });
      }

      const hashed = await bcrypt.hash(password, 10);
      user = new User({ name, email, phone, password: hashed, role: role === 'shopkeeper' ? 'shopkeeper' : 'user' });
      await user.save();
      const token = createToken(user);
      res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role } });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Registration failed' });
    }
  }
);

router.post(
  '/login',
  [
    body('login').notEmpty().withMessage('Email or phone is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { login, password } = req.body;
    try {
      const user = await User.findOne({ $or: [{ email: login }, { phone: login }] });
      if (!user) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }
      const token = createToken(user);
      res.json({ token, user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role } });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Login failed' });
    }
  }
);

router.post('/send-otp', [body('phone').isMobilePhone('en-IN')], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const { phone } = req.body;
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expires = new Date(Date.now() + 10 * 60 * 1000);

  let user = await User.findOne({ phone });
  if (!user) {
    user = new User({ name: 'LocalPrice User', email: `${phone}@localprice.app`, phone, password: await bcrypt.hash(otp + phone, 10) });
  }
  user.otpCode = otp;
  user.otpExpires = expires;
  await user.save();

  console.log(`OTP for ${phone}: ${otp}`);
  res.json({ message: 'OTP sent to phone (mocked in console)' });
});

router.post('/verify-otp', [body('phone').isMobilePhone('en-IN'), body('otp').isLength({ min: 6, max: 6 })], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const { phone, otp } = req.body;
  const user = await User.findOne({ phone });
  if (!user || user.otpCode !== otp || !user.otpExpires || user.otpExpires < new Date()) {
    return res.status(400).json({ message: 'Invalid or expired OTP' });
  }
  user.otpCode = null;
  user.otpExpires = null;
  await user.save();
  const token = createToken(user);
  res.json({ token, user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role } });
});

router.get('/profile', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authorization required' });
  }
  try {
    const token = authHeader.split(' ')[1];
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'localprice_secret');
    const user = await User.findById(payload.id).select('-password -otpCode -otpExpires');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
});

module.exports = router;
