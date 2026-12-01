import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { recordTaskCompletion } from '../utils/plantState'

export default function GroupTasks({ groupId, isAdmin, currentUser }) {
  const [tasks, setTasks] = useState([])
  const [reminders, setReminders] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [message, setMessage] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // Reminder form state (Admin)
  const [remindTaskId, setRemindTaskId] = useState(null)
  const [remindUser, setRemindUser] = useState('EVERYONE')
  const [remindMessage, setRemindMessage] = useState('Please remember to complete this task!')
  const [sendingReminder, setSendingReminder] = useState(false)

  const token = localStorage.getItem('session_token')
  const effectiveUsername = currentUser || localStorage.getItem('username')

  const loadTasks = async () => {
    if (!groupId || !token) return
    setLoading(true)
    try {
      const res = await api.getGroupTasks(token, groupId)
      if (res.success) {
        setTasks(res.tasks || [])
      } else {
        setMessage({ type: 'error', text: res.error || 'Failed to load tasks' })
      }
    } catch (err) {
      console.error('Failed to load group tasks:', err)
      setMessage({
        type: 'error',
        text: err?.response?.data?.error || err?.response?.data?.detail || err?.message || 'Network error loading group tasks'
      })
    } finally {
      setLoading(false)
    }
  }

  const loadReminders = async () => {
    if (!groupId || !token) return
    try {
      const res = await api.getTaskReminders(token, groupId)
      if (res.success) {
        setReminders(res.reminders || [])
      }
    } catch (err) {
      console.error('Failed to load task reminders:', err)
    }
  }

  const loadMembers = async () => {
    if (!groupId || !token) return
    try {
      const res = await api.getGroupMembers(token, groupId)
      if (res.success && res.members) {
        setMembers(res.members)
      }
    } catch (err) {
      console.error('Failed to load members for reminders:', err)
    }
  }

  useEffect(() => {
    loadTasks()
    loadReminders()
    loadMembers()
  }, [groupId])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage(null)

    const cleanTitle = title.trim()
    if (!cleanTitle) {
      setMessage({ type: 'error', text: 'Task title is required' })
      return
    }

    setSubmitting(true)
    try {
      const res = await api.createGroupTask(token, groupId, {
        title: cleanTitle,
        description: description.trim()
      })
      if (res.success) {
        setMessage({ type: 'success', text: 'Task created successfully!' })
        setTitle('')
        setDescription('')
        setShowForm(false)
        loadTasks()
      } else {
        setMessage({ type: 'error', text: res.error || 'Failed to create task' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Could not create task. Only admins can create tasks.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggle = async (taskId) => {
    try {
      const res = await api.toggleGroupTask(token, groupId, taskId)
      if (res.success) {
        setTasks((prev) =>
          prev.map((t) => (t.task_id === taskId ? { ...t, completed: res.task.completed } : t))
        )
        if (res.task && res.task.completed) {
          const username = localStorage.getItem('username') || ''
          recordTaskCompletion(username)
        }
        loadReminders()
      }
    } catch {}
  }

  const handleSendReminder = async (e, taskId) => {
    e.preventDefault()
    setSendingReminder(true)
    setMessage(null)
    try {
      const res = await api.setTaskReminder(token, groupId, taskId, {
        remind_user: remindUser,
        message: remindMessage.trim() || 'Please remember to complete this task!'
      })
      if (res.success) {
        setMessage({ type: 'success', text: 'Reminder sent successfully!' })
        setRemindTaskId(null)
        setRemindMessage('Please remember to complete this task!')
        setRemindUser('EVERYONE')
        loadReminders()
      } else {
        setMessage({ type: 'error', text: res.error || 'Failed to set reminder' })
      }
    } catch (err) {
      setMessage({ type: 'error', text: err?.response?.data?.error || 'Failed to send reminder' })
    } finally {
      setSendingReminder(false)
    }
  }

  const handleDismissReminder = async (reminderId) => {
    try {
      const res = await api.dismissTaskReminder(token, groupId, reminderId)
      if (res.success) {
        setReminders((prev) => prev.filter((r) => r.reminder_id !== reminderId))
      }
    } catch (err) {
      console.error('Failed to dismiss reminder:', err)
    }
  }

  return (
    <div className="group-space-section" style={{ marginTop: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <h3 style={{ margin: 0 }}>Group Tasks</h3>
        {isAdmin && (
          <button
            type="button"
            className="btn-submit"
            style={{ width: 'auto', margin: 0, padding: '0.4rem 0.8rem', fontSize: '0.9rem' }}
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? 'Cancel' : '+ New Task'}
          </button>
        )}
      </div>

      {!isAdmin && (
        <p style={{ fontSize: '0.85rem', color: '#6b7280', margin: '0.25rem 0 0.75rem' }}>
          ℹ️ Only group admins can create tasks in this group space.
        </p>
      )}

      {message && <div className={`message ${message.type}`}>{message.text}</div>}

      {showForm && isAdmin && (
        <form onSubmit={handleSubmit} style={{ marginBottom: '1rem', padding: '1rem', background: '#f9fafb', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
          <h4 style={{ marginTop: 0 }}>Create Group Task (Admin)</h4>
          <div className="form-group">
            <label>Task Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Prepare presentation slides"
              maxLength={200}
              required
            />
          </div>
          <div className="form-group">
            <label>Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Details about this task..."
              maxLength={2000}
              rows={2}
            />
          </div>
          <button className="btn-submit" type="submit" disabled={submitting}>
            {submitting ? 'Creating...' : 'Add Group Task'}
          </button>
        </form>
      )}

      {loading ? (
        <p className="no-events">Loading group tasks...</p>
      ) : tasks.length === 0 ? (
        <p className="no-events">No tasks created for this group space yet.</p>
      ) : (
        <ul className="event-list">
          {tasks.map((task) => {
            const taskReminders = reminders.filter((r) => r.task_id === task.task_id)

            return (
              <li
                key={task.task_id}
                className="event"
              >
                <div>
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => handleToggle(task.task_id)}/>
                  <div style={{ flex: 1 }}>
                    <strong>
                      {task.title}
                    </strong>
                    {task.description && (
                      <p className="event-description">
                        {task.description}
                      </p>
                    )}
                    <div>
                      Created by {task.created_by}
                    </div>
                  </div>

                  {/* Admin Remind Action */}
                  {isAdmin && !task.completed && (
                    <button
                      type="button"
                      className="btn-submit"
                      onClick={() => {
                        if (remindTaskId === task.task_id) {
                          setRemindTaskId(null)
                        } else {
                          setRemindTaskId(task.task_id)
                          setRemindUser('EVERYONE')
                          setRemindMessage(`Please remember to finish "${task.title}"!`)
                        }
                      }}
                    >
                      {remindTaskId === task.task_id ? 'Cancel' : 'Remind'}
                    </button>
                  )}
                </div>

                {/* Inline Reminder Creation Form for Admin */}
                {isAdmin && remindTaskId === task.task_id && !task.completed && (
                  <form
                    onSubmit={(e) => handleSendReminder(e, task.task_id)}
                  >
                    <div>
                      Set Reminder for: {task.title}
                    </div>
                    <div>
                      <div>
                        <label>Remind Who</label>
                        <select
                          value={remindUser}
                          onChange={(e) => setRemindUser(e.target.value)}
                        >
                          <option value="EVERYONE">Everyone in Group</option>
                          {members.map((m) => (
                            <option key={m.username} value={m.username}>
                              {m.username} {m.username === effectiveUsername ? '(you)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label>Message</label>
                        <input
                          value={remindMessage}
                          onChange={(e) => setRemindMessage(e.target.value)}
                          placeholder="Reminder note..."
                          maxLength={500} 
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <button
                        type="submit"
                        className="btn-submit"
                        disabled={sendingReminder}
                      >
                        {sendingReminder ? 'Sending...' : 'Send Reminder'}
                      </button>
                      <button
                        type="button"
                        className="btn-submit"
                        onClick={() => setRemindTaskId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {/* Active Reminders Display */}
                {taskReminders.length > 0 && !task.completed && (
                  <div>
                    {taskReminders.map((rem) => {
                      const isTarget = rem.remind_user === 'EVERYONE' || rem.remind_user === effectiveUsername
                      const canDismiss = isTarget || isAdmin

                      return (
                        <div
                          key={rem.reminder_id}
                        >
                          <div>
                            <strong>Reminder from {rem.set_by}</strong>
                            {rem.remind_user === 'EVERYONE' ? (
                              <span> (to all): </span>
                            ) : (
                              <span> (to {rem.remind_user}): </span>
                            )}
                            <em>"{rem.message}"</em>
                          </div>
                          {canDismiss && (
                            <button
                              type="button"
                              onClick={() => handleDismissReminder(rem.reminder_id)}
                              title="Dismiss reminder"
                            >
                              ✕ Dismiss
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
