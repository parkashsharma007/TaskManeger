import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getAuthHeaders, readApiResponse } from './utils/auth'

const API_URL = 'https://taskmaneger-backend-ko5q.onrender.com'
const Dashboard = () => {
    const navigate = useNavigate()
    const [tasks, setTasks] = useState([])
    const [products, setProducts] = useState([])
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [addUserOpen, setAddUserOpen] = useState(false)
    const [addForm, setAddForm] = useState({ name: '', email: '', phoneNumber: '', password: '' })
    const [addUserImage, setAddUserImage] = useState(null)
    const [addUserLoading, setAddUserLoading] = useState(false)
    const [addUserFeedback, setAddUserFeedback] = useState({ type: '', text: '' })

    const user = useMemo(() => JSON.parse(localStorage.getItem('user') || '{}'), [])
    const token = localStorage.getItem('token')
    const isAdmin = user?.role === 'admin'

    const request = useCallback(
        async (url) => {
            const res = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message || data.error || 'Request failed')
            return data
        },
        [token]
    )

    const loadDashboard = useCallback(async () => {
        if (!token) return

        try {
            setLoading(true)
            const productUrl = isAdmin ? `${API_URL}/products/admin/all` : `${API_URL}/products/all`
            const requests = [request(`${API_URL}/tasks/gettasks`), request(productUrl)]

            if (isAdmin) {
                requests.push(request(`${API_URL}/auth/users`))
            }

            const [taskData, productData, userData = []] = await Promise.all(requests)
            setTasks(Array.isArray(taskData) ? taskData : [])
            setProducts(Array.isArray(productData) ? productData : [])
            setUsers(Array.isArray(userData) ? userData : [])
            setError('')
        } catch (err) {
            setError(err.message || 'Failed to load dashboard')
        } finally {
            setLoading(false)
        }
    }, [isAdmin, request, token])

    useEffect(() => {
        if (!token) {
            navigate('/login')
            return
        }
        loadDashboard()
    }, [loadDashboard, navigate, token])

    const openAddUserPopup = () => {
        setAddUserFeedback({ type: '', text: '' })
        setAddForm({ name: '', email: '', phoneNumber: '', password: '' })
        setAddUserImage(null)
        setAddUserOpen(true)
    }

    const closeAddUserPopup = () => {
        setAddUserOpen(false)
        setAddUserLoading(false)
        setAddUserImage(null)
        setAddUserFeedback({ type: '', text: '' })
    }

    const handleAddUserField = (e) => {
        setAddForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    }

    const handleAddUserSubmit = async (e) => {
        e.preventDefault()
        setAddUserFeedback({ type: '', text: '' })
        setAddUserLoading(true)

        try {
            const formData = new FormData()
            formData.append('name', addForm.name)
            formData.append('email', addForm.email)
            formData.append('phoneNumber', addForm.phoneNumber || '')
            formData.append('password', addForm.password)

            if (addUserImage) {
                formData.append('image', addUserImage)
            }

            const response = await fetch(`${API_URL}/auth/admin/add-user`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: formData,
            })

            const data = await readApiResponse(response, navigate)
            setAddUserFeedback({
                type: data.imageUploadWarning ? 'warn' : 'ok',
                text: data.message || 'User added. They can log in with email and password.'
            })
            setAddForm({ name: '', email: '', phoneNumber: '', password: '' })
            setAddUserImage(null)

            if (isAdmin) {
                const list = await request(`${API_URL}/auth/users`)
                setUsers(Array.isArray(list) ? list : [])
            }
        } catch (err) {
            setAddUserFeedback({ type: 'err', text: err.message || 'Could not add user' })
        } finally {
            setAddUserLoading(false)
        }
    }

    const stats = {
        tasks: tasks.length,
        pending: tasks.filter((task) => task.status === 'pending').length,
        completed: tasks.filter((task) => task.status === 'completed').length,
        products: products.length,
        users: users.length,
    }

    const cards = isAdmin
        ? [
            { label: 'All Tasks', value: stats.tasks, tone: 'cyan' },
            { label: 'Users', value: stats.users, tone: 'violet' },
            { label: 'Products', value: stats.products, tone: 'emerald' },
            { label: 'Completed', value: stats.completed, tone: 'amber' },
        ]
        : [
            { label: 'My Tasks', value: stats.tasks, tone: 'cyan' },
            { label: 'Pending', value: stats.pending, tone: 'violet' },
            { label: 'My Products', value: stats.products, tone: 'emerald' },
            { label: 'Completed', value: stats.completed, tone: 'amber' },
        ]

    const toneClass = {
        cyan: 'border-cyan-300/20 bg-cyan-400/10 text-cyan-200',
        violet: 'border-violet-300/20 bg-violet-400/10 text-violet-200',
        emerald: 'border-emerald-300/20 bg-emerald-400/10 text-emerald-200',
        amber: 'border-amber-300/20 bg-amber-400/10 text-amber-200',
    }

    return (
        <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-9">
            <div className="mx-auto max-w-7xl">
                <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.28em] text-cyan-200/80">
                            {isAdmin ? 'Admin Dashboard' : 'User Dashboard'}
                        </p>
                        <h1 className="text-4xl font-black tracking-tight text-white md:text-5xl">
                            Welcome, {user?.name || user?.email || 'User'}
                        </h1>
                        <p className="mt-3 max-w-2xl text-base text-slate-300">
                            {isAdmin
                                ? 'Monitor all tasks, users, and product activity from one place.'
                                : 'Track your tasks, products, and work assigned to you.'}
                        </p>
                    </div>
                    <div className="rounded-full border border-white/10 bg-white/8 px-5 py-3 text-sm font-bold text-slate-200">
                        Role: {isAdmin ? 'Admin' : 'User'}
                    </div>
                </div>

                {error && (
                    <div className="mb-6 rounded-2xl border border-rose-300/30 bg-rose-400/12 px-4 py-3 text-rose-100">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="glass-panel rounded-[28px] py-16 text-center">
                        <div className="mx-auto mb-4 flex w-fit gap-2 text-cyan-200">
                            <span className="loader-dot" />
                            <span className="loader-dot [animation-delay:120ms]" />
                            <span className="loader-dot [animation-delay:240ms]" />
                        </div>
                        <p className="text-lg text-slate-300">Loading dashboard...</p>
                    </div>
                ) : (
                    <>
                        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            {cards.map((card) => (
                                <div key={card.label} className={`rounded-[24px] border p-6 ${toneClass[card.tone]}`}>
                                    <p className="text-sm font-semibold text-slate-300">{card.label}</p>
                                    <p className="mt-3 text-4xl font-black">{card.value}</p>
                                </div>
                            ))}
                        </div>

                        <div className="grid gap-6 xl:grid-cols-2">
                            <div className="glass-panel rounded-[28px] p-6">
                                <h2 className="mb-4 text-xl font-black text-white">Quick Actions</h2>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {isAdmin && (
                                        <button type="button" className="premium-button" onClick={openAddUserPopup}>
                                            Add User
                                        </button>
                                    )}
                                    <Link className="premium-button" to="/tasks">Manage Tasks</Link>
                                    <Link className="premium-button" to="/products">Manage Products</Link>
                                    <Link className="ghost-button" to="/profile">Profile</Link>
                                    <Link className="ghost-button" to="/home">Store Home</Link>
                                    {isAdmin && (
                                        <Link className="ghost-button" to="/all-users">All Users</Link>
                                    )}
                                </div>
                            </div>

                            <div className="glass-panel rounded-[28px] p-6">
                                <h2 className="mb-4 text-xl font-black text-white">Recent Tasks</h2>
                                <div className="space-y-3">
                                    {tasks.slice(0, 5).map((task) => (
                                        <div key={task._id} className="rounded-2xl border border-white/10 bg-white/6 p-4">
                                            <div className="flex items-center justify-between gap-3">
                                                <p className="font-bold text-white">{task.title}</p>
                                                <span className="rounded-full bg-cyan-400/12 px-3 py-1 text-xs font-bold text-cyan-100">
                                                    {task.status}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-sm text-slate-300">
                                                To: {task.assignTo?.name || task.assignTo?.email || 'Unknown'}
                                            </p>
                                        </div>
                                    ))}
                                    {tasks.length === 0 && <p className="text-slate-400">No tasks found.</p>}
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {addUserOpen && (
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 px-4 py-8 backdrop-blur-sm"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="add-user-title"
                        onClick={(e) => {
                            if (e.target === e.currentTarget) closeAddUserPopup()
                        }}
                    >
                        <div className="glass-panel relative w-full max-w-md rounded-[28px] p-6 shadow-2xl shadow-cyan-500/10">
                            <div className="mb-5 flex items-start justify-between gap-3">
                                <div>
                                    <h2 id="add-user-title" className="text-2xl font-black text-white">
                                        Add User
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-400">
                                        New user can log in on the Login page with this email and password.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeAddUserPopup}
                                    className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-white/15 bg-white/8 text-lg font-black text-slate-200 hover:bg-white/12"
                                    aria-label="Close"
                                >
                                    ×
                                </button>
                            </div>

                            {addUserFeedback.text && (
                                <div
                                    className={`mb-4 rounded-2xl border px-4 py-3 text-sm font-semibold ${addUserFeedback.type === 'ok'
                                        ? 'border-emerald-300/30 bg-emerald-400/12 text-emerald-100'
                                        : addUserFeedback.type === 'warn'
                                            ? 'border-amber-300/30 bg-amber-400/12 text-amber-100'
                                            : 'border-rose-300/30 bg-rose-400/12 text-rose-100'
                                        }`}
                                >
                                    {addUserFeedback.text}
                                </div>
                            )}

                            <form onSubmit={handleAddUserSubmit} className="space-y-3">
                                <input
                                    name="name"
                                    value={addForm.name}
                                    onChange={handleAddUserField}
                                    placeholder="Full name"
                                    className="premium-input w-full"
                                    autoComplete="name"
                                    required
                                />
                                <input
                                    name="email"
                                    type="email"
                                    value={addForm.email}
                                    onChange={handleAddUserField}
                                    placeholder="Email"
                                    className="premium-input w-full"
                                    autoComplete="off"
                                    required
                                />
                                <input
                                    name="phoneNumber"
                                    type="tel"
                                    inputMode="numeric"
                                    value={addForm.phoneNumber}
                                    onChange={handleAddUserField}
                                    placeholder="Phone (optional, 10–15 digits)"
                                    className="premium-input w-full"
                                    autoComplete="tel"
                                />
                                <input
                                    name="password"
                                    type="password"
                                    value={addForm.password}
                                    onChange={handleAddUserField}
                                    placeholder="Password for login"
                                    className="premium-input w-full"
                                    autoComplete="new-password"
                                    required
                                />
                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-200">Profile Image (optional)</label>
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={(e) => setAddUserImage(e.target.files[0] || null)}
                                        className="premium-input w-full"
                                    />
                                    {addUserImage && (
                                        <p className="mt-2 text-xs font-semibold text-cyan-200">
                                            Selected: {addUserImage.name}
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-3 pt-2">
                                    <button
                                        type="submit"
                                        disabled={addUserLoading}
                                        className="premium-button flex-1 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {addUserLoading ? 'Adding…' : 'Create user'}
                                    </button>
                                    <button type="button" onClick={closeAddUserPopup} className="ghost-button flex-1">
                                        Close
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default Dashboard
