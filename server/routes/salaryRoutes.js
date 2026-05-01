const express = require("express");
const { generateSalaries, getSalaries, paySalary } = require("../controllers/salaryController");
const { permitRoles, protect } = require("../middleware/authMiddleware");

const router = express.Router();
const financeAccess = permitRoles("admin", "accounts", "accountant");

router.use(protect, financeAccess);
router.get("/", getSalaries);
router.post("/", paySalary);
router.post("/generate-monthly", generateSalaries);

module.exports = router;
