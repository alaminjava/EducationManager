import { useCallback, useEffect, useMemo, useState } from "react";
import { api, getErrorMessage } from "../api";

const roleLabels = {
  student: "Student",
  teacher: "Teacher",
  employee: "Employee",
  admin: "Admin",
  audit: "Audit",
  accounts: "Accounts",
};

const adminSections = [
  { key: "all", label: "All Users", role: "", description: "View and manage every account." },
  { key: "student", label: "Students", role: "student", description: "Manage student accounts." },
  { key: "teacher", label: "Teachers", role: "teacher", description: "Manage teacher accounts." },
  { key: "employee", label: "Employees", role: "employee", description: "Manage employee accounts." },
  { key: "accounts", label: "Accounts", role: "accounts", description: "Manage accounts team users." },
];

const emptyForm = {
  id: "",
  name: "",
  email: "",
  password: "",
  role: "student",
};

export default function Dashboard({ token, user, onLogout }) {
  const [activeSection, setActiveSection] = useState("all");
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const isAdmin = user.role === "admin";
  const selectedSection = useMemo(
    () => adminSections.find((section) => section.key === activeSection) || adminSections[0],
    [activeSection],
  );

  const loadUsers = useCallback(async (section = selectedSection) => {
    if (!isAdmin) {
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const { data } = await api.get("/api/users", {
        headers: { Authorization: `Bearer ${token}` },
        params: section.role ? { role: section.role } : {},
      });
      setUsers(data.users);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, selectedSection, token]);

  useEffect(() => {
    loadUsers(selectedSection);
  }, [loadUsers, selectedSection]);

  function handleSectionChange(section) {
    setActiveSection(section.key);
    setForm({ ...emptyForm, role: section.role || "student" });
    setSuccess("");
    setError("");
  }

  function handleEdit(selectedUser) {
    setForm({
      id: selectedUser.id,
      name: selectedUser.name,
      email: selectedUser.email,
      password: "",
      role: selectedUser.role,
    });
    setSuccess("");
    setError("");
  }

  function resetForm() {
    setForm({ ...emptyForm, role: selectedSection.role || "student" });
  }

  async function handleSave(event) {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      name: form.name,
      email: form.email,
      role: form.role,
    };

    if (form.password) {
      payload.password = form.password;
    }

    try {
      if (form.id) {
        await api.put(`/api/users/${form.id}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setSuccess("User updated.");
      } else {
        await api.post("/api/users", { ...payload, password: form.password }, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setSuccess("User added.");
      }

      resetForm();
      await loadUsers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(selectedUser) {
    const shouldDelete = window.confirm(`Delete ${selectedUser.name}?`);
    if (!shouldDelete) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await api.delete(`/api/users/${selectedUser.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSuccess("User deleted.");
      await loadUsers();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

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
        {adminSections.slice(1).map((section) => (
          <button
            className="module-card"
            disabled={!isAdmin}
            key={section.key}
            onClick={() => handleSectionChange(section)}
          >
            <h3>{section.label}</h3>
            <p>{section.description}</p>
          </button>
        ))}
      </section>

      {isAdmin ? (
        <section className="admin-panel">
          <div className="section-tabs" aria-label="User groups">
            {adminSections.map((section) => (
              <button
                className={section.key === activeSection ? "active" : ""}
                key={section.key}
                onClick={() => handleSectionChange(section)}
              >
                {section.label}
              </button>
            ))}
          </div>

          <div className="admin-layout">
            <form className="user-form" onSubmit={handleSave}>
              <h2>{form.id ? "Edit User" : "Add User"}</h2>
              {error && <p className="form-error">{error}</p>}
              {success && <p className="form-success">{success}</p>}
              <label>
                Name
                <input
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  required
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  required
                />
              </label>
              <label>
                Role
                <select
                  value={form.role}
                  onChange={(event) => setForm({ ...form, role: event.target.value })}
                  required
                >
                  {Object.entries(roleLabels).map(([role, label]) => (
                    <option key={role} value={role}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Password
                <input
                  minLength={6}
                  placeholder={form.id ? "Leave blank to keep current password" : "At least 6 characters"}
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  required={!form.id}
                />
              </label>
              <div className="form-actions">
                <button disabled={isSaving}>{isSaving ? "Saving..." : "Save User"}</button>
                {form.id && (
                  <button className="secondary-button" type="button" onClick={resetForm}>
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="user-list">
              <div className="list-header">
                <div>
                  <p className="eyebrow">Show</p>
                  <h2>{selectedSection.label}</h2>
                </div>
                <span>{users.length} total</span>
              </div>

              {isLoading ? (
                <p className="empty-state">Loading users...</p>
              ) : users.length ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((item) => (
                        <tr key={item.id}>
                          <td>{item.name}</td>
                          <td>{item.email}</td>
                          <td>{roleLabels[item.role] || item.role}</td>
                          <td>
                            <div className="row-actions">
                              <button className="secondary-button" onClick={() => handleEdit(item)}>
                                Edit
                              </button>
                              <button
                                className="danger-button"
                                disabled={item.id === user.id}
                                onClick={() => handleDelete(item)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="empty-state">No users found in this section.</p>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="admin-panel">
          <p className="empty-state">Only admins can view, add, edit, or delete users.</p>
        </section>
      )}
    </main>
  );
}
