import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE_URL = "https://taskmanager-backend-ko5q.onrender.com/auth";

const Login = () => {
    const [form, setForm] = useState({
        email: "",
        password: "",
    });
    const [showReset, setShowReset] = useState(false);
    const [resetStep, setResetStep] = useState("forgot");
    const [resetForm, setResetForm] = useState({
        email: "",
        otp: "",
        newPassword: "",
        confirmPassword: "",
    });
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleResetFormChange = (e) => {
        setResetForm({ ...resetForm, [e.target.name]: e.target.value });
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const res = await fetch(`${API_BASE_URL}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(form),
            });

            const data = await res.json();

            if (res.status === 200) {
                alert(data.message || "Login Success");
                localStorage.setItem("token", data.token);
                localStorage.setItem("user", JSON.stringify(data.user));
                navigate("/dashboard");
            } else {
                alert(data.message);
            }
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    const openResetFlow = () => {
        setShowReset(true);
        setResetStep("forgot");
        setResetForm({
            email: form.email,
            otp: "",
            newPassword: "",
            confirmPassword: "",
        });
    };

    const closeResetFlow = () => {
        setShowReset(false);
        setResetStep("forgot");
        setResetForm({
            email: form.email,
            otp: "",
            newPassword: "",
            confirmPassword: "",
        });
    };

    const handleForgotPassword = async () => {
        if (!resetForm.email) {
            alert("Please enter your email");
            return;
        }

        setLoading(true);

        try {
            const res = await fetch(`${API_BASE_URL}/forgot`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: resetForm.email,
                }),
            });

            const data = await res.json();
            alert(data.message);

            if (res.ok) {
                setResetStep("verify");
            }
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async () => {
        if (!resetForm.email || !resetForm.otp) {
            alert("Please enter email and OTP");
            return;
        }

        setLoading(true);

        try {
            const res = await fetch(`${API_BASE_URL}/verify`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: resetForm.email,
                    otp: resetForm.otp,
                }),
            });

            const data = await res.json();
            alert(data.message);

            if (res.ok) {
                setResetStep("reset");
            }
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async () => {
        if (!resetForm.email || !resetForm.otp || !resetForm.newPassword || !resetForm.confirmPassword) {
            alert("Please fill all fields");
            return;
        }

        if (resetForm.newPassword !== resetForm.confirmPassword) {
            alert("New password and confirm password do not match");
            return;
        }

        setLoading(true);

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_BASE_URL}/reset`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    email: resetForm.email,
                    otp: resetForm.otp,
                    newPassword: resetForm.newPassword,
                }),
            });

            const data = await res.json();
            alert(data.message);

            if (res.ok) {
                setForm((prev) => ({
                    ...prev,
                    email: resetForm.email,
                    password: "",
                }));
                closeResetFlow();
            }
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center px-5 py-10">
            <div className="glass-panel relative w-full max-w-md rounded-[28px] p-7">
                <div className="mb-7">
                    <p className="mb-2 text-sm font-semibold uppercase tracking-[0.22em] text-emerald-200/80">
                        Secure Portal
                    </p>
                    <h2 className="text-3xl font-black tracking-tight text-white">
                        {showReset ? "Reset Password" : "Login"}
                    </h2>
                    <p className="mt-2 text-sm text-slate-300">
                        {showReset ? "Follow the guided OTP flow to recover access." : "Welcome back to your dashboard."}
                    </p>
                </div>

                {!showReset && (
                    <input
                        type="email"
                        name="email"
                        placeholder="Email"
                        value={form.email}
                        onChange={handleChange}
                        className="premium-input mb-3"
                    />
                )}

                {!showReset && (
                    <input
                        type="password"
                        name="password"
                        placeholder="Password"
                        value={form.password}
                        onChange={handleChange}
                        className="premium-input mb-5"
                    />
                )}

                {!showReset && (
                    <button
                        disabled={loading}
                        onClick={handleLogin}
                        className="premium-button disabled:cursor-not-allowed disabled:opacity-70"
                    >
                        {loading && <span className="loader-dot" />}
                        {loading ? "Signing in..." : "Login"}
                    </button>
                )}

                {!showReset && (
                    <p
                        className="mt-4 cursor-pointer text-sm font-semibold text-cyan-200 hover:text-white"
                        onClick={openResetFlow}
                    >
                        Forgot Password?
                    </p>
                )}

                {showReset && (
                    <>
                        {resetStep === "forgot" && (
                            <input
                                type="email"
                                name="email"
                                placeholder="Enter Email"
                                value={resetForm.email}
                                onChange={handleResetFormChange}
                                className="premium-input mt-3"
                            />
                        )}

                        {resetStep === "verify" && (
                            <input
                                type="text"
                                name="otp"
                                placeholder="Enter OTP"
                                value={resetForm.otp}
                                onChange={handleResetFormChange}
                                className="premium-input mt-3"
                            />
                        )}

                        {resetStep === "reset" && (
                            <>
                                <input
                                    type="password"
                                    name="newPassword"
                                    placeholder="Enter New Password"
                                    value={resetForm.newPassword}
                                    onChange={handleResetFormChange}
                                    className="premium-input mt-3"
                                />

                                <input
                                    type="password"
                                    name="confirmPassword"
                                    placeholder="Confirm Password"
                                    value={resetForm.confirmPassword}
                                    onChange={handleResetFormChange}
                                    className="premium-input mt-3"
                                />
                            </>
                        )}

                        {resetStep === "forgot" && (
                            <button
                                disabled={loading}
                                onClick={handleForgotPassword}
                                className="premium-button mt-4 disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                {loading && <span className="loader-dot" />}
                                {loading ? "Sending..." : "Send OTP"}
                            </button>
                        )}

                        {resetStep === "verify" && (
                            <button
                                disabled={loading}
                                onClick={handleVerifyOtp}
                                className="premium-button mt-4 disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                {loading && <span className="loader-dot" />}
                                {loading ? "Verifying..." : "Verify OTP"}
                            </button>
                        )}

                        {resetStep === "reset" && (
                            <button
                                disabled={loading}
                                onClick={handleResetPassword}
                                className="premium-button mt-4 disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                {loading && <span className="loader-dot" />}
                                {loading ? "Resetting..." : "Reset Password"}
                            </button>
                        )}

                        <p className="mt-4 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-center text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">
                            Step: {resetStep}
                        </p>

                        <p
                            className="mt-4 cursor-pointer text-center text-sm font-semibold text-slate-300 hover:text-white"
                            onClick={closeResetFlow}
                        >
                            Back to Login
                        </p>
                    </>
                )}
            </div>
        </div>
    );
};

export default Login;
