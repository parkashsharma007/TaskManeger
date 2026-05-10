import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE_URL = "https://taskmaneger-backend-ko5q.onrender.com/auth";

const Profile = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user")) || null);
    const [showForm, setShowForm] = useState(false);
    const [showEditForm, setShowEditForm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [profileImage, setProfileImage] = useState(null);
    const [backgroundImage, setBackgroundImage] = useState(null);
    const [profileForm, setProfileForm] = useState(() => {
        const storedUser = JSON.parse(localStorage.getItem("user"));

        return {
            name: storedUser?.name || "",
            email: storedUser?.email || "",
            phoneNumber: storedUser?.phoneNumber || "",
            image: storedUser?.image || "",
            backgroundImage: storedUser?.backgroundImage || "",
        };
    });
    const [form, setForm] = useState(() => {
        const storedUser = JSON.parse(localStorage.getItem("user"));

        return {
            email: storedUser?.email || "",
            oldPassword: "",
            newPassword: "",
            confirmPassword: "",
        };
    });

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleProfileChange = (e) => {
        setProfileForm({ ...profileForm, [e.target.name]: e.target.value });
    };

    const handleUpdateProfile = async (e) => {
        e.preventDefault();

        if (!profileForm.name) {
            alert("Name is required");
            return;
        }

        if (profileForm.phoneNumber && profileForm.phoneNumber.length < 10) {
            alert("Phone number must be at least 10 digits");
            return;
        }

        setLoading(true);

        try {
            const token = localStorage.getItem("token");
            const formData = new FormData();
            formData.append("name", profileForm.name);
            formData.append("phoneNumber", profileForm.phoneNumber || "");

            if (profileImage) {
                formData.append("image", profileImage);
            }

            if (backgroundImage) {
                formData.append("backgroundImage", backgroundImage);
            }

            const res = await fetch(`${API_BASE_URL}/profile`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await res.json();
            alert(data.message);

            if (res.ok) {
                localStorage.setItem("user", JSON.stringify(data.user));
                setUser(data.user);
                setProfileImage(null);
                setBackgroundImage(null);
                setForm((prev) => ({
                    ...prev,
                    email: data.user.email,
                }));
                setShowEditForm(false);
            }
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();

        if (!form.oldPassword || !form.newPassword || !form.confirmPassword) {
            alert("Please fill all fields");
            return;
        }

        if (form.newPassword !== form.confirmPassword) {
            alert("New password and confirm password do not match");
            return;
        }

        setLoading(true);

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_BASE_URL}/change-password`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    email: form.email,
                    oldPassword: form.oldPassword,
                    newPassword: form.newPassword,
                }),
            });

            const data = await res.json();
            alert(data.message);

            if (res.ok) {
                setShowForm(false);
                setForm((prev) => ({
                    ...prev,
                    oldPassword: "",
                    newPassword: "",
                    confirmPassword: "",
                }));
            }
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        alert("Logged out successfully");
        navigate("/login");
    };

    const handleCancel = () => {
        setShowForm(false);
        setForm((prev) => ({
            ...prev,
            oldPassword: "",
            newPassword: "",
            confirmPassword: "",
        }));
    };

    const handleEditCancel = () => {
        setShowEditForm(false);
        setProfileForm({
            name: user?.name || "",
            email: user?.email || "",
            phoneNumber: user?.phoneNumber || "",
            image: user?.image || "",
            backgroundImage: user?.backgroundImage || "",
        });
        setProfileImage(null);
        setBackgroundImage(null);
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center px-5 py-10">
            <div className={`glass-panel relative w-full max-w-md rounded-[28px] overflow-hidden ${user?.backgroundImage ? 'pt-24 pb-7 px-7' : 'p-7'}`}>
                {/* Background Image Banner */}
                {user?.backgroundImage && (
                    <div className="absolute top-0 left-0 right-0 h-24 rounded-t-[28px] overflow-hidden z-0">
                        <img
                            src={user.backgroundImage}
                            alt="Background"
                            className="w-full h-full object-cover"
                        />
                    </div>
                )}

                <div className="mb-7 text-center relative z-10">
                    {user?.image ? (
                        <img
                            src={user.image}
                            alt={user?.name || "Profile"}
                            className="mx-auto mb-4 h-16 w-16 rounded-3xl object-cover shadow-xl shadow-cyan-500/20 border-4 border-slate-900"
                        />
                    ) : (
                        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-cyan-400 via-violet-500 to-emerald-400 text-xl font-black text-white shadow-xl shadow-cyan-500/20 border-4 border-slate-900">
                            {user?.name?.slice(0, 1)?.toUpperCase() || user?.email?.slice(0, 1)?.toUpperCase() || "U"}
                        </div>
                    )}
                    <p className="mb-2 text-sm font-semibold uppercase tracking-[0.22em] text-violet-200/80">Account</p>
                    <h2 className="text-3xl font-black tracking-tight text-white">Profile</h2>
                </div>

                <div className="mb-6 space-y-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-300">
                    <p><strong>Name:</strong> {user?.name || "No name found"}</p>
                    <p><strong>Email:</strong> {user?.email || "No user found"}</p>
                    <p><strong>Phone:</strong> {user?.phoneNumber || "No phone number found"}</p>
                </div>

                {!showForm && !showEditForm && (
                    <>
                        <button
                            onClick={() => setShowEditForm(true)}
                            className="premium-button"
                        >
                            Edit Profile
                        </button>
                        <button
                            onClick={() => setShowForm(true)}
                            className="premium-button mt-3"
                        >
                            Change Password
                        </button>
                        <button
                            onClick={handleLogout}
                            className="ghost-button mt-3"
                        >
                            Logout
                        </button>
                    </>
                )}

                {showEditForm && (
                    <form onSubmit={handleUpdateProfile}>
                        <input
                            type="text"
                            name="name"
                            placeholder="Name"
                            value={profileForm.name}
                            onChange={handleProfileChange}
                            className="premium-input mb-3"
                        />

                        <input
                            type="email"
                            name="email"
                            placeholder="Email"
                            value={profileForm.email}
                            readOnly
                            title="Email cannot be changed"
                            className="premium-input mb-5"
                        />

                        <input
                            type="number"
                            name="phoneNumber"
                            placeholder="Phone Number"
                            value={profileForm.phoneNumber}
                            onChange={handleProfileChange}
                            className="premium-input mb-5"
                        />

                        <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => setProfileImage(e.target.files[0] || null)}
                            className="premium-input mb-5"
                            title="Profile Image"
                            placeholder="Profile Image"
                        />

                        <label className="block text-sm text-slate-400 mb-2">Background Image (Optional)</label>
                        <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => setBackgroundImage(e.target.files[0] || null)}
                            className="premium-input mb-5"
                            placeholder="Background Image"
                        />

                        <button
                            disabled={loading}
                            className="premium-button disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {loading && <span className="loader-dot" />}
                            {loading ? "Saving..." : "Save Profile"}
                        </button>

                        <p
                            className="mt-4 cursor-pointer text-center text-sm font-semibold text-slate-300 hover:text-white"
                            onClick={handleEditCancel}
                        >
                            Cancel
                        </p>
                    </form>
                )}

                {showForm && (
                    <form onSubmit={handleChangePassword}>
                        <input
                            type="password"
                            name="oldPassword"
                            placeholder="Old Password"
                            value={form.oldPassword}
                            onChange={handleChange}
                            className="premium-input mb-3"
                        />

                        <input
                            type="password"
                            name="newPassword"
                            placeholder="New Password"
                            value={form.newPassword}
                            onChange={handleChange}
                            className="premium-input mb-3"
                        />

                        <input
                            type="password"
                            name="confirmPassword"
                            placeholder="Confirm Password"
                            value={form.confirmPassword}
                            onChange={handleChange}
                            className="premium-input mb-5"
                        />

                        <button
                            disabled={loading}
                            className="premium-button disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {loading && <span className="loader-dot" />}
                            {loading ? "Updating..." : "Update Password"}
                        </button>

                        <p
                            className="mt-4 cursor-pointer text-center text-sm font-semibold text-slate-300 hover:text-white"
                            onClick={handleCancel}
                        >
                            Cancel
                        </p>
                    </form>
                )}
            </div>
        </div>
    );
};

export default Profile;
