const router = require('express').Router();
const adminController = require('../controllers/adminController');
const { adminOnly } = require('../middleware/auth');

router.use(...adminOnly); // every admin endpoint requires an authenticated administrator

router.get('/stats', adminController.getStats);
router.get('/materials', adminController.listMaterials);
router.patch('/materials/:id/review', adminController.reviewMaterial);
router.delete('/materials/:id', adminController.deleteMaterial);
router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', adminController.setUserStatus);

module.exports = router;
