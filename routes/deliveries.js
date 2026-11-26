const router = require("express").Router();
const c = require("../controllers/deliveryController");
const { authenticate, authorize } = require("../middleware/auth");

router.use(authenticate, authorize("cook"));
router.get("/", c.dailyList);
router.patch("/:id/done", c.markDone);
router.patch("/:id/undo", c.undo);

module.exports = router;
