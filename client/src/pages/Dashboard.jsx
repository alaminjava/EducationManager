import { useEffect, useMemo, useState } from "react";
import Modal from "../components/Modal";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import AdminLayout from "../layouts/AdminLayout";
import { erpApi, loadERPData } from "../services/erpService";
import { getErrorMessage } from "../api";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const emptyForms = {
  classFee: { className: "", admissionFee: 0, sessionFee: 0, monthlyFee: 0, examFee: 0 },
  student: { name: "", classFee: "", rollNumber: "", phone: "", guardianName: "", address: "", status: "active" },
  payment: { student: "", feeType: "monthly", amount: 0, paidAmount: 0, billingMonth: new Date().toISOString().slice(0, 7), term: "", note: "" },
  employee: { name: "", role: "teacher", salaryType: "monthly", salaryAmount: 0, phone: "", address: "", joiningDate: new Date().toISOString().slice(0, 10), status: "active" },
  salary: { employee: "", salaryMonth: new Date().toISOString().slice(0, 7), amount: 0, paidAmount: 0, note: "" },
  monthlyFees: { month: new Date().toISOString().slice(0, 7) },
  examFees: { term: "Term 1" },
  monthlySalaries: { month: new Date().toISOString().slice(0, 7) },
};

function Field({ children, label }) {
  return (
    <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
      {label}
      {children}
    </label>
  );
}

function inputClass() {
  return "rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100";
}

function SectionHeader({ action, eyebrow, title }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-sm font-bold uppercase text-blue-600">{eyebrow}</p>
        <h2 className="text-2xl font-bold text-slate-950">{title}</h2>
      </div>
      {action}
    </div>
  );
}

