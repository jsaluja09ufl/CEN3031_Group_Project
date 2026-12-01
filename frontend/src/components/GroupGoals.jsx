import { useEffect, useState } from 'react'
import { api } from '../api/client'

const emptyGoalForm = {
  goal_name: '',
  goal_description: '',
  goal_deadline: '',
  goal_scope: 'EVERYONE'
}

export default function GroupGoals({ groupId, isAdmin, currentUser }) {
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyGoalForm)
  const [message, setMessage] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [members, setMembers] = useState([])

  const token = localStorage.getItem('session_token')

  const loadGoals = async () => {
    if (!groupId || !token) return
    setLoading(true)
    try {
      const res = await api.getGroupGoals(token, groupId)
      if (res.success) {
        setGoals(res.goals || [])
      } else {
        setMessage({ type: 'error', text: res.error || 'Failed to load goals' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Network error loading group goals' })
    } finally {
      setLoading(false)
    }
  }

  const loadMembers = async () => {
    if (!groupId || !token) return
    try {
      const res = await api.getGroupMembers(token, groupId)
      if (res.success) {
        setMembers(res.members || [])
      }
    } catch {
      setMessage({ type: 'error', text: 'Network error loading group members' })
    }
  }

  useEffect(() => {
    loadGoals()
    loadMembers()
  }, [groupId])

  const isAssignedToMe = (goal) => goal.goal_scope === 'EVERYONE' || goal.goal_scope === currentUser

  const handleToggle = async (goalId) => {
    try {
      const res = await api.toggleGoalCompletion(token, groupId, goalId)
      if (res.success) {
        setGoals((prev) =>
          prev.map((g) => (g.goal_id === goalId ? { ...g, completed: res.completed } : g))
        )
      } else {
        setMessage({ type: 'error', text: res.error || 'Failed to update goal' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Network error updating goal' })
    }
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.goal_name.trim()) {
      setMessage({ type: 'error', text: 'Goal name is required' })
      return
    }

    setSubmitting(true)
    setMessage(null)
    try {
      const payload = {
        goal_name: form.goal_name.trim(),
        goal_description: form.goal_description.trim() || null,
        goal_deadline: form.goal_deadline || null,
        goal_scope: form.goal_scope
      }

      const res = await api.createGroupGoal(token, groupId, payload)
      if (res.success) {
        setMessage({ type: 'success', text: 'Goal created successfully!' })
        setForm(emptyGoalForm)
        setShowForm(false)
        loadGoals()
      } else {
        setMessage({ type: 'error', text: res.error || res.message || 'Failed to create goal' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Network error creating goal' })
    } finally {
      setSubmitting(false)
    }
  }

  const formatDeadline = (dateStr) => {
    if (!dateStr) return null
    return new Date(dateStr).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
  }

  const assignedGoals = goals.filter(isAssignedToMe)
  const completedGoals = assignedGoals.filter((goal) => goal.completed).length

  const goalProgress = assignedGoals.length > 0 ? Math.round((completedGoals / assignedGoals.length) * 100) : 0

    return (
    <div className="group-space-section">
      <div className="group-section-heading">
        <div>
          <h3>Group Goals</h3>
          <p className="section-description">
            Work toward shared milestones together.
          </p>
        </div>

        {isAdmin && !showForm && (
          <button
            type="button"
            className="primary-btn"
            onClick={() => setShowForm(true)}
          >
            + Add Goal
          </button>
        )}
      </div>

      {assignedGoals.length > 0 && !loading && (
        <div className="group-goal-progress">
          <div className="group-progress-heading">
            <strong>Your Goal Progress</strong>
            <span>{goalProgress}%</span>
          </div>

          <div
            className="group-progress-track"
            role="progressbar"
            aria-label="Your goal progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={goalProgress}
          >
            <div
              className="group-progress-fill"
              style={{ width: `${goalProgress}%` }}
            />
          </div>

          <p>
            {completedGoals} of {assignedGoals.length} assigned goals completed
          </p>
        </div>
      )}
      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit}>
          <h4>New Goal</h4>
          <div className="form-group">
            <label>Goal Name</label>
            <input
              name="goal_name"
              value={form.goal_name}
              onChange={handleChange}
              placeholder="e.g. Finish Sprint 1"
              maxLength={100}
              required
            />
          </div>

          <div className="form-group">
            <label>Description (optional)</label>
            <textarea
              name="goal_description"
              value={form.goal_description}
              onChange={handleChange}
              placeholder="Details about this goal..."
              rows={2}
              maxLength={500}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Deadline (optional)</label>
              <input
                type="datetime-local"
                name="goal_deadline"
                value={form.goal_deadline}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Scope</label>
              <select name="goal_scope" value={form.goal_scope} onChange={handleChange}>
                <option value="EVERYONE">Everyone</option>
                {members.map((member) => (
                  <option key={member.username} value={member.username}>
                    {member.username}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <button type="submit" className="btn-submit">
              {submitting ? 'Saving...' : 'Save Goal'}
            </button>
            <button
              type="button"
              className="btn-submit"
              onClick={() => {
                setShowForm(false)
                setForm(emptyGoalForm)
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="no-events">Loading goals...</p>
      ) : goals.length === 0 ? (
        <p className="no-events">No group goals set yet.</p>
      ) : (
        <ul className="event-list">
          {goals.map((goal) => (
            <li key={goal.goal_id} className="event">
              <div>
                <strong>{goal.goal_name}</strong>
                : <span>{goal.goal_scope === 'EVERYONE' ? 'everyone' : `assigned to ${goal.goal_scope}`}</span>
              </div>
              {goal.goal_description && (
                <p className="event-description">
                  Description: {goal.goal_description}
                </p>
              )}
              {goal.goal_deadline && (
                <div>
                  Deadline: {formatDeadline(goal.goal_deadline)}
                </div>
              )}

              {isAssignedToMe(goal) && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(goal.completed)}
                    onChange={() => handleToggle(goal.goal_id)}
                    style={{ width: '1.1rem', height: '1.1rem', cursor: 'pointer' }}
                  />
                  {goal.completed ? 'Done' : 'Mark as done'}
                </label>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

