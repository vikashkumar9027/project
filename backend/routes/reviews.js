const express = require('express');
const { body, validationResult } = require('express-validator');
const { authMiddleware } = require('../middleware/auth');
const Review = require('../models/Review');

const router = express.Router();

router.post(
  '/',
  authMiddleware,
  [
    body('shopId').notEmpty().withMessage('Shop is required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    try {
      const review = new Review({
        shop: req.body.shopId,
        user: req.user._id,
        rating: req.body.rating,
        comment: req.body.comment || '',
      });
      await review.save();
      res.status(201).json(review);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Cannot create review' });
    }
  }
);

router.get('/shop/:shopId', async (req, res) => {
  try {
    const reviews = await Review.find({ shop: req.params.shopId }).populate('user', 'name');
    res.json(reviews);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Cannot fetch reviews' });
  }
});

module.exports = router;
