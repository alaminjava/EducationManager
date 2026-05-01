import { useState } from "react";
import axios from "axios";

export default function Register() {
  const [form, setForm] = useState({
    name: "", email: "", password: "", role: "student"
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await axios.post("http://localhost:5000/api/auth/register", form);
    alert("Registered");
  };

  return (
    <div style={{maxWidth:400, margin:"auto"}}>
      <h2>Register</h2>
      <form onSubmit={handleSubmit}>
        <input placeholder="Name" onChange={e=>setForm({...form,name:e.target.value})} />
        <input placeholder="Email" onChange={e=>setForm({...form,email:e.target.value})} />
        <input type="password" placeholder="Password" onChange={e=>setForm({...form,password:e.target.value})} />

        <select onChange={e=>setForm({...form,role:e.target.value})}>
          <option value="student">Student</option>
          <option value="teacher">Teacher</option>
          <option value="employee">Employee</option>
          <option value="admin">Admin</option>
          <option value="audit">Audit</option>
          <option value="accounts">Accounts</option>
        </select>

        <button>Register</button>
      </form>
    </div>
  );
}