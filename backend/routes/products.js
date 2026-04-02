const express = require('express');
const { body, validationResult } = require('express-validator');
const { authMiddleware } = require('../middleware/auth');
const Product = require('../models/Product');
const Shop = require('../models/Shop');

const router = express.Router();

router.post(
  '/',
  authMiddleware,
  [
    body('shopId').notEmpty().withMessage('Shop is required'),
    body('name').notEmpty().withMessage('Product name is required'),
    body('price').isNumeric().withMessage('Price is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    try {
      const shop = await Shop.findById(req.body.shopId);
      if (!shop || shop.owner.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized to add products for this shop' });
      }
      const product = new Product({
        shop: shop._id,
        name: req.body.name,
        description: req.body.description || '',
        category: req.body.category || 'General',
        price: req.body.price,
        servicePrice: req.body.servicePrice || 0,
        images: req.body.images || [],
      });
      await product.save();
      res.status(201).json(product);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Cannot create product' });
    }
  }
);

router.get('/shop/:shopId', async (req, res) => {
  try {
    const products = await Product.find({ shop: req.params.shopId }).sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Cannot fetch products' });
  }
});

module.exports = router;
