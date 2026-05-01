const Employee = require("../models/Employee");
const SalaryPayment = require("../models/SalaryPayment");
const { createEmployee, updateEmployee } = require("../services/salaryService");

async function getEmployees(req, res, next) {
  try {
    const query = {};
    if (req.query.role) {
      query.role = req.query.role;
    }
    if (req.query.status) {
      query.status = req.query.status;
    }

    const employees = await Employee.find(query).sort({ role: 1, name: 1 });
    return res.json({ employees });
  } catch (error) {
    return next(error);
  }
}

async function getEmployee(req, res, next) {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: "Employee was not found." });
    }

    const salaries = await SalaryPayment.find({ employee: employee.id }).sort({ salaryMonth: -1 });
    return res.json({ employee, salaries });
  } catch (error) {
    return next(error);
  }
}

async function createEmployeeRecord(req, res, next) {
  try {
    const employee = await createEmployee(req.body);
    return res.status(201).json({ employee });
  } catch (error) {
    return next(error);
  }
}

async function updateEmployeeRecord(req, res, next) {
  try {
    const employee = await updateEmployee(req.params.id, req.body);
    return res.json({ employee });
  } catch (error) {
    return next(error);
  }
}

async function deleteEmployeeRecord(req, res, next) {
  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: "Employee was not found." });
    }

    await SalaryPayment.deleteMany({ employee: employee.id });
    return res.json({ message: "Employee deleted.", employee });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createEmployeeRecord,
  deleteEmployeeRecord,
  getEmployee,
  getEmployees,
  updateEmployeeRecord,
};
