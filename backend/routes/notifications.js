const express = require('express');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.post('/send', authMiddleware, async (req, res) => {
  const { title, body, shopId } = req.body;
  console.log('Notification payload:', { title, body, shopId, user: req.user.email });
  res.json({ message: 'Notification request queued', title, body, shopId });
});

module.exports = router;
