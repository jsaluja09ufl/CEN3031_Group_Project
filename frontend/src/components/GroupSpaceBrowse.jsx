import { useEffect, useState } from 'react'
import { api } from '../api/client'

export default function GroupSpaceBrowse({
  onSelectSpace,
  onCreateClick,
}) {
  const [spaces, setSpaces] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState(null)
  const [invites, setInvites] = useState([])
  const [respondingId, setRespondingId] = useState(null)
  const [publicSpaces, setPublicSpaces] = useState([])
  const [loadingPublicSpaces, setLoadingPublicSpaces] = useState(true)
  const [joiningId, setJoiningId] = useState(null)
  const [activeTab, setActiveTab] = useState('mySpaces')

  const token = localStorage.getItem('session_token')

  const loadSpaces = async () => {
    if (!token) return
    setLoading(true)
    try {
      const res = await api.getUserGroupSpaces(token)
      if (res.success) {
        setSpaces(res.user_group_spaces || [])
      } else {
        setMessage({ type: 'error', text: res.error || 'Failed to load group spaces' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Could not connect to server to load spaces' })
    } finally {
      setLoading(false)
    }
  }

    const loadPublicSpaces = async () => {
    if (!token) return
    setLoadingPublicSpaces(true)
    try {
      const res = await api.getPublicGroupSpaces(token)
      if (res.success) {
        setPublicSpaces(res.public_group_spaces || [])
      } else {
        setMessage({ type: 'error', text: res.error || 'Failed to load public spaces' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Could not connect to server to load public spaces' })
    } finally {
      setLoadingPublicSpaces(false)
    }
  }

    const handleJoin = async (groupId) => {
    setJoiningId(groupId)
    setMessage(null)
    try {
      const res = await api.joinPublicGroupSpace(token, groupId)
      if (res.success) {
        setMessage({ type: 'success', text: 'You joined the group space!' })
        await loadSpaces()
        await loadPublicSpaces()
      } else {
        setMessage({ type: 'error', text: res.error || 'Failed to join group space' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Network error joining group space' })
    } finally {
      setJoiningId(null)
    }
  }

  const loadInvites = async () => {
    if (!token) return
    try {
      const res = await api.getGroupInvites(token)
      if (res.success) {
        setInvites(res.invites || [])
      }
    } catch {
      setMessage({ type: 'error', text: 'Could not connect to server to load invites' })
    }
  }

  const handleRespond = async (groupId, accept) => {
    setRespondingId(groupId)
    setMessage(null)
    try {
      const res = await api.respondToInvite(token, groupId, accept)
      if (res.success) {
        setMessage({ type: 'success', text: accept ? 'You joined the group space!' : 'Invite declined' })
        loadInvites()
        if (accept) loadSpaces()
      } else {
        setMessage({ type: 'error', text: res.error || 'Failed to respond to invite' })
      }
    } catch {
      setMessage({ type: 'error', text: 'Network error responding to invite' })
    } finally {
      setRespondingId(null)
    }
  }

    useEffect(() => {
    loadSpaces()
    loadInvites()
    loadPublicSpaces()
  }, [])

    return (
    <div className="group-space-browse">
      <div className="dashboard-heading">
        <div>
          <h2>Group Spaces</h2>
          <p>Connect, collaborate, and grow together.</p>
        </div>
        {onCreateClick && (
          <button
            type="button"
            className="primary-btn"
            onClick={onCreateClick}
          >
            + Create Space
          </button>
        )}
      </div>
      <div className="space-tabs">
        <button
          type="button"
          className={`space-tab ${activeTab === 'mySpaces' ? 'active' : ''}`}
          onClick={() => setActiveTab('mySpaces')}
        >
          My Spaces
        </button>
        <button
          type="button"
          className={`space-tab ${activeTab === 'discover' ? 'active' : ''}`}
          onClick={() => setActiveTab('discover')}
        >
          Discover Public Spaces
        </button>
      </div>
      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}
      {invites.length > 0 && (
        <section className="dashboard-card pending-invites">
          <h3>Pending Invitations</h3>
          {invites.map((invite) => (
            <div key={invite.group_id} className="invite-row">
              <div>
                <strong>{invite.name}</strong>
                <p>Invited by {invite.invited_by}</p>
              </div>
              <div className="invite-actions">
                <button
                  type="button"
                  className="primary-btn"
                  disabled={respondingId === invite.group_id}
                  onClick={() => handleRespond(invite.group_id, true)}
                >
                  Accept
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={respondingId === invite.group_id}
                  onClick={() => handleRespond(invite.group_id, false)}
                >
                  Decline
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
      {activeTab === 'mySpaces' && (
        <section className="spaces-section">
          <h3>My Spaces</h3>
          <p className="section-description">
            Your communities and shared goals.
          </p>
          {loading ? (
            <p className="no-events">Loading your spaces...</p>
          ) : (
            <div className="spaces-grid">
              {spaces.map((space) => (
                <div key={space.id} className="space-card">
                  <div className="space-card-top">
                    <div className="space-icon">
                      <span aria-hidden="true">👥</span>
                    </div>
                    <span className="space-visibility">
                      {space.group_type === 1 ? 'Public' : 'Private'}
                    </span>
                  </div>
                  <h3>{space.name}</h3>
                  <p className="space-description">
                    {space.description || 'No description provided.'}
                  </p>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => onSelectSpace && onSelectSpace(space)}
                  >
                    Open Space
                  </button>
                </div>
              ))}
              {onCreateClick && (
                <button
                  type="button"
                  className="create-space-card"
                  onClick={onCreateClick}
                >
                  <span className="create-space-plus">+</span>
                  <strong>Create a Space</strong>
                  <span>Start growing together.</span>
                </button>
              )}
            </div>
          )}
        </section>
      )}
      {activeTab === 'discover' && (
        <section className="spaces-section">
          <h3>Find your community</h3>
          <p className="section-description">
            Explore public spaces and work toward shared goals.
          </p>
          {loadingPublicSpaces ? (
            <p className="no-events">Loading public spaces...</p>
          ) : publicSpaces.length === 0 ? (
            <div className="dashboard-card">
              <p className="no-events">
                No public spaces available to join.
              </p>
            </div>
          ) : (
            <div className="discover-spaces-list">
              {publicSpaces.map((space) => (
                <div key={space.id} className="discover-space-card">
                  <div className="space-icon">
                    <span aria-hidden="true">👥</span>
                  </div>
                  <div className="discover-space-info">
                    <h3>{space.name}</h3>
                    <span className="space-visibility">Public</span>
                    <p className="space-description">
                      {space.description || 'No description provided.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="primary-btn"
                    disabled={joiningId !== null}
                    onClick={() => handleJoin(space.id)}
                  >
                    {joiningId === space.id ? 'Joining...' : 'Join Space'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}