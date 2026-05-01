const Student = require("../models/Student");
const StudentPayment = require("../models/StudentPayment");
const { createStudent, updateStudent } = require("../services/feeService");

async function getStudents(req, res, next) {
  try {
    const query = {};
    if (req.query.className) {
      query.className = req.query.className;
    }
    if (req.query.status) {
      query.status = req.query.status;
    }

    const students = await Student.find(query).populate("classFee").sort({ className: 1, rollNumber: 1 });
    return res.json({ students });
  } catch (error) {
    return next(error);
  }
}

async function getStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id).populate("classFee");
    if (!student) {
      return res.status(404).json({ message: "Student was not found." });
    }

    const payments = await StudentPayment.find({ student: student.id }).sort({ date: -1 });
    return res.json({ student, payments });
  } catch (error) {
    return next(error);
  }
}

async function createStudentRecord(req, res, next) {
  try {
    const student = await createStudent(req.body);
    return res.status(201).json({ student });
  } catch (error) {
    return next(error);
  }
}

async function updateStudentRecord(req, res, next) {
  try {
    const student = await updateStudent(req.params.id, req.body);
    return res.json({ student });
  } catch (error) {
    return next(error);
  }
}

async function deleteStudentRecord(req, res, next) {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) {
      return res.status(404).json({ message: "Student was not found." });
    }

    await StudentPayment.deleteMany({ student: student.id });
    return res.json({ message: "Student deleted.", student });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createStudentRecord,
  deleteStudentRecord,
  getStudent,
  getStudents,
  updateStudentRecord,
};
