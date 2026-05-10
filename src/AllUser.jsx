import React, { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { getAuthHeaders, getStoredToken, readApiResponse } from './utils/auth'

const API_URL = 'https://taskmaneger-backend-ko5q.onrender.com/auth'

const AllUser = () => {
  const loginUser = JSON.parse(localStorage.getItem('user') || '{}')
  const navigate = useNavigate()
  const token = getStoredToken()

  const [users, setUsers] = useState([])
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('name')
  const [loading, setLoading] = useState(false)
  const [actionLoadingId, setActionLoadingId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const isAdmin = loginUser?.role === 'admin'

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const queryParams = new URLSearchParams({
        search: search.trim(),
        status: filter,
        sortBy
      })

      const response = await fetch(`${API_URL}/users?${queryParams.toString()}`, {
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        }
      })

      const data = await readApiResponse(response, navigate)

      setUsers(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [filter, navigate, search, sortBy])

  useEffect(() => {
    if (isAdmin) {
      fetchUsers()
    }
  }, [fetchUsers, isAdmin])

  const updateUserStatus = async (userId, isActive) => {
    setError('')
    setSuccess('')
    setActionLoadingId(userId)

    try {
      const response = await fetch(`${API_URL}/users/${userId}/status`, {
        method: 'PATCH',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ isActive })
      })

      const data = await readApiResponse(response, navigate)

      await fetchUsers()
      setSuccess(data.message)
    } catch (err) {
      setError(err.message || 'Failed to update user')
    } finally {
      setActionLoadingId('')
    }
  }

  const activeCount = users.filter((user) => user.isActive !== false).length
  const inactiveCount = users.filter((user) => user.isActive === false).length

  if (!token) {
    return <Navigate to="/login" />
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" />
  }

  return (
    <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-9">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.28em] text-cyan-200/80">
              Admin Users
            </p>
            <h1 className="text-4xl font-black tracking-tight text-white md:text-5xl">
              All Users
            </h1>
            <p className="mt-3 max-w-2xl text-base text-slate-300">
              Add users from the Dashboard using <strong className="text-white">Add User</strong>. Manage access here.
            </p>
            <Link to="/dashboard" className="mt-3 inline-block text-sm font-bold text-cyan-200 hover:text-white">
              Open Dashboard
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl border border-cyan-300/20 bg-cyan-400/10 px-4 py-3">
              <p className="text-2xl font-black text-cyan-200">{users.length}</p>
              <p className="text-xs font-semibold text-slate-300">All</p>
            </div>
            <div className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-3">
              <p className="text-2xl font-black text-emerald-200">{activeCount}</p>
              <p className="text-xs font-semibold text-slate-300">Active</p>
            </div>
            <div className="rounded-2xl border border-rose-300/20 bg-rose-400/10 px-4 py-3">
              <p className="text-2xl font-black text-rose-200">{inactiveCount}</p>
              <p className="text-xs font-semibold text-slate-300">Inactive</p>
            </div>
          </div>
        </div>

        <div className="glass-panel mb-7 rounded-[28px] p-5">
          <div className="mb-5 flex flex-wrap gap-3">
            <button
              onClick={() => setFilter('all')}
              className={`rounded-2xl border px-5 py-3 text-sm font-bold ${
                filter === 'all' ? 'border-cyan-300/30 bg-cyan-500 text-white' : 'border-white/10 bg-white/8 text-slate-300'
              }`}
            >
              All Users
            </button>
            <button
              onClick={() => setFilter('active')}
              className={`rounded-2xl border px-5 py-3 text-sm font-bold ${
                filter === 'active' ? 'border-emerald-300/30 bg-emerald-500 text-white' : 'border-white/10 bg-white/8 text-slate-300'
              }`}
            >
              Active Users
            </button>
            <button
              onClick={() => setFilter('inactive')}
              className={`rounded-2xl border px-5 py-3 text-sm font-bold ${
                filter === 'inactive' ? 'border-rose-300/30 bg-rose-500 text-white' : 'border-white/10 bg-white/8 text-slate-300'
              }`}
            >
              Inactive Users
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, role..."
              className="premium-input"
            />

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="premium-input"
            >
              <option value="name">Sort by name</option>
              <option value="email">Sort by email</option>
              <option value="role">Sort by role</option>
            </select>
          </div>
        </div>

        {success && (
          <div className="mb-4 rounded-2xl border border-emerald-300/30 bg-emerald-400/12 px-4 py-3 text-emerald-100">
            {success}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-2xl border border-rose-300/30 bg-rose-400/12 px-4 py-3 text-rose-100">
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
            <p className="text-lg text-slate-300">Loading users...</p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {users.map((listUser) => {
              const isActive = listUser.isActive !== false
              const isOwnAccount = listUser._id === loginUser._id
              const isActionLoading = actionLoadingId === listUser._id

              return (
                <div key={listUser._id} className="glass-panel rounded-[24px] p-5">
                  <div className="mb-4 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      {listUser.image ? (
                        <img
                          src={listUser.image}
                          alt={listUser.name || listUser.email}
                          className="h-12 w-12 rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400 via-violet-500 to-emerald-400 font-black text-white">
                          {(listUser.name || listUser.email || 'U').slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <h2 className="text-xl font-black text-white">
                          {listUser.name || 'No Name'}
                        </h2>
                        <p className="mt-1 text-sm text-slate-300">{listUser.email}</p>
                        <p className="mt-1 text-sm font-semibold text-cyan-100">
                          Role: {listUser.role || 'user'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold text-white ${
                        isActive ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    >
                      {isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {isActive ? (
                      <button
                        disabled={isOwnAccount || isActionLoading}
                        onClick={() => updateUserStatus(listUser._id, false)}
                        className="min-w-32 flex-1 rounded-2xl bg-gradient-to-r from-rose-500 to-red-600 px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isActionLoading ? 'Updating...' : 'Make Inactive'}
                      </button>
                    ) : (
                      <button
                        disabled={isActionLoading}
                        onClick={() => updateUserStatus(listUser._id, true)}
                        className="min-w-32 flex-1 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isActionLoading ? 'Updating...' : 'Make Active'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}

            {users.length === 0 && (
              <div className="glass-panel col-span-full rounded-[28px] border-2 border-dashed border-white/15 py-16 text-center">
                <p className="text-xl font-bold text-slate-200">No users found</p>
                <p className="mt-2 text-slate-400">Change search or filter and try again.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default AllUser
