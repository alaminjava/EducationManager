const SalaryPayment = require("../models/SalaryPayment");
const { generateMonthlySalaries, recordSalaryPayment } = require("../services/salaryService");

async function getSalaries(req, res, next) {
  try {
    const query = {};
    if (req.query.employee) {
      query.employee = req.query.employee;
    }
    if (req.query.status) {
      query.status = req.query.status;
    }
    if (req.query.salaryMonth) {
      query.salaryMonth = req.query.salaryMonth;
    }

    const salaries = await SalaryPayment.find(query)
      .populate("employee", "name role salaryType salaryAmount")
      .sort({ salaryMonth: -1, createdAt: -1 });

    return res.json({ salaries });
  } catch (error) {
    return next(error);
  }
}

async function generateSalaries(req, res, next) {
  try {
    const salaries = await generateMonthlySalaries(req.body);
    return res.status(201).json({ created: salaries.length, salaries });
  } catch (error) {
    return next(error);
  }
}

async function paySalary(req, res, next) {
  try {
    const salary = await recordSalaryPayment(req.body);
    return res.status(201).json({ salary });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  generateSalaries,
  getSalaries,
  paySalary,
};
