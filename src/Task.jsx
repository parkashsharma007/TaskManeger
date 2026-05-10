import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import moment from 'moment'
import Calendar from 'react-calendar'
import 'react-calendar/dist/Calendar.css'
import { useNavigate } from 'react-router-dom'
import { useTaskViewMode } from './hooks/useTaskPreferences'
import { getAuthHeaders, readApiResponse } from './utils/auth'

const url = 'https://taskmaneger-backend-ko5q.onrender.com'
const getUserId = (value) => {
    if (!value) return ''
    if (typeof value === 'string') return value
    return value._id || ''
}

const getUserLabel = (value, fallback = 'Unknown user') => {
    if (!value) return fallback
    if (typeof value === 'string') return value
    return value.name || value.email || value._id || fallback
}

const getDateInputValue = (value, fallback = '') => {
    if (!value) return fallback
    const parsed = moment(value)
    return parsed.isValid() ? parsed.format('YYYY-MM-DD') : fallback
}

const formatDateLabel = (value, fallback = 'Not set') => {
    if (!value) return fallback
    const parsed = moment(value)
    return parsed.isValid() ? parsed.format('DD MMM YYYY') : fallback
}

const isTaskOverdue = (task) => {
    if (!task?.dueDate || task.status === 'completed') return false
    return moment(task.dueDate).endOf('day').isBefore(moment())
}

const canManageTask = (task, user) => user?.role === 'admin'
const priorityOrder = { high: 1, medium: 2, low: 3 }
const statusColumns = [
    { id: 'pending', title: 'Pending', badgeClass: 'border-slate-300/20 bg-slate-400/10 text-slate-100' },
    { id: 'in-progress', title: 'Progress', badgeClass: 'border-amber-300/20 bg-amber-400/10 text-amber-100' },
    { id: 'completed', title: 'Complete', badgeClass: 'border-emerald-300/20 bg-emerald-400/10 text-emerald-100' }
]

const getPriorityLabel = (priority = 'medium') => priority.charAt(0).toUpperCase() + priority.slice(1)

const getPriorityClass = (priority) => {
    if (priority === 'high') return 'border border-rose-300/30 bg-rose-400/15 text-rose-100'
    if (priority === 'low') return 'border border-slate-300/20 bg-slate-400/10 text-slate-200'
    return 'border border-amber-300/30 bg-amber-400/15 text-amber-100'
}

const DroppableTaskColumn = ({ column, tasks, children }) => {
    const { isOver, setNodeRef } = useDroppable({ id: column.id })

    return (
        <section
            ref={setNodeRef}
            className={`glass-panel flex min-h-[340px] flex-col rounded-[24px] p-4 transition ${isOver ? 'ring-2 ring-cyan-300/70' : ''
                }`}
        >
            <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-black text-white">{column.title}</h2>
                <span className={`rounded-full border px-3 py-1 text-xs font-black ${column.badgeClass}`}>
                    {tasks.length}
                </span>
            </div>
            <div className="flex flex-1 flex-col gap-4">
                {tasks.length > 0 ? (
                    children
                ) : (
                    <div className="flex min-h-32 flex-1 items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/5 p-4 text-center text-sm font-semibold text-slate-400">
                        Drop task here
                    </div>
                )}
            </div>
        </section>
    )
}

