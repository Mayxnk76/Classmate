const router = require('express').Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');

router.get('/me', protect, userController.getProfile);
router.patch('/me', protect, userController.updateProfile);

module.exports = router;
