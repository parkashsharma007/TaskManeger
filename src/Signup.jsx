// Not used in the app anymore — users are created by admin on the All Users page.
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const Signup = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate()

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("https://taskmaneger-backend-ko5q.onrender.com/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      console.log(data);

      alert(data.message || "Signup Success");
      navigate('/login')
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-5 py-10">
      <form
        onSubmit={handleSignup}
        className="glass-panel relative w-full max-w-md rounded-[28px] p-7"
      >
        <div className="mb-7">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.22em] text-cyan-200/80">Create Access</p>
          <h2 className="text-3xl font-black tracking-tight text-white">Signup</h2>
          <p className="mt-2 text-sm text-slate-300">Join the workspace with a secure account.</p>
        </div>

        <input
          type="text"
          name="name"
          placeholder="Name"
          onChange={handleChange}
          className="premium-input mb-3"
        />

        <input
          type="email"
          name="email"
          placeholder="Email"
          onChange={handleChange}
          className="premium-input mb-3"
        />

        <input
          type="password"
          name="password"
          placeholder="Password"
          onChange={handleChange}
          className="premium-input mb-5"
        />

        <button disabled={loading} className="premium-button disabled:cursor-not-allowed disabled:opacity-70">
          {loading && <span className="loader-dot" />}
          {loading ? "Creating..." : "Signup"}
        </button>
      </form>
    </div>
  );
};

export default Signup;
