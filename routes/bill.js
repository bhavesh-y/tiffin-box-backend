const router = require("express").Router();
const c = require("../controllers/billController");
const { authenticate, authorize } = require("../middleware/auth");

router.get("/", authenticate, authorize("customer"), c.myBill);
router.get("/cook", authenticate, authorize("cook"), c.cookEarnings);

module.exports = router;
