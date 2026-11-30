import { useState } from 'react'
import { api } from '../api/client'
import { validateGroupSpace } from '../utils/validateGroupSpace'

const emptyForm = {
  group_name: '',
  group_type: 0
}

export default function GroupSpaceCreationForm({ onGroupSpaceCreated, onCancel }) {
  const [form, setForm] = useState(emptyForm)
  const [message, setMessage] = useState(null)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm({
      ...form,
      [name]: name === 'group_type' ? Number(value) : value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage(null)

    const error = validateGroupSpace(form)
    if (error) {
      setMessage({ type: 'error', text: error })
      return
    }

    const sessionToken = localStorage.getItem('session_token')
    if (!sessionToken) {
      setMessage({ type: 'error', text: 'Please log in to create a group space.' })
      return
    }

    try {
      const result = await api.createGroupSpace(sessionToken, {
        name: form.group_name.trim(),
        group_type: Number(form.group_type)
      })
      if (result.success) {
        setMessage({ type: 'success', text: `Group Space created!` })
        localStorage.setItem('current_space_id', result.id)
        localStorage.setItem('current_space_name', form.group_name.trim())
        localStorage.setItem('current_space_type', Number(form.group_type) === 1 ? 'Public' : 'Private')
        setForm(emptyForm)
        if (onGroupSpaceCreated) onGroupSpaceCreated(result)
      } else {
        setMessage({ type: 'error', text: result.error || 'Failed to create Group Space' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Could not create group space. Check the fields or make sure the backend is running.' })
    }
  }

    return (
    <section className="group-creation-page">
      {onCancel && (
        <button
          type="button"
          className="back-link"
          onClick={onCancel}
        >
          ← Back to Group Spaces
        </button>
      )}
      <div className="dashboard-heading">
        <div>
          <h2>Create a Group Space</h2>
          <p>Build a community around shared goals.</p>
        </div>
      </div>
      <div className="dashboard-card group-creation-card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="group-name">Group Name</label>
            <input
              id="group-name"
              name="group_name"
              value={form.group_name}
              onChange={handleChange}
              maxLength={100}
              placeholder="e.g. Study Group"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="group-type">Group Type</label>
            <select
              id="group-type"
              name="group_type"
              value={form.group_type}
              onChange={handleChange}
            >
              <option value={0}>Private</option>
              <option value={1}>Public</option>
            </select>
            <p className="group-type-description">
              {form.group_type === 1
                ? 'Anyone can discover and join this space.'
                : 'Members join this space through invitations.'}
            </p>
          </div>
          {message && (
            <div className={`message ${message.type}`}>
              {message.text}
            </div>
          )}
          <div className="group-creation-actions">
            <button className="primary-btn" type="submit">
              Create Group Space
            </button>
            {onCancel && (
              <button
                type="button"
                className="secondary-btn"
                onClick={onCancel}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  )
}