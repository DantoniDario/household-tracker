import { useState, useEffect } from 'react'
import './App.css'
import { supabase } from './lib/supabase'
import Auth from './Auth'
import HouseholdSetup from './HouseholdSetup'

const initialActivities = [
  { id: 1, name: 'Clean bathroom', points: 15, icon: '🛁', archived: false },
  { id: 2, name: 'Do laundry', points: 10, icon: '🧺', archived: false },
  { id: 3, name: 'Wash dishes', points: 5, icon: '🍽️', archived: false },
  { id: 4, name: 'Groceries', points: 12, icon: '🛒', archived: false },
  { id: 5, name: 'Vacuum apartment', points: 8, icon: '🧹', archived: false },
  { id: 6, name: 'Cook dinner', points: 10, icon: '🍳', archived: false },
  { id: 7, name: 'Clean kitchen', points: 10, icon: '🧽', archived: false },
  { id: 8, name: 'Take out rubbish', points: 3, icon: '🗑️', archived: false },
]

function getLocalDate() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function HouseholdTracker({ householdId, userId  }) {
  const [completedTasks, setCompletedTasks] = useState([])
  const [activities, setActivities] = useState([])
  const [isSavingTask, setIsSavingTask] = useState(false)
  const [isSavingActivity, setIsSavingActivity] = useState(false)
  const [updatingActivityId, setUpdatingActivityId] = useState(null)
  const [currentPage, setCurrentPage] = useState('home')

  useEffect(() => {
    async function loadActivities() {
      const { data, error } = await supabase
        .from('activities')
        .select('*')
        .eq('household_id', householdId)
        .order('name')

      if (error) {
        console.error('Error loading activities:', error.message)
        return
      }

      setActivities(data)
    }

    if (householdId) {
      loadActivities()
    }
  }, [householdId])

  useEffect(() => {
    async function loadCompletedTasks() {
      // Get household members
      const { data: members, error: membersError } = await supabase
        .from('household_members')
        .select('user_id, role')
        .eq('household_id', householdId)

      if (membersError) {
        console.error('Error loading members:', membersError.message)
        return
      }

      const owner = members.find(member => member.role === 'owner')
      const member = members.find(member => member.role === 'member')

      if (!owner || !member) {
        console.error('Could not identify household members.')
        return
      }

      // Get completed tasks
      const { data: tasks, error: tasksError } = await supabase
        .from('completed_tasks')
        .select('*')
        .eq('household_id', householdId)
        .order('created_at', { ascending: false })

      if (tasksError) {
        console.error('Error loading tasks:', tasksError.message)
        return
      }

      // Convert database records into the format used by the app
      const formattedTasks = tasks.map(task => ({
        id: task.legacy_id ?? task.id,
        activityId: task.activity_id,
        person:
          task.completed_by === owner.user_id
            ? 'you'
            : task.completed_by === member.user_id
              ? 'her'
              : null,
        date: task.completed_on,
      }))

      setCompletedTasks(formattedTasks)
    }

    if (householdId) {
      loadCompletedTasks()
    }
  }, [householdId])

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })

  const currentMonth = selectedMonth.getMonth()
  const currentYear = selectedMonth.getFullYear()

  const isCurrentMonth =
    currentMonth === new Date().getMonth() &&
    currentYear === new Date().getFullYear()

  function goToPreviousMonth() {
    setSelectedMonth((previousMonth) =>
      new Date(
        previousMonth.getFullYear(),
        previousMonth.getMonth() - 1,
        1
      )
    )
  }

  function goToNextMonth() {
    setSelectedMonth((previousMonth) =>
      new Date(
        previousMonth.getFullYear(),
        previousMonth.getMonth() + 1,
        1
      )
    )
  }

  function goToCurrentMonth() {
    const today = new Date()
    setSelectedMonth(
      new Date(today.getFullYear(), today.getMonth(), 1)
    )
  }

  const [editingActivity, setEditingActivity] = useState(null)
  const [isActivityFormOpen, setIsActivityFormOpen] = useState(false)
  const [activityName, setActivityName] = useState('')
  const [activityPoints, setActivityPoints] = useState('')
  const [activityIcon, setActivityIcon] = useState('✨')

  // Get tasks completed during the current month
  const monthlyTasks = completedTasks.filter((task) => {
    const date = new Date(`${task.date}T12:00:00`)

    return (
      date.getMonth() === currentMonth &&
      date.getFullYear() === currentYear
    )
  })

  // Calculate points using the activity's current point value
  const getPoints = (task) => {
    const activity = activities.find(
      (activity) => activity.id === task.activityId
    )

    return activity ? activity.points : 0
  }

  const yourPoints = monthlyTasks
    .filter((task) => task.person === 'you')
    .reduce((total, task) => total + getPoints(task), 0)

  const herPoints = monthlyTasks
    .filter((task) => task.person === 'her')
    .reduce((total, task) => total + getPoints(task), 0)

  const totalPoints = yourPoints + herPoints

  const yourPercentage = totalPoints > 0
    ? Math.round((yourPoints / totalPoints) * 100)
    : 50

  const herPercentage = 100 - yourPercentage


  // Add, modify, and delete tasks

  function openActivityForm(activity = null) {
    setEditingActivity(activity)
    setActivityName(activity ? activity.name : '')
    setActivityPoints(activity ? String(activity.points) : '')
    setActivityIcon(activity ? activity.icon : '✨')
    setIsActivityFormOpen(true)
  }

  
  async function saveActivity() {
    const name = activityName.trim()
    const points = Number(activityPoints)

    if (
      !name ||
      !Number.isInteger(points) ||
      points <= 0 ||
      isSavingActivity
    ) return

    setIsSavingActivity(true)

    try {
      if (editingActivity) {
        const { data, error } = await supabase
          .from('activities')
          .update({
            name,
            points,
            icon: activityIcon,
          })
          .eq('id', editingActivity.id)
          .eq('household_id', householdId)
          .select()
          .single()

        if (error) throw error

        setActivities(previousActivities =>
          previousActivities.map(activity =>
            activity.id === editingActivity.id ? data : activity
          )
        )
      } else {
        const { data, error } = await supabase
          .from('activities')
          .insert({
            household_id: householdId,
            name,
            points,
            icon: activityIcon,
            archived: false,
          })
          .select()
          .single()

        if (error) throw error

        setActivities(previousActivities => [
          ...previousActivities,
          data,
        ])
      }

      setEditingActivity(null)
      setActivityName('')
      setActivityPoints('')
      setActivityIcon('✨')
      setIsActivityFormOpen(false)

    } catch (error) {
      console.error('Error saving activity:', error.message)
    } finally {
      setIsSavingActivity(false)
    }
  }
  
  async function toggleArchiveActivity(activityId) {
    if (updatingActivityId !== null) return

    const activity = activities.find(
      activity => activity.id === activityId
    )

    if (!activity) return

    setUpdatingActivityId(activityId)

    try {
      const { data, error } = await supabase
        .from('activities')
        .update({ archived: !activity.archived })
        .eq('id', activityId)
        .eq('household_id', householdId)
        .select()
        .single()

      if (error) throw error

      setActivities(previousActivities =>
        previousActivities.map(item =>
          item.id === activityId ? data : item
        )
      )

    } catch (error) {
      console.error('Error updating activity archive status:', error.message)
    } finally {
      setUpdatingActivityId(null)
    }
  }


  function deleteActivity(activityId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this activity?'
    )

    if (!confirmed) return

    setActivities((previousActivities) =>
      previousActivities.filter(
        (activity) => activity.id !== activityId
      )
    )
  }

  // Register a completed activity
  async function addTask(activityToAdd) {
    if (!activityToAdd || isSavingTask) return

    setIsSavingTask(true)

    try {
      // Identify the logged-in household member
      const { data: members, error: membersError } = await supabase
        .from('household_members')
        .select('user_id, role')
        .eq('household_id', householdId)

      if (membersError) throw membersError

      const currentMember = members.find(
        member => member.user_id === userId
      )

      if (!currentMember) {
        throw new Error('Could not identify the logged-in household member.')
      }

      const person = currentMember.role === 'owner' ? 'you' : 'her'

      // Register the task
      const { data, error } = await supabase
        .from('completed_tasks')
        .insert({
          household_id: householdId,
          activity_id: activityToAdd.id,
          completed_by: userId,
          completed_on: getLocalDate(),
        })
        .select()
        .single()

      if (error) throw error

      const newTask = {
        id: data.id,
        activityId: data.activity_id,
        person,
        date: data.completed_on,
      }

      setCompletedTasks(previousTasks => [
        newTask,
        ...previousTasks,
      ])
    } catch (error) {
      console.error('Error registering task:', error.message)
    } finally {
      setIsSavingTask(false)
    }
  }

  async function deleteTask(taskId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this completed activity?'
    )

    if (!confirmed) return

    try {
      const { data, error } = await supabase
        .from('completed_tasks')
        .delete()
        .eq('id', taskId)
        .eq('household_id', householdId)
        .select('id')

      if (error) throw error

      if (!data || data.length === 0) {
        throw new Error('Activity could not be deleted.')
      }

      setCompletedTasks(previousTasks =>
        previousTasks.filter(task => task.id !== taskId)
      )
    } catch (error) {
      console.error('Error deleting activity:', error.message)
      window.alert('Could not delete this activity. Please try again.')
    }
  }

  const monthName = selectedMonth.toLocaleDateString('en', {
    month: 'long',
    year: 'numeric',
  })

  function formatDate(dateString) {
    const today = getLocalDate()

    if (dateString === today) return 'Today'

    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)

    const yesterdayString = [
      yesterday.getFullYear(),
      String(yesterday.getMonth() + 1).padStart(2, '0'),
      String(yesterday.getDate()).padStart(2, '0'),
    ].join('-')

    if (dateString === yesterdayString) return 'Yesterday'

    return new Date(`${dateString}T12:00:00`).toLocaleDateString(
      'en',
      { day: 'numeric', month: 'short' }
    )
  }

  return (
    <div className="app">

      <header className="header">

        <div className="header-top">
          <div>
            <h1>Our Home</h1>
            <p>Household effort tracker</p>
          </div>

          <div className="month-navigation">
            <button onClick={goToPreviousMonth}>←</button>

            <span className="month">{monthName}</span>

            <button
              onClick={goToNextMonth}
              disabled={isCurrentMonth}
            >
              →
            </button>

            {!isCurrentMonth && (
              <button
                className="today-button"
                onClick={goToCurrentMonth}
              >
                Today
              </button>
            )}
          </div>
        </div>

        <nav className="page-navigation">
          <button
            className={currentPage === 'home' ? 'active-page' : ''}
            onClick={() => setCurrentPage('home')}
          >
            Home
          </button>

          <button
            className={currentPage === 'manage' ? 'active-page' : ''}
            onClick={() => setCurrentPage('manage')}
          >
            Manage Activities
          </button>
        </nav>

      </header>

      <main>

        {currentPage === 'home' && (
          <>
            {/* Monthly scores */}
            <section className="scores">
              <div className="score-card you">
                <p>Dario's effort</p>
                <h2>{yourPoints}</h2>
                <span>points</span>
              </div>

              <div className="score-card partner">
                <p>Laura's effort</p>
                <h2>{herPoints}</h2>
                <span>points</span>
              </div>
            </section>

            {/* Effort distribution */}
            <section className="distribution">
              <h3>Effort distribution</h3>

              <div className="progress">
                <div
                  className="you-bar"
                  style={{ width: `${yourPercentage}%` }}
                />

                <div
                  className="partner-bar"
                  style={{ width: `${herPercentage}%` }}
                />
              </div>

              <p>
                Dario: {yourPercentage}% · Laura: {herPercentage}%
              </p>

              <p>Total household effort: {totalPoints} points</p>
            </section>

            {/* Add activities */}
            <section className="activities">
              <h3>Add a task</h3>

              <div className="activity-grid">
                {activities
                  .filter(activity => !activity.archived)
                  .map(activity => (
                    <button
                      className="activity"
                      key={activity.id}
                      onClick={() => addTask(activity)}
                    >
                      <span className="activity-icon">{activity.icon}</span>
                      <strong>{activity.name}</strong>
                      <span>{activity.points} points</span>
                    </button>
                  ))}
              </div>
            </section>

            {/* Activity history */}
            <section className="history">
              <h3>Activities in {monthName}</h3>

              {monthlyTasks.length === 0 ? (
                <p className="empty-state">
                  No activities recorded for this month yet.
                </p>
              ) : (
                monthlyTasks
                  .slice()
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map(task => {
                    const activity = activities.find(
                      item => item.id === task.activityId
                    )

                    if (!activity) return null

                    return (
                      <div className="history-item" key={task.id}>
                        <div>
                          <strong>{activity.name}</strong>
                          <span>
                            {task.person === 'you' ? 'Dario' : 'Laura'}
                            {' · '}
                            {formatDate(task.date)}
                          </span>
                        </div>

                        <div className="history-actions">
                          <strong className="history-points">
                            +{getPoints(task)} pts
                          </strong>

                          <button
                            className="delete-history-btn"
                            onClick={() => deleteTask(task.id)}
                            title="Delete activity"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    )
                  })
              )}
            </section>
          </>
        )}

        {currentPage === 'manage' && (
          <>
            {/* Activity management */}
            <section className="activity-management">
              <div className="section-heading">
                <h3>Manage activities</h3>
                <button
                  className="add-activity-button"
                  onClick={() => openActivityForm()}
                >
                  + Add activity
                </button>
              </div>

              <div className="manage-activity-list">
                {activities
                  .filter(activity => !activity.archived)
                  .map(activity => (
                    <div className="manage-activity-item" key={activity.id}>
                      <span>{activity.icon} {activity.name}</span>

                      <div className="manage-activity-actions">
                        <strong>{activity.points} pts</strong>
                        <button onClick={() => openActivityForm(activity)}>
                          Edit
                        </button>
                        <button
                          className="delete-activity-button"
                          onClick={() => toggleArchiveActivity(activity.id)}
                          disabled={updatingActivityId !== null}
                        >
                          {updatingActivityId === activity.id
                            ? 'Saving...'
                            : 'Archive'}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>

              {/* Archived activities */}
              <h3 className="archived-heading">Archived activities</h3>

              <div className="manage-activity-list">
                {activities
                  .filter(activity => activity.archived)
                  .map(activity => (
                    <div
                      className="manage-activity-item archived-activity"
                      key={activity.id}
                    >
                      <span>{activity.icon} {activity.name}</span>

                      <div className="manage-activity-actions">
                        <strong>{activity.points} pts</strong>
                        <button
                          className="restore-button"
                          onClick={() => toggleArchiveActivity(activity.id)}
                          disabled={updatingActivityId !== null}
                        >
                          {updatingActivityId === activity.id
                            ? 'Saving...'
                            : 'Restore'}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          </>
        )}

      </main>

      {isActivityFormOpen && (
        <div className="modal-overlay">
          <div className="modal">
            <button
              className="close-button"
              onClick={() => {
                setIsActivityFormOpen(false)
                setEditingActivity(null)
              }}
            >
              ✕
            </button>

            <h2>
              {editingActivity ? 'Edit activity' : 'Add activity'}
            </h2>

            <label>Activity name</label>
            <input
              type="text"
              value={activityName}
              onChange={(event) => setActivityName(event.target.value)}
              placeholder="e.g. Change bed sheets"
            />

            <label>Effort points</label>
            <input
              type="number"
              min="1"
              value={activityPoints}
              onChange={(event) => setActivityPoints(event.target.value)}
              placeholder="e.g. 10"
            />

            <label>Icon (emoji)</label>
            <input
              type="text"
              value={activityIcon}
              onChange={(event) => setActivityIcon(event.target.value)}
              placeholder="e.g. 🛏️"
            />

            <button
              onClick={saveActivity}
              disabled={
                isSavingActivity ||
                !activityName.trim() ||
                !Number.isInteger(Number(activityPoints)) ||
                Number(activityPoints) <= 0
              }
            >
              {isSavingActivity ? 'Saving...' : 'Save Activity'}
            </button>
          </div>
        </div>
      )}

    </div>
  )
}

function PasswordUpdate({ onComplete }) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    if (password.length < 6) {
      setMessage('Password must contain at least 6 characters.')
      return
    }

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      })

      if (error) throw error

      onComplete()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Household Tracker</h1>
        <h2>Choose a new password</h2>

        <input
          type="password"
          placeholder="New password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={6}
          required
        />

        <input
          type="password"
          placeholder="Confirm new password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          minLength={6}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Saving...' : 'Update password'}
        </button>

        {message && <p>{message}</p>}
      </form>
    </div>
  )
}

function App() {

  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false)
  const [householdId, setHouseholdId] = useState(null)
  const [householdLoading, setHouseholdLoading] = useState(false)
  const [householdError, setHouseholdError] = useState('')

  useEffect(() => {
    let mounted = true

    async function getInitialSession() {
      const { data, error } = await supabase.auth.getSession()

      if (!mounted) return

      if (error) {
        console.error('Session error:', error.message)
      }

      setSession(data?.session ?? null)
      setLoading(false)
    }

    getInitialSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true)
      }

      setSession(session)
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    let mounted = true

    async function loadHousehold() {
      if (!session) {
        setHouseholdId(null)
        setHouseholdError('')
        setHouseholdLoading(false)
        return
      }

      setHouseholdLoading(true)
      setHouseholdError('')

      const { data, error } = await supabase
        .from('household_members')
        .select('household_id')
        .eq('user_id', session.user.id)
        .limit(1)
        .maybeSingle()

      if (!mounted) return

      if (error) {
        setHouseholdError(error.message)
      } else {
        setHouseholdId(data?.household_id ?? null)
      }

      setHouseholdLoading(false)
    }

    loadHousehold()

    return () => {
      mounted = false
    }
  }, [session])

  if (loading || householdLoading) {
    return <p>Loading...</p>
  }

  if (!session) {
    return <Auth />
  }

  if (householdError) {
    return <p>Unable to load household: {householdError}</p>
  }

  if (!householdId) {
    return <HouseholdSetup onCreated={setHouseholdId} />
  }

  return <HouseholdTracker
          householdId={householdId}
          userId={session.user.id}
        />
}

export default App
