import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function SavingsGoals() {
  const [goals, setGoals] = useState([]);
  const [user, setUser] = useState(null);
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initialize();
  }, []);

  async function initialize() {
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      alert('Please log in first.');
      setLoading(false);
      return;
    }

    setUser(user);
    await fetchGoals(user.id);
  }

  async function fetchGoals(userId) {
    const { data, error } = await supabase
      .from('savings_goals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      alert('Error loading goals: ' + error.message);
    } else {
      setGoals(data || []);
    }

    setLoading(false);
  }

  async function addGoal(e) {
    e.preventDefault();

    if (!user) return;

    const target = Number(targetAmount);
    const saved = Number(savedAmount || 0);

    if (!goalName.trim() || !Number.isFinite(target) || target <= 0) {
      alert('Enter a goal name and a valid target amount.');
      return;
    }

    if (!Number.isFinite(saved) || saved < 0 || saved > target) {
      alert('Saved amount must be between zero and the target amount.');
      return;
    }

    const { error } = await supabase.from('savings_goals').insert({
      user_id: user.id,
      goal_name: goalName.trim(),
      target_amount: target,
      saved_amount: saved,
      target_date: targetDate || null,
    });

    if (error) {
      alert('Error adding goal: ' + error.message);
      return;
    }

    setGoalName('');
    setTargetAmount('');
    setSavedAmount('');
    setTargetDate('');
    await fetchGoals(user.id);
  }

  async function updateSavedAmount(goal) {
    const value = prompt(
      `Enter the total amount saved for "${goal.goal_name}":`,
      String(goal.saved_amount)
    );

    if (value === null) return;

    const amount = Number(value);

    if (!Number.isFinite(amount) || amount < 0 || amount > Number(goal.target_amount)) {
      alert('Enter an amount between zero and the target amount.');
      return;
    }

    const { error } = await supabase
      .from('savings_goals')
      .update({ saved_amount: amount })
      .eq('id', goal.id)
      .eq('user_id', user.id);

    if (error) {
      alert('Error updating goal: ' + error.message);
      return;
    }

    await fetchGoals(user.id);
  }

  async function deleteGoal(id) {
    if (!confirm('Are you sure you want to delete this goal?')) return;

    const { error } = await supabase
      .from('savings_goals')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      alert('Error deleting goal: ' + error.message);
      return;
    }

    await fetchGoals(user.id);
  }

  if (loading) return <p style={{ padding: 20 }}>Loading savings goals...</p>;

  return (
    <main style={styles.container}>
      <h1 style={styles.heading}>🎯 Savings Goals</h1>
      <p style={styles.subtitle}>Plan your savings and track your progress.</p>

      <form onSubmit={addGoal} style={styles.form}>
        <h2>Create a New Goal</h2>

        <input
          style={styles.input}
          type="text"
          placeholder="Goal name (e.g. New Laptop)"
          value={goalName}
          onChange={(e) => setGoalName(e.target.value)}
          required
        />

        <input
          style={styles.input}
          type="number"
          min="0.01"
          step="0.01"
          placeholder="Target amount (₹)"
          value={targetAmount}
          onChange={(e) => setTargetAmount(e.target.value)}
          required
        />

        <input
          style={styles.input}
          type="number"
          min="0"
          step="0.01"
          placeholder="Already saved (₹)"
          value={savedAmount}
          onChange={(e) => setSavedAmount(e.target.value)}
        />

        <label>Target date (optional)</label>
        <input
          style={styles.input}
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
        />

        <button style={styles.addButton} type="submit">
          + Create Savings Goal
        </button>
      </form>

      <h2 style={styles.sectionHeading}>Your Goals</h2>

      {goals.length === 0 ? (
        <p>No savings goals yet. Create your first goal above!</p>
      ) : (
        <div style={styles.grid}>
          {goals.map((goal) => {
            const target = Number(goal.target_amount);
            const saved = Number(goal.saved_amount);
            const percentage = target > 0
              ? Math.min((saved / target) * 100, 100)
              : 0;

            return (
              <div key={goal.id} style={styles.card}>
                <h3>{goal.goal_name}</h3>

                <p>Target: ₹{target.toLocaleString('en-IN')}</p>
                <p>Saved: ₹{saved.toLocaleString('en-IN')}</p>
                <p>Remaining: ₹{Math.max(target - saved, 0).toLocaleString('en-IN')}</p>

                {goal.target_date && (
                  <p>Target date: {goal.target_date}</p>
                )}

                <div style={styles.progressBackground}>
                  <div
                    style={{
                      ...styles.progress,
                      width: `${percentage}%`,
                    }}
                  />
                </div>

                <p style={styles.percentage}>
                  {percentage.toFixed(1)}% completed
                </p>

                {percentage >= 100 && <p>🎉 Goal achieved!</p>}

                <button
                  style={styles.updateButton}
                  onClick={() => updateSavedAmount(goal)}
                >
                  Update Savings
                </button>

                <button
                  style={styles.deleteButton}
                  onClick={() => deleteGoal(goal.id)}
                >
                  Delete Goal
                </button>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

const styles = {
  container: {
    maxWidth: 850,
    margin: '0 auto',
    padding: '24px',
    fontFamily: 'Arial, sans-serif',
  },
  heading: { color: '#312e81' },
  subtitle: { color: '#666' },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    padding: 20,
    border: '1px solid #ddd',
    borderRadius: 12,
    marginTop: 20,
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    padding: 12,
    border: '1px solid #ccc',
    borderRadius: 7,
    fontSize: 16,
  },
  addButton: {
    padding: 13,
    background: '#4f46e5',
    color: 'white',
    border: 'none',
    borderRadius: 7,
    cursor: 'pointer',
  },
  sectionHeading: { marginTop: 30 },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: 16,
  },
  card: {
    padding: 20,
    border: '1px solid #ddd',
    borderRadius: 12,
    background: '#fff',
  },
  progressBackground: {
    height: 12,
    background: '#e5e7eb',
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 12,
  },
  progress: {
    height: '100%',
    background: '#16a34a',
    borderRadius: 10,
  },
  percentage: { fontWeight: 'bold' },
  updateButton: {
    padding: 10,
    marginRight: 8,
    marginBottom: 8,
    background: '#2563eb',
    color: 'white',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
  },
  deleteButton: {
    padding: 10,
    background: '#dc2626',
    color: 'white',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
  },
};