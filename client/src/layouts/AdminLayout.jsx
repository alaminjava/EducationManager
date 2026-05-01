const navItems = [
  ["dashboard", "Dashboard"],
  ["students", "Students"],
  ["fees", "Fee Management"],
  ["employees", "Employees"],
  ["salaries", "Salary Management"],
  ["reports", "Reports"],
];

export default function AdminLayout({ activeView, children, onLogout, onViewChange, user }) {
  return (
    <div className="min-h-svh bg-slate-100 text-slate-700">
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-slate-200 bg-slate-950 text-white lg:block">
        <div className="px-6 py-6">
          <p className="text-sm font-semibold uppercase text-blue-300">Institution ERP</p>
          <h1 className="mt-2 text-2xl font-bold text-white">Admin Console</h1>
        </div>
        <nav className="space-y-1 px-3">
          {navItems.map(([key, label]) => (
            <button
              className={`w-full rounded-md px-4 py-3 text-left text-sm font-semibold ${activeView === key ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-900 hover:text-white"}`}
              key={key}
              type="button"
              onClick={() => onViewChange(key)}
            >
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-4 py-4 backdrop-blur lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-blue-600">Signed in as {user.name}</p>
              <h2 className="text-xl font-bold text-slate-950">Institutional Operations</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold lg:hidden"
                value={activeView}
                onChange={(event) => onViewChange(event.target.value)}
              >
                {navItems.map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
              <span className="rounded-full bg-blue-50 px-3 py-2 text-sm font-semibold capitalize text-blue-700">{user.role}</span>
              <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white" type="button" onClick={onLogout}>
                Logout
              </button>
            </div>
          </div>
        </header>
        <main className="px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
