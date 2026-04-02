const express = require('express');
const { body, validationResult } = require('express-validator');
const { authMiddleware } = require('../middleware/auth');
const Shop = require('../models/Shop');
const Product = require('../models/Product');

const router = express.Router();

router.post(
  '/',
  authMiddleware,
  [
    body('name').notEmpty().withMessage('Shop name is required'),
    body('description').notEmpty().withMessage('Description is required'),
    body('category').notEmpty().withMessage('Category is required'),
    body('address').notEmpty().withMessage('Address is required'),
    body('location.lat').isFloat().withMessage('Latitude is required'),
    body('location.lng').isFloat().withMessage('Longitude is required'),
    body('phone').notEmpty().withMessage('Phone is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    try {
      if (req.user.role !== 'shopkeeper') {
        return res.status(403).json({ message: 'Only shopkeepers can add shops' });
      }
      const shop = new Shop({
        owner: req.user._id,
        name: req.body.name,
        description: req.body.description,
        category: req.body.category,
        address: req.body.address,
        location: { type: 'Point', coordinates: [req.body.location.lng, req.body.location.lat] },
        phone: req.body.phone,
        whatsapp: req.body.whatsapp || '',
        images: req.body.images || [],
      });
      await shop.save();
      res.status(201).json(shop);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Cannot create shop' });
    }
  }
);

router.get('/', async (req, res) => {
  try {
    const shops = await Shop.find({ approved: true }).sort({ createdAt: -1 });
    res.json(shops);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Cannot fetch shops' });
  }
});

router.get('/nearby', async (req, res) => {
  const { lat, lng, radius = 5000 } = req.query;
  if (!lat || !lng) {
    return res.status(400).json({ message: 'Latitude and longitude required' });
  }
  try {
    const shops = await Shop.find({
      approved: true,
      location: {
        $nearSphere: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseInt(radius, 10),
        },
      },
    }).limit(50);
    res.json(shops);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Nearby search failed' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.id).populate('owner', 'name phone email');
    if (!shop) {
      return res.status(404).json({ message: 'Shop not found' });
    }
    const products = await Product.find({ shop: shop._id });
    res.json({ shop, products });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Cannot fetch shop details' });
  }
});

router.get('/search', async (req, res) => {
  const { q, lat, lng } = req.query;
  if (!q) {
    return res.status(400).json({ message: 'Search query required' });
  }
  try {
    const products = await Product.find({ name: { $regex: q, $options: 'i' } }).populate('shop');
    const results = products
      .filter((product) => product.shop && product.shop.approved)
      .map((product) => ({
        product,
        shop: product.shop,
      }))
      .sort((a, b) => a.product.price - b.product.price);
    res.json(results);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Search failed' });
  }
});

module.exports = router;
