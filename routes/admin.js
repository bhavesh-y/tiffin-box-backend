const router = require("express").Router();
const c = require("../controllers/adminController");
const { authenticate, authorize } = require("../middleware/auth");

router.use(authenticate, authorize("admin"));
router.get("/users", c.users);
router.patch("/users/:id/role", c.setRole);
router.get("/reports", c.reports);

module.exports = router;
