
import { useState } from 'react'
import { supabase } from './lib/supabase'

export default function HouseholdSetup({ onCreated }) {
  const [householdName, setHouseholdName] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function createHousehold(event) {
    event.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      const { data, error } = await supabase.rpc('create_household', {
        p_name: householdName,
      })

      if (error) throw error

      onCreated(data)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <form className="auth-card" onSubmit={createHousehold}>
        <h1>Household Tracker</h1>
        <h2>Create your household</h2>

        <p>
          Give your shared household a name. You can invite another
          member later.
        </p>

        <input
          type="text"
          placeholder="e.g. Our Home"
          value={householdName}
          onChange={(event) => setHouseholdName(event.target.value)}
          required
        />

        <button type="submit" disabled={loading || !householdName.trim()}>
          {loading ? 'Creating...' : 'Create household'}
        </button>

        {message && <p>{message}</p>}
      </form>
    </div>
  )
}