function DataTable({ columns, rows }) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>{columns.map((column) => <th className="px-4 py-3 font-bold" key={column.key}>{column.label}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length ? rows.map((row) => (
              <tr className="hover:bg-slate-50" key={row._id || row.id}>
                {columns.map((column) => <td className="px-4 py-3 align-middle" key={column.key}>{column.render(row)}</td>)}
              </tr>
            )) : (
              <tr>
                <td className="px-4 py-8 text-center text-slate-500" colSpan={columns.length}>No records found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Dashboard({ token, user, onLogout }) {
  const [activeView, setActiveView] = useState("dashboard");
  const [data, setData] = useState({
    dashboard: { totalStudents: 0, totalEmployees: 0, totalIncome: 0, totalDue: 0, monthlyCollection: [], recentPayments: [] },
    classFees: [],
    students: [],
    employees: [],
    payments: [],
    salaries: [],
  });
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForms.classFee);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);

  const financeAllowed = ["admin", "accounts", "accountant"].includes(user.role);

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      setData(await loadERPData(token));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, [token]);

  const maxCollection = useMemo(
    () => Math.max(...(data.dashboard.monthlyCollection || []).map((item) => item.total), 1),
    [data.dashboard.monthlyCollection],
  );

  function openModal(type) {
    setForm(emptyForms[type]);
    setModal(type);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    try {
      if (modal === "classFee") {
        await erpApi.createClassFee(token, form);
        setSuccess("Class fee rule created.");
      }
      if (modal === "student") {
        await erpApi.createStudent(token, {
          name: form.name,
          classFee: form.classFee,
          rollNumber: form.rollNumber,
          status: form.status,
          contactInfo: { phone: form.phone, guardianName: form.guardianName, address: form.address },
        });
        setSuccess("Student added with admission and session fees.");
      }
      if (modal === "payment") {
        await erpApi.createPayment(token, form);
        setSuccess("Student payment recorded.");
      }
      if (modal === "employee") {
        await erpApi.createEmployee(token, {
          name: form.name,
          role: form.role,
          salaryType: form.salaryType,
          salaryAmount: form.salaryAmount,
          joiningDate: form.joiningDate,
          status: form.status,
          contactInfo: { phone: form.phone, address: form.address },
        });
        setSuccess("Employee added.");
      }
      if (modal === "salary") {
        await erpApi.createSalary(token, form);
        setSuccess("Salary payment recorded.");
      }
      if (modal === "monthlyFees") {
        const { data: response } = await erpApi.generateMonthlyFees(token, form);
        setSuccess(`${response.created} monthly fee records generated.`);
      }
      if (modal === "examFees") {
        const { data: response } = await erpApi.generateExamFees(token, form);
        setSuccess(`${response.created} exam fee records generated.`);
      }
      if (modal === "monthlySalaries") {
        const { data: response } = await erpApi.generateSalaries(token, form);
        setSuccess(`${response.created} salary records generated.`);
      }

      setModal(null);
      await refresh();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const renderDashboard = () => (
    <>
      <SectionHeader eyebrow="Overview" title="Institution Dashboard" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Students" value={data.dashboard.totalStudents} tone="blue" />
        <StatCard label="Total Employees" value={data.dashboard.totalEmployees} tone="emerald" />
        <StatCard label="Total Income" value={money.format(data.dashboard.totalIncome || 0)} tone="emerald" />
        <StatCard label="Total Due" value={money.format(data.dashboard.totalDue || 0)} tone="rose" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_420px]">
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-bold text-slate-950">Monthly Collection</h3>
          <div className="mt-5 grid h-64 grid-cols-12 items-end gap-2">
            {(data.dashboard.monthlyCollection || []).map((item) => (
              <div className="grid gap-2" key={item.month}>
                <div className="rounded-t bg-blue-600" style={{ height: `${Math.max((item.total / maxCollection) * 210, 8)}px` }} />
                <span className="truncate text-center text-[11px] font-semibold text-slate-500">{item.month.slice(5)}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-bold text-slate-950">Recent Payments</h3>
          <div className="mt-4 space-y-3">
            {(data.dashboard.recentPayments || []).map((payment) => (
              <div className="flex items-center justify-between gap-3 rounded-md bg-slate-50 p-3" key={payment._id}>
                <div>
                  <p className="font-semibold text-slate-950">{payment.student?.name || "Student"}</p>
                  <p className="text-xs capitalize text-slate-500">{payment.feeType} fee</p>
                </div>
                <p className="font-bold text-emerald-700">{money.format(payment.paidAmount || 0)}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );

  const renderStudents = () => (
    <>
      <SectionHeader
        eyebrow="Student Management"
        title="Students"
        action={financeAllowed && <button className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white" type="button" onClick={() => openModal("student")}>Add Student</button>}
      />
      <DataTable
        columns={[
          { key: "name", label: "Student", render: (row) => <div><p className="font-semibold text-slate-950">{row.name}</p><p className="text-xs text-slate-500">Roll {row.rollNumber}</p></div> },
          { key: "class", label: "Class", render: (row) => row.className },
          { key: "contact", label: "Contact", render: (row) => row.contactInfo?.phone || "Not set" },
          { key: "due", label: "Due", render: (row) => <span className="font-semibold text-rose-700">{money.format(row.dueAmount || 0)}</span> },
          { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
        ]}
        rows={data.students}
      />
    </>
  );

  const renderFees = () => (
    <div className="grid gap-6">
      <SectionHeader
        eyebrow="Fee Management"
        title="Class Fee Rules"
        action={financeAllowed && (
          <div className="flex flex-wrap gap-2">
            <button className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white" type="button" onClick={() => openModal("classFee")}>Add Class Rule</button>
            <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white" type="button" onClick={() => openModal("monthlyFees")}>Generate Monthly</button>
            <button className="rounded-md bg-amber-600 px-4 py-2 text-sm font-semibold text-white" type="button" onClick={() => openModal("examFees")}>Generate Exam</button>
            <button className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white" type="button" onClick={() => openModal("payment")}>Record Payment</button>
          </div>
        )}
      />
      <DataTable
        columns={[
          { key: "className", label: "Class", render: (row) => <span className="font-semibold text-slate-950">{row.className}</span> },
          { key: "admissionFee", label: "Admission", render: (row) => money.format(row.admissionFee || 0) },
          { key: "sessionFee", label: "Session", render: (row) => money.format(row.sessionFee || 0) },
          { key: "monthlyFee", label: "Monthly", render: (row) => money.format(row.monthlyFee || 0) },
          { key: "examFee", label: "Exam", render: (row) => money.format(row.examFee || 0) },
        ]}
        rows={data.classFees}
      />
      <SectionHeader eyebrow="Collections" title="Student Payment Ledger" />
      <DataTable
        columns={[
          { key: "student", label: "Student", render: (row) => row.student?.name || "Student" },
          { key: "feeType", label: "Type", render: (row) => <span className="capitalize">{row.feeType}</span> },
          { key: "amount", label: "Amount", render: (row) => money.format(row.amount || 0) },
          { key: "paid", label: "Paid", render: (row) => money.format(row.paidAmount || 0) },
          { key: "due", label: "Due", render: (row) => money.format(row.dueAmount || 0) },
          { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
        ]}
        rows={data.payments}
      />
    </div>
  );

  const renderEmployees = () => (
    <>
      <SectionHeader
        eyebrow="Employee Management"
        title="Employees"
        action={financeAllowed && <button className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white" type="button" onClick={() => openModal("employee")}>Add Employee</button>}
      />
      <DataTable
        columns={[
          { key: "name", label: "Employee", render: (row) => <div><p className="font-semibold text-slate-950">{row.name}</p><p className="text-xs capitalize text-slate-500">{row.role}</p></div> },
          { key: "salaryType", label: "Salary Type", render: (row) => <span className="capitalize">{row.salaryType}</span> },
          { key: "salary", label: "Salary", render: (row) => money.format(row.salaryAmount || 0) },
          { key: "due", label: "Due", render: (row) => <span className="font-semibold text-rose-700">{money.format(row.dueSalary || 0)}</span> },
          { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
        ]}
        rows={data.employees}
      />
    </>
  );

  const renderSalaries = () => (
    <>
      <SectionHeader
        eyebrow="Salary Management"
        title="Salary Ledger"
        action={financeAllowed && (
          <div className="flex flex-wrap gap-2">
            <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white" type="button" onClick={() => openModal("monthlySalaries")}>Generate Monthly</button>
            <button className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white" type="button" onClick={() => openModal("salary")}>Pay Salary</button>
          </div>
        )}
      />
      <DataTable
        columns={[
          { key: "employee", label: "Employee", render: (row) => row.employee?.name || "Employee" },
          { key: "month", label: "Month", render: (row) => row.salaryMonth },
          { key: "amount", label: "Amount", render: (row) => money.format(row.amount || 0) },
          { key: "paid", label: "Paid", render: (row) => money.format(row.paidAmount || 0) },
          { key: "due", label: "Due", render: (row) => money.format(row.dueAmount || 0) },
          { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
        ]}
        rows={data.salaries}
      />
    </>
  );

  const renderReports = () => (
    <>
      <SectionHeader eyebrow="Reports" title="Financial Snapshot" />
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Collected Fees" value={money.format(data.dashboard.totalIncome || 0)} tone="emerald" />
        <StatCard label="Student Fee Due" value={money.format(data.payments.reduce((total, row) => total + Number(row.dueAmount || 0), 0))} tone="rose" />
        <StatCard label="Salary Due" value={money.format(data.salaries.reduce((total, row) => total + Number(row.dueAmount || 0), 0))} tone="amber" />
      </div>
    </>
  );

  const modalTitle = {
    classFee: "Add Class Fee Rule",
    student: "Add Student",
    payment: "Record Student Payment",
    employee: "Add Employee",
    salary: "Pay Salary",
    monthlyFees: "Generate Monthly Fees",
    examFees: "Generate Exam Fees",
    monthlySalaries: "Generate Monthly Salaries",
  }[modal];

  return (
    <AdminLayout activeView={activeView} onLogout={onLogout} onViewChange={setActiveView} user={user}>
      {error && <p className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}
      {success && <p className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{success}</p>}
      {loading ? <p className="rounded-lg bg-white p-6 font-semibold text-slate-600 shadow-sm">Loading ERP data...</p> : (
        <>
          {activeView === "dashboard" && renderDashboard()}
          {activeView === "students" && renderStudents()}
          {activeView === "fees" && renderFees()}
          {activeView === "employees" && renderEmployees()}
          {activeView === "salaries" && renderSalaries()}
          {activeView === "reports" && renderReports()}
        </>
      )}

      {modal && (
        <Modal title={modalTitle} onClose={() => setModal(null)}>
          <form className="grid gap-4" onSubmit={handleSubmit}>
            {modal === "classFee" && (
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Class Name"><input className={inputClass()} value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} required /></Field>
                {["admissionFee", "sessionFee", "monthlyFee", "examFee"].map((field) => (
                  <Field label={field.replace("Fee", " Fee")} key={field}><input className={inputClass()} min="0" type="number" value={form[field]} onChange={(e) => setForm({ ...form, [field]: e.target.value })} /></Field>
                ))}
              </div>
            )}
            {modal === "student" && (
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Name"><input className={inputClass()} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
                <Field label="Class"><select className={inputClass()} value={form.classFee} onChange={(e) => setForm({ ...form, classFee: e.target.value })} required><option value="">Select class</option>{data.classFees.map((item) => <option key={item._id} value={item._id}>{item.className}</option>)}</select></Field>
                <Field label="Roll / ID"><input className={inputClass()} value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} required /></Field>
                <Field label="Phone"><input className={inputClass()} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
                <Field label="Guardian"><input className={inputClass()} value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} /></Field>
                <Field label="Status"><select className={inputClass()} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="active">Active</option><option value="inactive">Inactive</option></select></Field>
                <Field label="Address"><textarea className={inputClass()} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
              </div>
            )}
            {modal === "payment" && (
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Student"><select className={inputClass()} value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })} required><option value="">Select student</option>{data.students.map((item) => <option key={item._id} value={item._id}>{item.name} - {item.className}</option>)}</select></Field>
                <Field label="Fee Type"><select className={inputClass()} value={form.feeType} onChange={(e) => setForm({ ...form, feeType: e.target.value })}><option value="admission">Admission</option><option value="session">Session</option><option value="monthly">Monthly</option><option value="exam">Exam</option></select></Field>
                <Field label="Amount"><input className={inputClass()} min="0" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
                <Field label="Paid Amount"><input className={inputClass()} min="0" type="number" value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: e.target.value })} /></Field>
                <Field label="Billing Month"><input className={inputClass()} type="month" value={form.billingMonth} onChange={(e) => setForm({ ...form, billingMonth: e.target.value })} /></Field>
                <Field label="Exam Term"><input className={inputClass()} value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })} /></Field>
              </div>
            )}
            {modal === "employee" && (
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Name"><input className={inputClass()} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
                <Field label="Role"><select className={inputClass()} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="teacher">Teacher</option><option value="staff">Staff</option><option value="admin">Admin</option></select></Field>
                <Field label="Salary Type"><select className={inputClass()} value={form.salaryType} onChange={(e) => setForm({ ...form, salaryType: e.target.value })}><option value="monthly">Monthly</option><option value="fixed">Fixed</option><option value="hourly">Hourly</option></select></Field>
                <Field label="Salary Amount"><input className={inputClass()} min="0" type="number" value={form.salaryAmount} onChange={(e) => setForm({ ...form, salaryAmount: e.target.value })} /></Field>
                <Field label="Phone"><input className={inputClass()} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
                <Field label="Joining Date"><input className={inputClass()} type="date" value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} /></Field>
              </div>
            )}
            {modal === "salary" && (
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Employee"><select className={inputClass()} value={form.employee} onChange={(e) => setForm({ ...form, employee: e.target.value })} required><option value="">Select employee</option>{data.employees.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></Field>
                <Field label="Salary Month"><input className={inputClass()} type="month" value={form.salaryMonth} onChange={(e) => setForm({ ...form, salaryMonth: e.target.value })} /></Field>
                <Field label="Amount"><input className={inputClass()} min="0" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
                <Field label="Paid Amount"><input className={inputClass()} min="0" type="number" value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: e.target.value })} /></Field>
              </div>
            )}
            {modal === "monthlyFees" && <Field label="Billing Month"><input className={inputClass()} type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} /></Field>}
            {modal === "examFees" && <Field label="Exam Term"><input className={inputClass()} value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })} required /></Field>}
            {modal === "monthlySalaries" && <Field label="Salary Month"><input className={inputClass()} type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} /></Field>}
            <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
              <button className="rounded-md bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700" type="button" onClick={() => setModal(null)}>Cancel</button>
              <button className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white" type="submit">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </AdminLayout>
  );
}
