import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAuthHeaders, readApiResponse } from './utils/auth'

const API_URL = 'https://taskmaneger-backend-ko5q.onrender.com'

const formatDateTime = (value) => {
  if (!value) return 'Not available'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Not available' : date.toLocaleString()
}

const formatBytes = (value) => {
  if (!Number.isFinite(Number(value))) return 'Not available'
  return `${(Number(value) / 1024 / 1024 / 1024).toFixed(2)} GB`
}

const ActivityLog = () => {
  const navigate = useNavigate()
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchActivities = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch(`${API_URL}/activities/activity`, {
        headers: getAuthHeaders()
      })
      const data = await readApiResponse(response, navigate)
      setActivities(Array.isArray(data.data) ? data.data : [])
      setError('')
    } catch (err) {
      setError(err.message || 'Failed to fetch activity logs')
    } finally {
      setLoading(false)
    }
  }, [navigate])

  useEffect(() => {
    fetchActivities()
  }, [fetchActivities])

  return (
    <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-9">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.28em] text-cyan-200/80">OS Activity</p>
          <h1 className="text-4xl font-black tracking-tight text-white">Login Activity</h1>
          <p className="mt-3 max-w-2xl text-base text-slate-300">
            User session, login time, IP, browser and server OS details yahan show honge.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-2xl border border-rose-300/30 bg-rose-400/12 px-4 py-3 text-rose-100">
            {error}
          </div>
        )}

        {loading ? (
          <div className="glass-panel rounded-[28px] py-12 text-center text-slate-300">Loading activity...</div>
        ) : activities.length === 0 ? (
          <div className="glass-panel rounded-[28px] py-12 text-center text-slate-300">No login activity found.</div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {activities.map((activity) => (
              <div key={activity.__id} className="glass-panel rounded-[24px] p-5">
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-black text-white">{activity.userName || activity.email}</h2>
                    <p className="mt-1 text-sm text-slate-300">{activity.userSession}</p>
                  </div>
                  <span className="rounded-full border border-emerald-300/25 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-100">
                    Login
                  </span>
                </div>

                <div className="grid gap-3 text-sm text-slate-300 md:grid-cols-2">
                  <p><span className="font-semibold text-white">Login Date:</span> {formatDateTime(activity.loginAt || activity.time)}</p>
                  <p><span className="font-semibold text-white">IP:</span> {activity.ipAddress || 'Not available'}</p>
                  <p><span className="font-semibold text-white">Platform:</span> {activity.platform || 'Not available'}</p>
                  <p><span className="font-semibold text-white">OS:</span> {activity.systemInfo?.os || 'Not available'}</p>
                  <p><span className="font-semibold text-white">Hostname:</span> {activity.systemInfo?.hostname || 'Not available'}</p>
                  <p><span className="font-semibold text-white">Arch:</span> {activity.systemInfo?.arch || 'Not available'}</p>
                  <p><span className="font-semibold text-white">CPU Count:</span> {activity.systemInfo?.cpuCount || 'Not available'}</p>
                  <p><span className="font-semibold text-white">Total Memory:</span> {formatBytes(activity.systemInfo?.totalMemory)}</p>
                  <p><span className="font-semibold text-white">Free Memory:</span> {formatBytes(activity.systemInfo?.freeMemory)}</p>
                  <p><span className="font-semibold text-white">Machine:</span> {activity.systemInfo?.machine || 'Not available'}</p>
                </div>

                <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-3 text-xs text-slate-300">
                  <p className="font-semibold text-white">Browser/User Agent</p>
                  <p className="mt-1 break-words">{activity.userAgent || activity.browserInfo || 'Not available'}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default ActivityLog
