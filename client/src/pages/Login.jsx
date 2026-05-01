import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../api";

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const { data } = await api.post("/api/auth/login", form);
      onLogin({ token: data.token, user: data.user });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-svh bg-slate-100 p-4 lg:grid-cols-[1fr_460px] lg:p-0">
      <section className="hidden bg-slate-950 px-12 py-16 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="text-sm font-bold uppercase text-blue-300">Institution ERP</p>
          <h1 className="mt-4 max-w-2xl text-5xl font-bold leading-tight text-white">Run academics, people, and finance from one command center.</h1>
          <p className="mt-5 max-w-xl text-lg text-slate-300">Student records, class fee rules, collections, employee salary tracking, and reporting for a real institution workflow.</p>
        </div>
        <div className="grid grid-cols-3 gap-3 text-sm">
          <span className="rounded-md bg-white/10 px-4 py-3 font-semibold">Students</span>
          <span className="rounded-md bg-white/10 px-4 py-3 font-semibold">Fees</span>
          <span className="rounded-md bg-white/10 px-4 py-3 font-semibold">Salaries</span>
        </div>
      </section>

      <section className="grid place-items-center">
        <form className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl" onSubmit={handleSubmit}>
          <p className="text-sm font-bold uppercase text-blue-600">Secure login</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-950">Welcome back</h2>
          <p className="mt-2 text-sm text-slate-500">Use your admin, accounts, or teacher credentials.</p>
          {error && <p className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">{error}</p>}
          <div className="mt-6 grid gap-4">
            <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
              Email
              <input className="rounded-md border border-slate-300 px-3 py-2 text-slate-950 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" autoComplete="email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
              Password
              <input className="rounded-md border border-slate-300 px-3 py-2 text-slate-950 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" autoComplete="current-password" minLength={6} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
            </label>
            <button className="rounded-md bg-blue-600 px-4 py-2.5 font-bold text-white shadow-sm hover:bg-blue-700" disabled={isSubmitting}>
              {isSubmitting ? "Logging in..." : "Login"}
            </button>
          </div>
          <p className="mt-5 text-center text-sm text-slate-500">
            Need an account? <Link className="font-bold text-blue-600" to="/register">Register</Link>
          </p>
        </form>
      </section>
    </main>
  );
}
