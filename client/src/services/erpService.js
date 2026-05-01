import { api } from "../api";

export function authConfig(token, config = {}) {
  return {
    ...config,
    headers: {
      ...(config.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  };
}

export async function loadERPData(token) {
  const config = authConfig(token);
  const [
    dashboard,
    classFees,
    students,
    employees,
    payments,
    salaries,
  ] = await Promise.all([
    api.get("/api/dashboard", config),
    api.get("/api/class-fees", config),
    api.get("/api/students", config),
    api.get("/api/employees", config),
    api.get("/api/payments", config),
    api.get("/api/salaries", config),
  ]);

  return {
    dashboard: dashboard.data.dashboard,
    classFees: classFees.data.classFees,
    students: students.data.students,
    employees: employees.data.employees,
    payments: payments.data.payments,
    salaries: salaries.data.salaries,
  };
}

export const erpApi = {
  createClassFee: (token, payload) => api.post("/api/class-fees", payload, authConfig(token)),
  createEmployee: (token, payload) => api.post("/api/employees", payload, authConfig(token)),
  createPayment: (token, payload) => api.post("/api/payments", payload, authConfig(token)),
  createSalary: (token, payload) => api.post("/api/salaries", payload, authConfig(token)),
  createStudent: (token, payload) => api.post("/api/students", payload, authConfig(token)),
  generateExamFees: (token, payload) => api.post("/api/payments/generate-exam", payload, authConfig(token)),
  generateMonthlyFees: (token, payload) => api.post("/api/payments/generate-monthly", payload, authConfig(token)),
  generateSalaries: (token, payload) => api.post("/api/salaries/generate-monthly", payload, authConfig(token)),
};
