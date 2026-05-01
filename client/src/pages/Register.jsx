import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../api";

export default function Register({ onRegister }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const { data } = await api.post("/api/auth/register", form);
      onRegister({ token: data.token, user: data.user });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-svh place-items-center bg-slate-100 p-4">
      <form className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl" onSubmit={handleSubmit}>
        <p className="text-sm font-bold uppercase text-blue-600">Institution ERP</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Create account</h1>
        <p className="mt-2 text-sm text-slate-500">Admins can later manage role-based access from user management.</p>
        {error && <p className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">{error}</p>}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
            Name
            <input className="rounded-md border border-slate-300 px-3 py-2 text-slate-950 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
            Email
            <input className="rounded-md border border-slate-300 px-3 py-2 text-slate-950 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
            Password
            <input className="rounded-md border border-slate-300 px-3 py-2 text-slate-950 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" minLength={6} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
            Role
            <select className="rounded-md border border-slate-300 px-3 py-2 text-slate-950 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
              <option value="employee">Employee</option>
              <option value="admin">Admin</option>
              <option value="accounts">Accounts</option>
              <option value="accountant">Accountant</option>
              <option value="audit">Audit</option>
            </select>
          </label>
        </div>
        <button className="mt-6 w-full rounded-md bg-blue-600 px-4 py-2.5 font-bold text-white shadow-sm hover:bg-blue-700" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Register"}
        </button>
        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account? <Link className="font-bold text-blue-600" to="/">Login</Link>
        </p>
      </form>
    </main>
  );
}
