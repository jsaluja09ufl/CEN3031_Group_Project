
import { useEffect, useState } from 'react'
import { api } from '../../api/client'
import { recordTaskCompletion } from '../../utils/plantState'

function HabitTask({ currentUser }) {
  const [entries, setEntries] = useState([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState('task')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [celebrationToast, setCelebrationToast] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const sessionToken = localStorage.getItem('session_token')
  const username = currentUser || localStorage.getItem('username') || ''

  useEffect(() => {
    let active = true

    if (!sessionToken) {
      setError('Please log in to manage your habits and tasks.')
      setLoading(false)
      return
    }

    api.getHabitTasks(sessionToken)
      .then((data) => {
        if (active) {
          setEntries(data || [])
          setError('')
        }
      })
      .catch(() => {
        if (active) {
          setError('Unable to load habits and tasks.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [sessionToken])

  async function handleToggleCompletion(entry) {
    const isNowCompleted = !entry.completed
    setEntries((prev) =>
      prev.map((e) => (e.id === entry.id ? { ...e, completed: isNowCompleted } : e))
    )

    if (isNowCompleted) {
      const result = recordTaskCompletion(username)
      if (result.leveledUp) {
        setCelebrationToast(`🎉 Level Up! Your plant evolved into a ${result.currentStage.name}!`)
      } else {
        setCelebrationToast(`🌱 Task completed! Your plant was watered! 💧`)
      }
      setTimeout(() => setCelebrationToast(null), 3500)
    }

    try {
      if (sessionToken && entry.id) {
        await api.toggleHabitTask(sessionToken, entry.id)
      }
    } catch {
      // Local optimistic state persists
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const cleanTitle = title.trim()

    if (!cleanTitle) {
      setError('Please enter a name for your task or habit.')
      return
    }

    if (!sessionToken) {
      setError('Please log in before creating a task or habit.')
      return
    }

    setSaving(true)
    setError('')

    try {
      const newEntry = await api.createHabitTask(sessionToken, {
        title: cleanTitle,
        description: description.trim(),
        type
      })

      setEntries((previous) => [newEntry, ...previous])
      setTitle('')
      setDescription('')
      setType('task')
    } catch (err) {
      if (err.response?.status === 401) {
        setError('Your session has expired. Please log in again.')
      } else {
        setError('Unable to save your task or habit. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }
  const habits = entries.filter((entry) => entry.type === 'habit')
  const tasks = entries.filter((entry) => entry.type !== 'habit')

  return (
    <section className="habit-task-page">
      {celebrationToast && (
        <div className="plant-celebration-toast" role="status">
          {celebrationToast}
        </div>
      )}
      <div className="dashboard-heading">
        <div>
          <h2>Habits & Tasks</h2>
          <p>Build consistency, one day at a time.</p>
        </div>
        <button
          type="button"
          className="primary-btn"
          onClick={() => setShowForm(!showForm)}
          aria-expanded={showForm}
        >
          {showForm ? 'Close Form' : '+ Create New'}
        </button>
      </div>
      {error && (
        <div className="message error" role="alert">
          {error}
        </div>
      )}
      {showForm && (
        <div className="dashboard-card event-form-panel">
          <h3>Create a Habit or Task</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="entry-type">Type</label>
              <select
                id="entry-type"
                value={type}
                onChange={(event) => setType(event.target.value)}
              >
                <option value="task">Task</option>
                <option value="habit">Habit</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="entry-title">Name</label>
              <input
                id="entry-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Study for exam"
                maxLength={200}
              />
            </div>
            <div className="form-group">
              <label htmlFor="entry-description">
                Description (optional)
              </label>
              <textarea
                id="entry-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Add details..."
                maxLength={2000}
                rows={3}
              />
            </div>
            <button
              type="submit"
              className="primary-btn"
              disabled={saving || !sessionToken}
            >
              {saving
                ? 'Saving...'
                : `Create ${type === 'task' ? 'Task' : 'Habit'}`}
            </button>
          </form>
        </div>
      )}
      {loading ? (
        <p className="no-events">Loading your habits and tasks...</p>
      ) : (
        <div className="habit-task-sections">
          {[
            {
              heading: 'My Habits',
              items: habits,
              emptyMessage: 'No habits created yet.'
            },
            {
              heading: 'My Tasks',
              items: tasks,
              emptyMessage: 'No tasks created yet.'
            }
          ].map((section) => (
            <div className="dashboard-card" key={section.heading}>
              <div className="habit-section-heading">
                <h3>{section.heading}</h3>
                <span className="habit-section-count">
                  {section.items.filter((entry) => entry.completed).length}
                  {' of '}
                  {section.items.length} completed
                </span>
              </div>
              {section.items.length === 0 ? (
                <p className="no-events">{section.emptyMessage}</p>
              ) : (
                <ul className="habit-task-list">
                  {section.items.map((entry) => (
                    <li
                      key={entry.id}
                      className={`habit-task-item ${entry.completed ? 'is-completed' : ''}`}
                    >
                      <div className="habit-task-row">
                        <input
                          type="checkbox"
                          className="habit-task-checkbox"
                          checked={!!entry.completed}
                          onChange={() => handleToggleCompletion(entry)}
                          aria-label={`Mark ${entry.title} as ${entry.completed ? 'incomplete' : 'completed'}`}
                        />
                        <div className="habit-task-details">
                          <strong className="habit-task-title">
                            {entry.title}
                          </strong>
                          {entry.description && (
                            <p className="habit-task-desc">
                              {entry.description}
                            </p>
                          )}
                          <span className="habit-task-status">
                            {entry.completed ? 'Completed' : 'Not completed'}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
export default HabitTask