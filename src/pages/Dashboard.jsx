const roleLabels = {
  student: "Student",
  teacher: "Teacher",
  employee: "Employee",
  admin: "Admin",
  audit: "Audit",
  accounts: "Accounts",
};

export default function Dashboard({ user, onLogout }) {
  return (
    <main className="dashboard">
      <header className="topbar">
        <div>
          <p className="eyebrow">Education Manager</p>
          <h1>Dashboard</h1>
        </div>
        <button className="secondary-button" onClick={onLogout}>
          Logout
        </button>
      </header>

      <section className="welcome-band">
        <div>
          <p className="eyebrow">Signed in as</p>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
        </div>
        <span className="role-pill">{roleLabels[user.role] || user.role}</span>
      </section>

      <section className="module-grid" aria-label="Education management modules">
        <article>
          <h3>Students</h3>
          <p>Track learner records, attendance, and progress.</p>
        </article>
        <article>
          <h3>Teachers</h3>
          <p>Manage teacher profiles, class assignments, and schedules.</p>
        </article>
        <article>
          <h3>Employees</h3>
          <p>Keep staff information organized for daily operations.</p>
        </article>
        <article>
          <h3>Accounts</h3>
          <p>Review fees, payments, and finance-related activity.</p>
        </article>
      </section>
    </main>
  );
}
