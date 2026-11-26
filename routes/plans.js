const router = require("express").Router();
const c = require("../controllers/planController");
const { authenticate, authorize } = require("../middleware/auth");

router.use(authenticate);
router.get("/", c.list);
router.post("/", authorize("cook", "admin"), c.create);
router.put("/:id", authorize("cook", "admin"), c.update);
router.put("/:id/menu", authorize("cook", "admin"), c.updateMenu);

module.exports = router;