const DraggableTaskCard = ({ task, disabled, children }) => {
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id: task._id,
        data: { task },
        disabled
    })

    const style = transform
        ? {
            transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`
        }
        : undefined

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            className={`${disabled ? '' : 'cursor-grab active:cursor-grabbing'} ${isDragging ? 'z-40 opacity-60' : ''}`}
        >
            {children}
        </div>
    )
}

const Task = ({ isLightTheme, toggleTheme }) => {
    const navigate = useNavigate()
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const userId = user._id || ''
    const isAdmin = user.role === 'admin'
    const { viewMode, isTableView, showCardView, showTableView } = useTaskViewMode()

    const [tasks, setTasks] = useState([])
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(false)
    const [usersLoading, setUsersLoading] = useState(false)
    const [showAddTaskModal, setShowAddTaskModal] = useState(false)
    const [selectedCalendarDate, setSelectedCalendarDate] = useState(new Date())
    const [newTask, setNewTask] = useState('')
    const [newDescription, setNewDescription] = useState('')
    const [newAssignTo, setNewAssignTo] = useState('')
    const [newCreatedDate, setNewCreatedDate] = useState(moment().format('YYYY-MM-DD'))
    const [newDueDate, setNewDueDate] = useState('')
    const [newPriority, setNewPriority] = useState('medium')
    const [newTaskFile, setNewTaskFile] = useState(null)
    const [editingId, setEditingId] = useState(null)
    const [editTitle, setEditTitle] = useState('')
    const [editDescription, setEditDescription] = useState('')
    const [editStatus, setEditStatus] = useState('pending')
    const [editPriority, setEditPriority] = useState('medium')
    const [editAssignTo, setEditAssignTo] = useState('')
    const [editCreatedDate, setEditCreatedDate] = useState('')
    const [editDueDate, setEditDueDate] = useState('')
    const [editTaskFile, setEditTaskFile] = useState(null)
    const [activeFilter, setActiveFilter] = useState('all')
    const [searchText, setSearchText] = useState('')
    const [sortBy, setSortBy] = useState('createdNewest')
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8
            }
        })
    )

    const fetchTasks = useCallback(async () => {
        setLoading(true)
        try {
            const taskUrl = isAdmin ? `${API_URL}/tasks/gettasks?includeDeleted=true` : `${API_URL}/tasks/gettasks`

            const response = await fetch(taskUrl, {
                method: 'GET',
                headers: {
                    ...getAuthHeaders(),
                    'Content-Type': 'application/json'
                }
            })

            const data = await readApiResponse(response, navigate)

            const safeTasks = Array.isArray(data) ? data : []
            safeTasks.sort((a, b) => {
                const priorityDiff = (priorityOrder[a.priority] || priorityOrder.medium) - (priorityOrder[b.priority] || priorityOrder.medium)
                if (priorityDiff !== 0) return priorityDiff

                return new Date(b.createdDate || b.createdAt || 0) - new Date(a.createdDate || a.createdAt || 0)
            })
            setTasks(safeTasks)
            setError('')
        } catch (err) {
            setError(err.message || 'Failed to fetch tasks')
        } finally {
            setLoading(false)
        }
    }, [isAdmin, navigate])

    const fetchUsers = useCallback(async () => {
        setUsersLoading(true)
        try {
            const response = await fetch(`${API_URL}/auth/users`, {
                method: 'GET',
                headers: {
                    ...getAuthHeaders(),
                    'Content-Type': 'application/json'
                }
            })

            const data = await readApiResponse(response, navigate)

            setUsers(Array.isArray(data) ? data : [])
        } catch (err) {
            setError(err.message || 'Failed to fetch users')
        } finally {
            setUsersLoading(false)
        }
    }, [navigate])

    useEffect(() => {
        fetchTasks()
        fetchUsers()
    }, [fetchTasks, fetchUsers])

    const assignedToMeCount = useMemo(
        () => tasks.filter((task) => getUserId(task.assignTo) === userId).length,
        [tasks, userId]
    )

    const assignedByMeCount = useMemo(
        () => tasks.filter((task) => getUserId(task.assignBy) === userId).length,
        [tasks, userId]
    )

    const baseFilteredTasks = useMemo(() => {
        if (activeFilter === 'assignedToMe') {
            return tasks.filter((task) => getUserId(task.assignTo) === userId)
        }

        if (activeFilter === 'assignedByMe') {
            return tasks.filter((task) => getUserId(task.assignBy) === userId)
        }

        return tasks
    }, [activeFilter, tasks, userId])

    const filteredTasks = useMemo(() => {
        const searchValue = searchText.trim().toLowerCase()

        const searchedTasks = baseFilteredTasks.filter((task) => {
            if (!searchValue) return true

            const searchableText = [
                task.title,
                task.description,
                task.status,
                getUserLabel(task.assignTo),
                getUserLabel(task.assignBy),
                formatDateLabel(task.createdDate || task.createdAt, ''),
                formatDateLabel(task.dueDate, '')
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()

            return searchableText.includes(searchValue)
        })

        return [...searchedTasks].sort((a, b) => {
            // Always sort by priority first (high > medium > low)
            const priorityDiff = (priorityOrder[a.priority] || priorityOrder.medium) - (priorityOrder[b.priority] || priorityOrder.medium)
            if (priorityDiff !== 0) return priorityDiff

            // Then apply secondary sort
            if (sortBy === 'titleAZ') {
                return (a.title || '').localeCompare(b.title || '')
            }

            if (sortBy === 'titleZA') {
                return (b.title || '').localeCompare(a.title || '')
            }

            if (sortBy === 'dueSoon') {
                return new Date(a.dueDate || '9999-12-31') - new Date(b.dueDate || '9999-12-31')
            }

            if (sortBy === 'dueLate') {
                return new Date(b.dueDate || 0) - new Date(a.dueDate || 0)
            }

            if (sortBy === 'status') {
                const statusOrder = { pending: 1, 'in-progress': 2, completed: 3 }
                return (statusOrder[a.status] || 4) - (statusOrder[b.status] || 4)
            }

            return new Date(b.createdDate || b.createdAt || 0) - new Date(a.createdDate || a.createdAt || 0)
        })
    }, [baseFilteredTasks, searchText, sortBy])

    const showTemporarySuccess = (message) => {
        setSuccess(message)
        setError('')
        setTimeout(() => setSuccess(''), 3000)
    }

    const resetNewTaskForm = () => {
        setNewTask('')
        setNewDescription('')
        setNewAssignTo('')
        setNewCreatedDate(moment().format('YYYY-MM-DD'))
        setNewDueDate('')
        setNewPriority('medium')
        setNewTaskFile(null)
    }

    const resetEditState = () => {
        setEditingId(null)
        setEditTitle('')
        setEditDescription('')
        setEditStatus('pending')
        setEditPriority('medium')
        setEditAssignTo('')
        setEditCreatedDate('')
        setEditDueDate('')
        setEditTaskFile(null)
    }

    const handleAddTask = async (e) => {
        e.preventDefault()

        if (!newTask.trim()) {
            setError('Task title cannot be empty')
            return
        }

        if (!userId) {
            setError('User not logged in. Please login first.')
            return
        }

        if (!newAssignTo.trim()) {
            setError('Assign To user id is required')
            return
        }

        if (newDueDate && moment(newDueDate).isBefore(moment(newCreatedDate), 'day')) {
            setError('Due date created date se pehle nahi ho sakti')
            return
        }

        try {
            const formData = new FormData()
            formData.append('title', newTask.trim())
            formData.append('description', newDescription.trim())
            formData.append('assignTo', newAssignTo.trim())
            formData.append('priority', newPriority)
            formData.append('status', 'pending')
            formData.append('createdDate', newCreatedDate)
            formData.append('dueDate', newDueDate || '')

            if (newTaskFile) {
                formData.append('file', newTaskFile)
            }

            const response = await fetch(`${API_URL}/tasks/addtask`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: formData
            })

            await readApiResponse(response, navigate)

            resetNewTaskForm()
            setShowAddTaskModal(false)
            await fetchTasks()
            showTemporarySuccess('Task added successfully!')
        } catch (err) {
            setError(err.message || 'Failed to add task')
        }
    }

    const handleUpdateTask = async (id, updateData, file = null) => {
        try {
            const hasFile = Boolean(file)
            const body = hasFile ? new FormData() : JSON.stringify(updateData)

            if (hasFile) {
                Object.entries(updateData).forEach(([key, value]) => {
                    body.append(key, value ?? '')
                })
                body.append('file', file)
            }

            const response = await fetch(`${API_URL}/tasks/updatetask/${id}`, {
                method: 'PUT',
                headers: hasFile
                    ? getAuthHeaders()
                    : {
                        ...getAuthHeaders(),
                        'Content-Type': 'application/json'
                    },
                body
            })

            await readApiResponse(response, navigate)

            resetEditState()
            await fetchTasks()
            showTemporarySuccess('Task updated successfully!')
        } catch (err) {
            setError(err.message || 'Failed to update task')
        }
    }

    const handleSoftDeleteTask = async (id) => {
        // if (!window.confirm('Are you sure you want to delete this task?')) {
        //   return
        // }

        try {
            const response = await fetch(`${API_URL}/tasks/deletetask/${id}`, {
                method: 'DELETE',
                headers: {
                    ...getAuthHeaders(),
                    'Content-Type': 'application/json'
                }
            })

            await readApiResponse(response, navigate)

            await fetchTasks()
            showTemporarySuccess('Task deleted successfully!')
        } catch (err) {
            setError(err.message || 'Failed to delete task')
        }
    }

    const handlePermanentDeleteTask = async (id) => {
        // if (!window.confirm('Permanently delete this task? This cannot be undone.')) {
        //   return
        // }

        try {
            const response = await fetch(`${API_URL}/tasks/permanentdelete/${id}`, {
                method: 'DELETE',
                headers: {
                    ...getAuthHeaders(),
                    'Content-Type': 'application/json'
                }
            })

            await readApiResponse(response, navigate)

            await fetchTasks()
            showTemporarySuccess('Task permanently deleted successfully!')
        } catch (err) {
            setError(err.message || 'Failed to permanently delete task')
        }
    }

    const handleRestoreTask = async (id) => {
        try {
            const response = await fetch(`${API_URL}/tasks/restore/${id}`, {
                method: 'PATCH',
                headers: {
                    ...getAuthHeaders(),
                    'Content-Type': 'application/json'
                }
            })

            await readApiResponse(response, navigate)

            await fetchTasks()
            showTemporarySuccess('Task restored successfully!')
        } catch (err) {
            setError(err.message || 'Failed to restore task')
        }
    }

    const handleChangeStatus = (task, newStatus) => {
        if (task.isDeleted) return

        handleUpdateTask(task._id, {
            status: newStatus
        })
    }

    const handleTaskDragEnd = ({ active, over }) => {
        if (!over) return

        const nextStatus = over.id
        const task = active.data.current?.task || tasks.find((item) => item._id === active.id)

        if (!task || task.isDeleted || task.status === nextStatus) return

        handleChangeStatus(task, nextStatus)
    }

    const handleSaveEdit = (id) => {
        if (!editTitle.trim()) {
            setError('Task title cannot be empty')
            return
        }

        if (editDueDate && moment(editDueDate).isBefore(moment(editCreatedDate), 'day')) {
            setError('Due date created date se pehle nahi ho sakti')
            return
        }

        const updateData = {
            title: editTitle.trim(),
            description: editDescription.trim(),
            status: editStatus,
            priority: editPriority,
            createdDate: editCreatedDate || null,
            dueDate: editDueDate || null
        }

        if (isAdmin) {
            updateData.assignTo = editAssignTo
        }

        handleUpdateTask(id, updateData, editTaskFile)
    }

    const visibleStats = {
        total: filteredTasks.length,
        pending: filteredTasks.filter((task) => task.status === 'pending').length,
        inProgress: filteredTasks.filter((task) => task.status === 'in-progress').length,
        completed: filteredTasks.filter((task) => task.status === 'completed').length
    }

    const filteredTasksByStatus = useMemo(() => {
        return statusColumns.reduce((groups, column) => {
            groups[column.id] = filteredTasks.filter((task) => task.status === column.id)
            return groups
        }, {})
    }, [filteredTasks])

    const tasksByDueDate = useMemo(() => {
        const groupedTasks = {}

        filteredTasks.forEach((task) => {
            if (!task.dueDate || task.isDeleted) return

            const dateKey = moment(task.dueDate).format('YYYY-MM-DD')
            groupedTasks[dateKey] = [...(groupedTasks[dateKey] || []), task]
        })

        return groupedTasks
    }, [filteredTasks])

    const selectedDateKey = moment(selectedCalendarDate).format('YYYY-MM-DD')
    const selectedDateTasks = tasksByDueDate[selectedDateKey] || []

    const getStatusCount = (list, status) => {
        return list.filter((task) => task.status === status).length
    }

    const taskCalendarPanel = (
        <div className="glass-panel mt-8 rounded-[28px] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-xl font-black text-white">Task Calendar</h2>
                    <p className="mt-1 text-sm text-slate-300">Due date ke hisab se tasks calendar par mark honge.</p>
                </div>
                <p className="rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1 text-sm font-semibold text-cyan-100">
                    Selected: {formatDateLabel(selectedCalendarDate)}
                </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
                <Calendar
                    value={selectedCalendarDate}
                    onChange={setSelectedCalendarDate}
                    tileClassName={({ date, view }) => {
                        if (view !== 'month') return ''
                        const dateKey = moment(date).format('YYYY-MM-DD')
                        return tasksByDueDate[dateKey]?.length ? 'task-calendar-has-tasks' : ''
                    }}
                    tileContent={({ date, view }) => {
                        if (view !== 'month') return null
                        const dateKey = moment(date).format('YYYY-MM-DD')
                        const dateTasks = tasksByDueDate[dateKey] || []
                        return dateTasks.length ? (
                            <span className="mt-1 block text-[11px] font-black text-cyan-200">
                                {dateTasks.length}
                            </span>
                        ) : null
                    }}
                />

                <div className="rounded-2xl border border-white/10 bg-white/8 p-4">
                    <h3 className="text-lg font-black text-white">Selected Date Tasks</h3>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold">
                        <span className="rounded-full bg-slate-500/20 px-2 py-1 text-slate-200">
                            Pending: {getStatusCount(selectedDateTasks, 'pending')}
                        </span>
                        <span className="rounded-full bg-amber-500/20 px-2 py-1 text-amber-100">
                            Progress: {getStatusCount(selectedDateTasks, 'in-progress')}
                        </span>
                        <span className="rounded-full bg-emerald-500/20 px-2 py-1 text-emerald-100">
                            Done: {getStatusCount(selectedDateTasks, 'completed')}
                        </span>
                    </div>
                    <div className="mt-3 space-y-3">
                        {selectedDateTasks.length > 0 ? (
                            selectedDateTasks.map((task) => (
                                <div key={task._id} className="rounded-2xl border border-white/10 bg-slate-950/35 p-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="font-bold text-white">{task.title}</p>
                                            <p className="mt-1 text-xs text-slate-300">To: {getUserLabel(task.assignTo)}</p>
                                        </div>
                                        <span className="rounded-full bg-cyan-500/20 px-2 py-1 text-[11px] font-bold text-cyan-100">
                                            {task.status}
                                        </span>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-300">
                                Is date par koi visible task nahi hai.
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )

    return (
        <div className="task-page min-h-screen px-4 py-8 sm:px-6 lg:px-9">
            <div className="mx-auto max-w-7xl">
                <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.28em] text-cyan-200/80">Task Command</p>
                        <h1 className={`text-4xl font-black tracking-tight md:text-5xl ${isLightTheme ? 'text-slate-950' : 'text-white'}`}>My Tasks</h1>
                        <p className={`mt-3 max-w-2xl text-base ${isLightTheme ? 'text-slate-700' : 'text-slate-300'}`}>Assign, track, and filter tasks with a cleaner production dashboard experience.</p>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-center">
                        <div className="rounded-2xl border border-cyan-300/20 bg-cyan-400/10 px-4 py-3">
                            <p className="text-2xl font-black text-cyan-200">{tasks.length}</p>
                            <p className="text-xs font-semibold text-slate-300">Total</p>
                        </div>
                        <div className="rounded-2xl border border-violet-300/20 bg-violet-400/10 px-4 py-3">
                            <p className="text-2xl font-black text-violet-200">{assignedToMeCount}</p>
                            <p className="text-xs font-semibold text-slate-300">To Me</p>
                        </div>
                        <div className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-3">
                            <p className="text-2xl font-black text-emerald-200">{assignedByMeCount}</p>
                            <p className="text-xs font-semibold text-slate-300">By Me</p>
                        </div>
                    </div>
                </div>

                <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
                    <button
                        type="button"
                        onClick={() => setShowAddTaskModal(true)}
                        className="max-w-xs premium-button"
                    >
                        + Add Task
                    </button>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={toggleTheme}
                            className={`rounded-2xl border px-4 py-3 text-sm font-bold shadow-lg transition ${isLightTheme ? 'border-slate-300 bg-white text-slate-900' : 'border-white/10 bg-white/8 text-slate-200 hover:bg-white/12'
                                }`}
                        >
                            {isLightTheme ? 'Dark Theme' : 'Light Theme'}
                        </button>
                        <button
                            type="button"
                            onClick={showCardView}
                            className={`rounded-2xl border px-4 py-3 text-sm font-bold shadow-lg transition ${viewMode === 'card' ? 'border-cyan-300/30 bg-cyan-500 text-white' : 'border-white/10 bg-white/8 text-slate-300 hover:bg-white/12'
                                }`}
                        >
                            Card View
                        </button>
                        <button
                            type="button"
                            onClick={showTableView}
                            className={`rounded-2xl border px-4 py-3 text-sm font-bold shadow-lg transition ${isTableView ? 'border-cyan-300/30 bg-cyan-500 text-white' : 'border-white/10 bg-white/8 text-slate-300 hover:bg-white/12'
                                }`}
                        >
                            Table View
                        </button>
                    </div>
                </div>

                {showAddTaskModal && (
                    <div className="fixed inset-y-0 left-0 right-0 z-[80] flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm md:left-72">
                        <div className="glass-panel max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[28px] p-6 md:p-8">
                            <div className="mb-5 flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-sm font-semibold uppercase tracking-[0.22em] text-cyan-200">New Task</p>
                                    <h2 className="mt-1 text-3xl font-black text-white">Add Task</h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        resetNewTaskForm()
                                        setShowAddTaskModal(false)
                                    }}
                                    className="rounded-2xl border border-white/10 bg-white/10 px-4 py-2 font-bold text-slate-200 hover:bg-white/15"
                                >
                                    Close
                                </button>
                            </div>

                            <form onSubmit={handleAddTask} className="space-y-4">
                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-200">Task Title</label>
                                    <input
                                        type="text"
                                        value={newTask}
                                        onChange={(e) => setNewTask(e.target.value)}
                                        placeholder="Enter task title..."
                                        className="premium-input"
                                        autoFocus
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-200">Description (Optional)</label>
                                    <textarea
                                        value={newDescription}
                                        onChange={(e) => setNewDescription(e.target.value)}
                                        placeholder="Enter task description..."
                                        className="premium-input h-24 resize-none"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-200">Assign To</label>
                                    <select
                                        value={newAssignTo}
                                        onChange={(e) => setNewAssignTo(e.target.value)}
                                        className="premium-input"
                                        disabled={usersLoading}
                                    >
                                        <option value="">
                                            {usersLoading ? 'Loading users...' : 'Select a user'}
                                        </option>
                                        {users.map((listUser) => (
                                            <option key={listUser._id} value={listUser._id}>
                                                {listUser.name || 'No Name'} ({listUser.email})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid gap-4 md:grid-cols-2">
                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-200">Created Date</label>
                                        <input
                                            type="date"
                                            value={newCreatedDate}
                                            onChange={(e) => setNewCreatedDate(e.target.value)}
                                            className="premium-input"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-200">Due Date</label>
                                        <input
                                            type="date"
                                            value={newDueDate}
                                            min={newCreatedDate}
                                            onChange={(e) => setNewDueDate(e.target.value)}
                                            className="premium-input"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-200">Priority</label>
                                    <select
                                        value={newPriority}
                                        onChange={(e) => setNewPriority(e.target.value)}
                                        className="premium-input"
                                    >
                                        <option value="high">High</option>
                                        <option value="medium">Medium</option>
                                        <option value="low">Low</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-200">Task File (Optional)</label>
                                    <input
                                        type="file"
                                        onChange={(e) => setNewTaskFile(e.target.files[0] || null)}
                                        className="premium-input"
                                    />
                                </div>

                                <button type="submit" className="premium-button">
                                    + Add Task
                                </button>
                            </form>
                        </div>
                    </div>
                )}

                <div className="mb-7 flex flex-wrap gap-3">
                    <button
                        onClick={() => setActiveFilter('all')}
                        className={`rounded-2xl border px-5 py-3 text-sm font-bold shadow-lg transition ${activeFilter === 'all' ? 'border-cyan-300/30 bg-cyan-500 text-white shadow-cyan-500/20' : 'border-white/10 bg-white/8 text-slate-300 hover:bg-white/12'
                            }`}
                    >
                        All Tasks ({tasks.length})
                    </button>
                    <button
                        onClick={() => setActiveFilter('assignedToMe')}
                        className={`rounded-2xl border px-5 py-3 text-sm font-bold shadow-lg transition ${activeFilter === 'assignedToMe' ? 'border-emerald-300/30 bg-emerald-500 text-white shadow-emerald-500/20' : 'border-white/10 bg-white/8 text-slate-300 hover:bg-white/12'
                            }`}
                    >
                        Assigned To Me ({assignedToMeCount})
                    </button>
                    <button
                        onClick={() => setActiveFilter('assignedByMe')}
                        className={`rounded-2xl border px-5 py-3 text-sm font-bold shadow-lg transition ${activeFilter === 'assignedByMe' ? 'border-violet-300/30 bg-violet-500 text-white shadow-violet-500/20' : 'border-white/10 bg-white/8 text-slate-300 hover:bg-white/12'
                            }`}
                    >
                        Assigned By Me ({assignedByMeCount})
                    </button>
                </div>

                <div className="glass-panel mb-7 rounded-[24px] p-4">
                    <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-200">Search Tasks</label>
                            <input
                                type="search"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                placeholder="Search title, user, status, date..."
                                className="premium-input"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-200">Sort By</label>
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="premium-input"
                            >
                                <option value="createdNewest">Created newest</option>
                                <option value="dueSoon">Due date soon</option>
                                <option value="dueLate">Due date late</option>
                                <option value="titleAZ">Title A to Z</option>
                                <option value="titleZA">Title Z to A</option>
                                <option value="status">Status</option>
                            </select>
                        </div>
                    </div>
                </div>

                {success && (
                    <div className="mb-4 flex items-center justify-between rounded-2xl border border-emerald-300/30 bg-emerald-400/12 px-4 py-3 text-emerald-100">
                        <span>{success}</span>
                        <button onClick={() => setSuccess('')} className="font-bold text-emerald-100">
                            x
                        </button>
                    </div>
                )}

                {error && (
                    <div className="mb-4 flex items-center justify-between rounded-2xl border border-rose-300/30 bg-rose-400/12 px-4 py-3 text-rose-100">
                        <span>{error}</span>
                        <button onClick={() => setError('')} className="font-bold text-rose-100">
                            x
                        </button>
                    </div>
                )}

                {loading && (
                    <div className="glass-panel rounded-[28px] py-12 text-center">
                        <div className="mx-auto mb-4 flex w-fit gap-2 text-cyan-200">
                            <span className="loader-dot" />
                            <span className="loader-dot [animation-delay:120ms]" />
                            <span className="loader-dot [animation-delay:240ms]" />
                        </div>
                        <p className="text-lg text-slate-300">Loading tasks...</p>
                    </div>
                )}

                {!loading && !isTableView && (
                    <DndContext sensors={sensors} onDragEnd={handleTaskDragEnd}>
                        {filteredTasks.length > 0 ? (
                            <div className="grid gap-4 xl:grid-cols-3">
                                {statusColumns.map((column) => {
                                    const columnTasks = filteredTasksByStatus[column.id] || []

                                    return (
                                        <DroppableTaskColumn key={column.id} column={column} tasks={columnTasks}>
                                            {columnTasks.map((task) => (
                                                <DraggableTaskCard
                                                    key={task._id}
                                                    task={task}
                                                    disabled={task.isDeleted || editingId === task._id}
                                                >
                                                    <div
                                                        className={`glass-panel rounded-[24px] border-l-4 p-5 transition duration-200 hover:-translate-y-1 ${task.isDeleted ? 'border-l-slate-500 opacity-75' : isTaskOverdue(task) ? 'border-l-rose-500' : 'border-l-emerald-400'
                                                            }`}
                                                    >
                                                        {editingId === task._id ? (
                                                            <div className="space-y-3">
                                                                <input
                                                                    type="text"
                                                                    value={editTitle}
                                                                    onChange={(e) => setEditTitle(e.target.value)}
                                                                    placeholder="Task title..."
                                                                    className="premium-input"
                                                                    autoFocus
                                                                />

                                                                <textarea
                                                                    value={editDescription}
                                                                    onChange={(e) => setEditDescription(e.target.value)}
                                                                    placeholder="Task description..."
                                                                    className="premium-input h-20 resize-none"
                                                                />

                                                                <select
                                                                    value={editStatus}
                                                                    onChange={(e) => setEditStatus(e.target.value)}
                                                                    className="premium-input"
                                                                >
                                                                    <option value="pending">Pending</option>
                                                                    <option value="in-progress">In Progress</option>
                                                                    <option value="completed">Completed</option>
                                                                </select>

                                                                <select
                                                                    value={editPriority}
                                                                    onChange={(e) => setEditPriority(e.target.value)}
                                                                    className="premium-input"
                                                                >
                                                                    <option value="high">High Priority</option>
                                                                    <option value="medium">Medium Priority</option>
                                                                    <option value="low">Low Priority</option>
                                                                </select>

                                                                {isAdmin && (
                                                                    <select
                                                                        value={editAssignTo}
                                                                        onChange={(e) => setEditAssignTo(e.target.value)}
                                                                        className="premium-input"
                                                                        disabled={usersLoading}
                                                                    >
                                                                        <option value="">
                                                                            {usersLoading ? 'Loading users...' : 'Select assignee'}
                                                                        </option>
                                                                        {users.map((listUser) => (
                                                                            <option key={listUser._id} value={listUser._id}>
                                                                                {listUser.name || 'No Name'} ({listUser.email})
                                                                            </option>
                                                                        ))}
                                                                    </select>
                                                                )}

                                                                <div className="grid gap-3 md:grid-cols-2">
                                                                    <div>
                                                                        <label className="mb-2 block text-sm font-semibold text-slate-200">Created Date</label>
                                                                        <input
                                                                            type="date"
                                                                            value={editCreatedDate}
                                                                            onChange={(e) => setEditCreatedDate(e.target.value)}
                                                                            className="premium-input"
                                                                        />
                                                                    </div>

                                                                    <div>
                                                                        <label className="mb-2 block text-sm font-semibold text-slate-200">Due Date</label>
                                                                        <input
                                                                            type="date"
                                                                            value={editDueDate}
                                                                            min={editCreatedDate || undefined}
                                                                            onChange={(e) => setEditDueDate(e.target.value)}
                                                                            className="premium-input"
                                                                        />
                                                                    </div>
                                                                </div>

                                                                <div>
                                                                    <label className="mb-2 block text-sm font-semibold text-slate-200">Replace Task File</label>
                                                                    <input
                                                                        type="file"
                                                                        onChange={(e) => setEditTaskFile(e.target.files[0] || null)}
                                                                        className="premium-input"
                                                                    />
                                                                    {task.fileUrl && !editTaskFile && (
                                                                        <a
                                                                            href={task.fileUrl}
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                            className="mt-2 inline-block text-sm font-semibold text-cyan-200 hover:text-white"
                                                                        >
                                                                            Current file: {task.fileOriginalName || 'Open attachment'}
                                                                        </a>
                                                                    )}
                                                                </div>

                                                                <div className="flex gap-2">
                                                                    <button
                                                                        onClick={() => handleSaveEdit(task._id)}
                                                                        className="flex-1 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 font-bold text-white shadow-lg shadow-emerald-500/20 hover:-translate-y-0.5"
                                                                    >
                                                                        Save
                                                                    </button>
                                                                    <button
                                                                        onClick={resetEditState}
                                                                        className="flex-1 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 font-bold text-slate-200 hover:bg-white/15"
                                                                    >
                                                                        Cancel
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <div>
                                                                <div className="mb-3 flex items-start justify-between gap-4">
                                                                    <div className="flex-1">
                                                                        <h3 className="mb-1 text-xl font-black text-white">{task.title}</h3>
                                                                        {task.description && <p className="mb-3 text-sm leading-6 text-slate-300">{task.description}</p>}
                                                                        <div className="space-y-1 text-sm text-slate-300">
                                                                            <p>
                                                                                <span className="font-semibold text-white">Assign To:</span>{' '}
                                                                                {getUserLabel(task.assignTo)}
                                                                            </p>
                                                                            <p>
                                                                                <span className="font-semibold text-white">Assign By:</span>{' '}
                                                                                {getUserLabel(task.assignBy)}
                                                                            </p>
                                                                        </div>
                                                                        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                                                                            <span className="rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1 text-cyan-100">
                                                                                Created: {formatDateLabel(task.createdDate || task.createdAt)}
                                                                            </span>
                                                                            <span className={`rounded-full px-3 py-1 ${getPriorityClass(task.priority)}`}>
                                                                                Priority: {getPriorityLabel(task.priority || 'medium')}
                                                                            </span>
                                                                            <span
                                                                                className={`rounded-full px-3 py-1 ${isTaskOverdue(task)
                                                                                    ? 'border border-rose-300/30 bg-rose-400/15 text-rose-100'
                                                                                    : 'border border-emerald-300/30 bg-emerald-400/15 text-emerald-100'
                                                                                    }`}
                                                                            >
                                                                                Due: {formatDateLabel(task.dueDate)}
                                                                            </span>
                                                                        </div>
                                                                        {task.fileUrl && (
                                                                            <a
                                                                                href={task.fileUrl}
                                                                                target="_blank"
                                                                                rel="noreferrer"
                                                                                className="mt-3 inline-block rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-400/20"
                                                                            >
                                                                                Open file: {task.fileOriginalName || 'Attachment'}
                                                                            </a>
                                                                        )}
                                                                    </div>

                                                                    <span
                                                                        className={`rounded-full px-3 py-1 text-xs font-semibold text-white ${task.isDeleted
                                                                            ? 'bg-slate-700'
                                                                            : task.status === 'completed'
                                                                                ? 'bg-emerald-500'
                                                                                : task.status === 'in-progress'
                                                                                    ? 'bg-amber-500'
                                                                                    : 'bg-slate-600'
                                                                            }`}
                                                                    >
                                                                        {task.isDeleted ? 'Inactive' : task.status.charAt(0).toUpperCase() + task.status.slice(1)}
                                                                    </span>
                                                                </div>

                                                                {!task.isDeleted && (
                                                                    <div className="mb-3 flex flex-wrap gap-2">
                                                                        <button
                                                                            onClick={() => handleChangeStatus(task, 'pending')}
                                                                            className={`rounded-full border px-3 py-2 text-xs font-bold transition ${task.status === 'pending'
                                                                                ? 'border-slate-300/30 bg-slate-500 text-white'
                                                                                : 'border-white/10 bg-white/8 text-slate-300 hover:bg-white/12'
                                                                                }`}
                                                                        >
                                                                            Pending
                                                                        </button>
                                                                        <button
                                                                            onClick={() => handleChangeStatus(task, 'in-progress')}
                                                                            className={`rounded-full border px-3 py-2 text-xs font-bold transition ${task.status === 'in-progress'
                                                                                ? 'border-amber-300/30 bg-amber-500 text-white'
                                                                                : 'border-amber-300/15 bg-amber-400/10 text-amber-100 hover:bg-amber-400/15'
                                                                                }`}
                                                                        >
                                                                            In Progress
                                                                        </button>
                                                                        <button
                                                                            onClick={() => handleChangeStatus(task, 'completed')}
                                                                            className={`rounded-full border px-3 py-2 text-xs font-bold transition ${task.status === 'completed'
                                                                                ? 'border-emerald-300/30 bg-emerald-500 text-white'
                                                                                : 'border-emerald-300/15 bg-emerald-400/10 text-emerald-100 hover:bg-emerald-400/15'
                                                                                }`}
                                                                        >
                                                                            Completed
                                                                        </button>
                                                                    </div>
                                                                )}

                                                                {canManageTask(task, user) && (
                                                                    <div className="flex flex-wrap gap-3">
                                                                        <button
                                                                            onClick={() => {
                                                                                setEditingId(task._id)
                                                                                setEditTitle(task.title)
                                                                                setEditDescription(task.description || '')
                                                                                setEditStatus(task.status)
                                                                                setEditPriority(task.priority || 'medium')
                                                                                setEditAssignTo(getUserId(task.assignTo))
                                                                                setEditCreatedDate(getDateInputValue(task.createdDate || task.createdAt))
                                                                                setEditDueDate(getDateInputValue(task.dueDate))
                                                                                setEditTaskFile(null)
                                                                            }}
                                                                            className="min-w-24 flex-1 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 hover:-translate-y-0.5"
                                                                        >
                                                                            Edit
                                                                        </button>
                                                                        <button
                                                                            onClick={() => handleSoftDeleteTask(task._id)}
                                                                            className="min-w-24 flex-1 rounded-2xl bg-gradient-to-r from-rose-500 to-red-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-rose-500/20 hover:-translate-y-0.5"
                                                                        >
                                                                            Delete
                                                                        </button>
                                                                        <button
                                                                            onClick={() => handlePermanentDeleteTask(task._id)}
                                                                            className="min-w-36 flex-[1.2] rounded-2xl bg-gradient-to-r from-red-700 to-red-950 px-4 py-3 text-sm font-bold leading-tight text-white shadow-lg shadow-red-900/30 hover:-translate-y-0.5"
                                                                        >
                                                                            Permanent Delete
                                                                        </button>
                                                                        {task.isDeleted && (
                                                                            <button
                                                                                onClick={() => handleRestoreTask(task._id)}
                                                                                className="min-w-24 flex-1 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 hover:-translate-y-0.5"
                                                                            >
                                                                                Restore
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </DraggableTaskCard>
                                            ))}
                                        </DroppableTaskColumn>
                                    )
                                })}
                            </div>
                        ) : (
                            <div className="glass-panel col-span-full rounded-[28px] border-2 border-dashed border-white/15 py-16 text-center">
                                <p className="text-xl font-bold text-slate-200">No tasks found for this filter</p>
                                <p className="mt-2 text-slate-400">Create a task or switch the filter to check other records.</p>
                            </div>
                        )}
                    </DndContext>
                )}

                {!loading && isTableView && (
                    <div className="glass-panel overflow-x-auto rounded-[28px]">
                        {filteredTasks.length > 0 ? (
                            <table className="w-full min-w-[1080px] text-left text-sm">
                                <thead className="border-b border-white/10 bg-white/8 text-slate-200">
                                    <tr>
                                        <th className="px-4 py-4">Title</th>
                                        <th className="px-4 py-4">Assign To</th>
                                        <th className="px-4 py-4">Assign By</th>
                                        <th className="px-4 py-4">Created</th>
                                        <th className="px-4 py-4">Due</th>
                                        <th className="px-4 py-4">Priority</th>
                                        <th className="px-4 py-4">File</th>
                                        <th className="px-4 py-4">Status</th>
                                        <th className="px-4 py-4">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredTasks.map((task) => (
                                        <tr key={task._id} className="border-b border-white/8 text-slate-200 last:border-b-0">
                                            <td className="px-4 py-4">
                                                <p className="font-bold text-white">{task.title}</p>
                                                {task.description && <p className="mt-1 line-clamp-2 text-xs text-slate-400">{task.description}</p>}
                                            </td>
                                            <td className="px-4 py-4">{getUserLabel(task.assignTo)}</td>
                                            <td className="px-4 py-4">{getUserLabel(task.assignBy)}</td>
                                            <td className="px-4 py-4">{formatDateLabel(task.createdDate || task.createdAt)}</td>
                                            <td className={`px-4 py-4 ${isTaskOverdue(task) ? 'font-bold text-rose-200' : ''}`}>{formatDateLabel(task.dueDate)}</td>
                                            <td className="px-4 py-4">
                                                <span className={`rounded-full px-3 py-1 text-xs font-bold ${getPriorityClass(task.priority)}`}>
                                                    {getPriorityLabel(task.priority || 'medium')}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4">
                                                {task.fileUrl ? (
                                                    <a
                                                        href={task.fileUrl}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="font-bold text-cyan-200 hover:text-white"
                                                    >
                                                        {task.fileOriginalName || 'Open'}
                                                    </a>
                                                ) : (
                                                    <span className="text-slate-500">No file</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-4">
                                                <span className={`rounded-full px-3 py-1 text-xs font-bold text-white ${task.isDeleted
                                                    ? 'bg-slate-700'
                                                    : task.status === 'completed'
                                                        ? 'bg-emerald-500'
                                                        : task.status === 'in-progress'
                                                            ? 'bg-amber-500'
                                                            : 'bg-slate-600'
                                                    }`}>
                                                    {task.isDeleted ? 'Inactive' : task.status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="flex flex-wrap gap-2">
                                                    {!task.isDeleted && (
                                                        <>
                                                            <button onClick={() => handleChangeStatus(task, 'pending')} className="rounded-xl border border-white/10 bg-white/8 px-3 py-2 text-xs font-bold text-slate-200">Pending</button>
                                                            <button onClick={() => handleChangeStatus(task, 'in-progress')} className="rounded-xl border border-amber-300/20 bg-amber-400/15 px-3 py-2 text-xs font-bold text-amber-100">Progress</button>
                                                            <button onClick={() => handleChangeStatus(task, 'completed')} className="rounded-xl border border-emerald-300/20 bg-emerald-400/15 px-3 py-2 text-xs font-bold text-emerald-100">Done</button>
                                                        </>
                                                    )}
                                                    {canManageTask(task, user) && (
                                                        <>
                                                            <button
                                                                onClick={() => {
                                                                    setEditingId(task._id)
                                                                    setEditTitle(task.title)
                                                                    setEditDescription(task.description || '')
                                                                    setEditStatus(task.status)
                                                                    setEditPriority(task.priority || 'medium')
                                                                    setEditAssignTo(getUserId(task.assignTo))
                                                                    setEditCreatedDate(getDateInputValue(task.createdDate || task.createdAt))
                                                                    setEditDueDate(getDateInputValue(task.dueDate))
                                                                    setEditTaskFile(null)
                                                                    showCardView()
                                                                }}
                                                                className="rounded-xl bg-cyan-600 px-3 py-2 text-xs font-bold text-white"
                                                            >
                                                                Edit
                                                            </button>
                                                            <button onClick={() => handleSoftDeleteTask(task._id)} className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white">Delete</button>
                                                            {task.isDeleted && (
                                                                <button onClick={() => handleRestoreTask(task._id)} className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Restore</button>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <div className="py-16 text-center">
                                <p className="text-xl font-bold text-slate-200">No tasks found for this filter</p>
                                <p className="mt-2 text-slate-400">Search clear karo ya doosra filter select karo.</p>
                            </div>
                        )}
                    </div>
                )}

                {!loading && taskCalendarPanel}

                {!loading && filteredTasks.length > 0 && (
                    <div className="glass-panel mt-8 rounded-[28px] p-6">
                        <h2 className="mb-4 text-xl font-black text-white">Task Stats</h2>
                        <div className="grid grid-cols-2 gap-4 text-center md:grid-cols-4">
                            <div className="rounded-2xl border border-cyan-300/20 bg-cyan-400/10 p-4">
                                <p className="text-2xl font-black text-cyan-200">{visibleStats.total}</p>
                                <p className="text-sm text-slate-300">Visible Total</p>
                            </div>
                            <div className="rounded-2xl border border-slate-300/20 bg-slate-400/10 p-4">
                                <p className="text-2xl font-black text-slate-200">{visibleStats.pending}</p>
                                <p className="text-sm text-slate-300">Pending</p>
                            </div>
                            <div className="rounded-2xl border border-amber-300/20 bg-amber-400/10 p-4">
                                <p className="text-2xl font-black text-amber-200">{visibleStats.inProgress}</p>
                                <p className="text-sm text-slate-300">In Progress</p>
                            </div>
                            <div className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 p-4">
                                <p className="text-2xl font-black text-emerald-200">{visibleStats.completed}</p>
                                <p className="text-sm text-slate-300">Completed</p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default Task
