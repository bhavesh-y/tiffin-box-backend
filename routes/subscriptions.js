const router = require("express").Router();
const c = require("../controllers/subscriptionController");
const { authenticate, authorize } = require("../middleware/auth");

router.use(authenticate, authorize("customer"));
router.post("/", c.subscribe);
router.get("/mine", c.mine);
router.post("/:id/pause", c.pause);
router.post("/:id/resume", c.resume);
router.post("/:id/cancel", c.cancel);

module.exports = router;
