
import { useEffect, useState } from 'react'
import './App.css'
import Login from './components/Login'
import SignUp from './components/SignUp'
import HabitTask from './features/habitTask/HabitTask'
import { api } from './api/client'
import Home from './components/Home'
import GroupSpaceBrowse from './components/GroupSpaceBrowse'
import GroupSpaceCreationForm from './components/GroupSpaceCreationForm'
import GroupSpaceView from './components/GroupSpaceView'
import PlantIcon from './components/PlantIcon'
import PlantModal from './components/PlantModal'

function App() {
  const [currentUser, setCurrentUser] = useState(null)
  const [view, setView] = useState('login')
  const [events, setEvents] = useState([])
  const [selectedGroupSpace, setSelectedGroupSpace] = useState(null)
  const [showPlantModal, setShowPlantModal] = useState(false)
  const isAuthenticatedView = view !== 'login' && view !== 'signup'
  const isGroupView = ['groupSpaces', 'createGroupSpace', 'groupSpaceView'].includes(view)

  const loadEvents = () => {
    api.getSchedule(localStorage.getItem('session_token'))
      .then((res) => {
        if (res.success) setEvents(res.events)
      })
      .catch(() => setEvents([]))
  }

  useEffect(() => {
    const sessionToken = localStorage.getItem('session_token')

    if (sessionToken) {
      api.validatUser(sessionToken)
        .then((res) => {
          if (res.success) {
            setCurrentUser(res.session.username)
            setView('home')
          } else {
            localStorage.removeItem('session_token')
            setView('login')
          }
        })
        .catch(() => setView('login'))
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('session_token')
    localStorage.removeItem('username')
    localStorage.removeItem('is_admin')
    localStorage.removeItem('current_space_id')
    localStorage.removeItem('current_space_name')
    localStorage.removeItem('current_space_type')
    setCurrentUser(null)
    setView('login')
  }
  useEffect(() => {
    if (view === 'home') loadEvents()
  }, [view])

  return (
    <div className={isAuthenticatedView ? 'app-shell' : 'card'}>
      {isAuthenticatedView && (
        <header className="app-header">
          <div className="header-top">
            <h1 className="app-wordmark">Flourish</h1>
            <div className="header-actions">
              <PlantIcon
                currentUser={currentUser}
                onClick={() => setShowPlantModal(true)}
              />
              <button
                type="button"
                className="logout-btn"
                onClick={handleLogout}
              >
                Log Out
              </button>
            </div>
          </div>
          <nav className="app-navigation">
            <button
              type="button"
              className={`nav-tab ${view === 'home' ? 'active' : ''}`}
              onClick={() => setView('home')}
            >
              Dashboard
            </button>
            <button
              type="button"
              className={`nav-tab ${view === 'habitTasks' ? 'active' : ''}`}
              onClick={() => setView('habitTasks')}
            >
              Habits & Tasks
            </button>
            <button
              type="button"
              className={`nav-tab ${isGroupView ? 'active' : ''}`}
              onClick={() => setView('groupSpaces')}
            >
              Group Spaces
            </button>
          </nav>
        </header>
      )}

      {view === 'home' && (
        <div className="page-content">
          <Home
            username={currentUser}
            events={events}
            onEventUpdated={loadEvents}
          />
        </div>
      )}

      {view === 'groupSpaces' && (
        <GroupSpaceBrowse
          currentUser={currentUser}
          onBack={() => setView('home')}
          onCreateClick={() => setView('createGroupSpace')}
          onSelectSpace={(space) => {
            setSelectedGroupSpace(space)
            setView('groupSpaceView')
          }}
        />
      )}

      {view === 'createGroupSpace' && (
        <GroupSpaceCreationForm
          onCancel={() => setView('groupSpaces')}
          onGroupSpaceCreated={() => {
            setView('groupSpaces')
          }}
        />
      )}

      {view === 'groupSpaceView' && (
        <GroupSpaceView
          space={selectedGroupSpace}
          currentUser={currentUser}
          onBack={() => setView('groupSpaces')}
        />
      )}

      {view === 'habitTasks' && (
        <div className="page-content">
          <HabitTask currentUser={currentUser} />
        </div>
      )}

      {view === 'login' && (
        <div>
          <Login onLoginSuccess={(res) => {
            setCurrentUser(res.username)
            localStorage.setItem('session_token', res.session_token)
            setView('home')
          }} />
          <p style={{ marginTop: '1rem', textAlign: 'center' }}>
            Don't have an account?{' '}
            <button
              type="button"
              style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer' }}
              onClick={() => setView('signup')}
            >
              Sign Up
            </button>
          </p>
        </div>
      )}

      {view === 'signup' && (
        <div>
          <SignUp onSignUpSuccess={() => setView('login')} />

          <p style={{ marginTop: '1rem', textAlign: 'center' }}>
            Already have an account?{' '}
            <button
              type="button"
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-primary)',
                cursor: 'pointer'
              }}
              onClick={() => setView('login')}
            >
              Log In
            </button>
          </p>
        </div>
      )}

      {currentUser && (
        <PlantModal
          isOpen={showPlantModal}
          onClose={() => setShowPlantModal(false)}
          currentUser={currentUser}
        />
      )}

    </div>
  )
}

export default App
