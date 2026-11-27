const router = require('express').Router();
const subjectController = require('../controllers/subjectController');
const { adminOnly } = require('../middleware/auth');

router.get('/', subjectController.listSubjects);
router.post('/', ...adminOnly, subjectController.createSubject);
router.put('/:id', ...adminOnly, subjectController.updateSubject);
router.delete('/:id', ...adminOnly, subjectController.deleteSubject);

module.exports = router;
