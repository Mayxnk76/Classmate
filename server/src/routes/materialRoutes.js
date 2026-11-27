const router = require('express').Router();
const materialController = require('../controllers/materialController');
const { protect } = require('../middleware/auth');
const { singleMaterialUpload } = require('../middleware/upload');

router.use(protect); // everything related to materials requires a session

router.post('/', singleMaterialUpload, materialController.createMaterial);
router.get('/', materialController.listApproved);
router.get('/mine', materialController.listMine);
router.get('/:id', materialController.getMaterial);
router.get('/:id/file', materialController.getMaterialFile);
router.patch('/:id', singleMaterialUpload, materialController.updateMaterial);
router.delete('/:id', materialController.deleteMaterial);

module.exports = router;
