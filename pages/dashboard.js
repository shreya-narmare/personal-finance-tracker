import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line
} from 'recharts';

export default function Dashboard() {
  const [transactions, setTransactions] = useState([]);
  const [categoryTotals, setCategoryTotals] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);
  const [totalSavedGoals, setTotalSavedGoals] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const currency = (amount) =>
    `₹${Number(amount || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2
    })}`;

  useEffect(() => {
    fetchTransactions();
  }, []);

  async function fetchTransactions() {
    setLoading(true);
    setErrorMessage('');

    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      setErrorMessage('Please log in to view your dashboard.');
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('transactions')
      .select('*, categories(name, color)')
      .eq('user_id', user.id)
      .order('date', { ascending: false });

    if (error) {
      console.error(error);
      setErrorMessage(error.message);
      setLoading(false);
      return;
    }

    const txns = data || [];
    setTransactions(txns);
    computeCategoryTotals(txns);
    computeMonthlyData(txns);

    const { data: goals, error: goalsError } = await supabase
      .from('savings_goals')
      .select('saved_amount')
      .eq('user_id', user.id);

    if (goalsError) {
      console.error('Savings goals error:', goalsError);
    } else {
      const saved = (goals || []).reduce(
        (sum, goal) => sum + Number(goal.saved_amount || 0),
        0
      );
      setTotalSavedGoals(saved);
    }

    setLoading(false);
  }

  function computeCategoryTotals(txns) {
    const totals = {};

    txns.forEach((t) => {
      const amount = Number(t.amount);
      if (amount >= 0) return;

      const name = t.categories?.name || 'Other';
      const color = t.categories?.color || '#6b7280';

      if (!totals[name]) {
        totals[name] = { name, value: 0, color };
      }

      totals[name].value += Math.abs(amount);
    });

    setCategoryTotals(
      Object.values(totals).sort((a, b) => b.value - a.value)
    );
  }

  function computeMonthlyData(txns) {
    const months = [];
    const today = new Date();

    // Show the current month and previous five months.
    for (let i = 5; i >= 0; i--) {
      const date = new Date(
        today.getFullYear(),
        today.getMonth() - i,
        1
      );

      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, '0')}`;

      months.push({
        key,
        month: date.toLocaleString('en-IN', {
          month: 'short',
          year: '2-digit'
        }),
        income: 0,
        expenses: 0
      });
    }

    txns.forEach((t) => {
      const key = String(t.date).slice(0, 7);
      const month = months.find((m) => m.key === key);

      if (!month) return;

      const amount = Number(t.amount);

      if (amount > 0) {
        month.income += amount;
      } else if (amount < 0) {
        month.expenses += Math.abs(amount);
      }
    });

    setMonthlyData(months);
  }

  const totalIncome = transactions.reduce(
    (sum, t) => sum + Math.max(Number(t.amount), 0),
    0
  );

  const totalSpent = transactions.reduce(
    (sum, t) => sum + Math.abs(Math.min(Number(t.amount), 0)),
    0
  );

  const netBalance = totalIncome - totalSpent;

  const highestCategory = categoryTotals.length
    ? categoryTotals[0]
    : null;

  if (loading) {
    return <p style={{ padding: 24 }}>Loading dashboard...</p>;
  }

  if (errorMessage) {
    return <p style={{ padding: 24, color: 'red' }}>{errorMessage}</p>;
  }

  return (
    <main style={styles.container}>
      <h1>📊 Advanced Spending Dashboard</h1>
      <p style={styles.subtitle}>
        Track your income, expenses and savings in one place.
      </p>

      {/* Summary Cards */}
      <div style={styles.summaryGrid}>
        <div style={styles.card}>
          <p>Total Income</p>
          <h2 style={{ color: '#16a34a' }}>
            {currency(totalIncome)}
          </h2>
        </div>

        <div style={styles.card}>
          <p>Total Expenses</p>
          <h2 style={{ color: '#dc2626' }}>
            {currency(totalSpent)}
          </h2>
        </div>

        <div style={styles.card}>
          <p>Net Balance</p>
          <h2 style={{ color: netBalance >= 0 ? '#2563eb' : '#dc2626' }}>
            {currency(netBalance)}
          </h2>
        </div>

        <div style={styles.card}>
          <p>Total Saved in Goals</p>
          <h2 style={{ color: '#9333ea' }}>
            {currency(totalSavedGoals)}
          </h2>
        </div>
      </div>

      {/* Highest Spending Category */}
      <div style={styles.highlightCard}>
        <h3>Highest Spending Category</h3>
        {highestCategory ? (
          <>
            <h2>{highestCategory.name}</h2>
            <p>{currency(highestCategory.value)} spent</p>
          </>
        ) : (
          <p>No expense records available yet.</p>
        )}
      </div>

      {/* Monthly Income vs Expenses */}
      <section style={styles.section}>
        <h2>Monthly Income vs Expenses</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip formatter={(value) => currency(value)} />
            <Legend />
            <Bar dataKey="income" name="Income" fill="#16a34a" />
            <Bar dataKey="expenses" name="Expenses" fill="#ef4444" />
          </BarChart>
        </ResponsiveContainer>
      </section>

      {/* Monthly Spending Trend */}
      <section style={styles.section}>
        <h2>Monthly Spending Trends</h2>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip formatter={(value) => currency(value)} />
            <Legend />
            <Line
              type="monotone"
              dataKey="expenses"
              name="Monthly Expenses"
              stroke="#f97316"
              strokeWidth={3}
            />
          </LineChart>
        </ResponsiveContainer>
      </section>

      {/* Category Pie Chart */}
      <section style={styles.section}>
        <h2>Spending by Category</h2>

        {categoryTotals.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={categoryTotals}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label={(entry) => entry.name}
              >
                {categoryTotals.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                  />
                ))}
              </Pie>
              <Tooltip formatter={(value) => currency(value)} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <p>No expense data available for the pie chart.</p>
        )}
      </section>

      {/* Recent Transactions */}
      <section style={styles.section}>
        <h2>Recent Transactions</h2>

        {transactions.length === 0 ? (
          <p>No transactions added yet.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Merchant</th>
                  <th>Category</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>

              <tbody>
                {transactions.slice(0, 10).map((t) => (
                  <tr key={t.id}>
                    <td>{t.date}</td>
                    <td>{t.merchant || '-'}</td>
                    <td>{t.categories?.name || 'Uncategorized'}</td>
                    <td
                      style={{
                        textAlign: 'right',
                        color: Number(t.amount) < 0
                          ? '#dc2626'
                          : '#16a34a',
                        fontWeight: 'bold'
                      }}
                    >
                      {Number(t.amount) < 0 ? '-' : '+'}
                      {currency(Math.abs(Number(t.amount)))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

const styles = {
  container: {
    maxWidth: 1100,
    width: '100%',
    boxSizing: 'border-box',
    margin: '0 auto',
    padding: '24px',
    fontFamily: 'Arial, sans-serif',
  },
  subtitle: {
    color: '#6b7280',
    marginBottom: 24,
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
    gap: 16,
  },
  card: {
    padding: 18,
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    background: '#fff',
    boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
  },
  highlightCard: {
    marginTop: 24,
    padding: 20,
    borderRadius: 12,
    background: '#eef2ff',
  },
  section: {
    marginTop: 30,
    padding: 20,
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    background: '#fff',
  },
  table: {
    width: '100%',
    minWidth: 550,
    borderCollapse: 'collapse',
    textAlign: 'left',
  },
};