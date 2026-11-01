import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { guessCategory } from '../lib/categorize';
import { useRouter } from 'next/router';

export default function AddTransaction() {
  const router = useRouter();

  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    merchant: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
    category_id: '',
    account_id: '',
  });

  useEffect(() => {
    fetchFormData();
  }, []);

  async function fetchFormData() {
    setLoading(true);

    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      setMessage('Please log in first.');
      setLoading(false);
      return;
    }

    const [categoryResult, accountResult] = await Promise.all([
      supabase
        .from('categories')
        .select('id, name, color')
        .order('name'),
      supabase
        .from('accounts')
        .select('id, name')
        .eq('user_id', user.id)
        .order('name'),
    ]);

    if (categoryResult.error || accountResult.error) {
      setMessage(
        categoryResult.error?.message ||
        accountResult.error?.message
      );
      setLoading(false);
      return;
    }

    setCategories(categoryResult.data || []);
    setAccounts(accountResult.data || []);

    setForm((prev) => ({
      ...prev,
      account_id: accountResult.data?.[0]?.id || '',
    }));

    setLoading(false);
  }

  function handleMerchantChange(e) {
    const merchant = e.target.value;
    const guessed = guessCategory(merchant);
    const matchedCategory = categories.find(
      (c) => c.name === guessed
    );

    setForm((prev) => ({
      ...prev,
      merchant,
      category_id: matchedCategory
        ? matchedCategory.id
        : prev.category_id,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage('Please enter an amount greater than zero.');
      return;
    }

    if (!form.account_id) {
      setMessage('Please select an account.');
      return;
    }

    setSaving(true);

    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      setMessage('Your session has expired. Please log in again.');
      setSaving(false);
      return;
    }

    const signedAmount =
      form.type === 'expense' ? -amount : amount;

    const { error } = await supabase
      .from('transactions')
      .insert([{
        user_id: user.id,
        account_id: form.account_id,
        category_id: form.category_id || null,
        amount: signedAmount,
        merchant: form.merchant.trim() || (
          form.type === 'income' ? 'Income' : 'Expense'
        ),
        description: form.description.trim(),
        date: form.date,
      }]);

    if (error) {
      setMessage('Error: ' + error.message);
    } else {
      setMessage('Transaction added successfully!');

      setForm((prev) => ({
        ...prev,
        amount: '',
        merchant: '',
        description: '',
        category_id: '',
        date: new Date().toISOString().slice(0, 10),
      }));

      setTimeout(() => router.push('/dashboard'), 1000);
    }

    setSaving(false);
  }

  if (loading) return <p style={{ padding: 30 }}>Loading...</p>;

  return (
    <main style={{
      maxWidth: 550,
      margin: '30px auto',
      padding: 24,
      fontFamily: 'Arial, sans-serif',
    }}>
      <h1>Add Transaction</h1>

      {message && (
        <p role="status" style={{
          padding: 12,
          background: '#f1f5f9',
          borderRadius: 8,
          overflowWrap: 'anywhere',
        }}>
          {message}
        </p>
      )}

      <form onSubmit={handleSubmit} style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 15,
      }}>
        <label>
          Transaction type
          <select
            value={form.type}
            onChange={(e) => setForm({
              ...form,
              type: e.target.value,
              category_id: '',
            })}
            style={inputStyle}
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>

        <label>
          Amount (₹)
          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Enter amount"
            value={form.amount}
            onChange={(e) => setForm({
              ...form,
              amount: e.target.value,
            })}
            style={inputStyle}
            required
          />
        </label>

        <label>
          {form.type === 'income' ? 'Income source' : 'Merchant'}
          <input
            type="text"
            placeholder={
              form.type === 'income'
                ? 'e.g. Salary, Allowance'
                : 'e.g. Grocery Store'
            }
            value={form.merchant}
            onChange={handleMerchantChange}
            style={inputStyle}
          />
        </label>

        <label>
          Description
          <input
            type="text"
            placeholder="Optional description"
            value={form.description}
            onChange={(e) => setForm({
              ...form,
              description: e.target.value,
            })}
            style={inputStyle}
          />
        </label>

        <label>
          Date
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({
              ...form,
              date: e.target.value,
            })}
            style={inputStyle}
            required
          />
        </label>

        <label>
          Category
          <select
            value={form.category_id}
            onChange={(e) => setForm({
              ...form,
              category_id: e.target.value,
            })}
            style={inputStyle}
          >
            <option value="">Select category</option>
            {categories
              .filter((c) =>
                form.type === 'income'
                  ? c.name.toLowerCase() === 'income'
                  : c.name.toLowerCase() !== 'income'
              )
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </label>

        <label>
          Account
          <select
            value={form.account_id}
            onChange={(e) => setForm({
              ...form,
              account_id: e.target.value,
            })}
            style={inputStyle}
            required
          >
            <option value="">Select account</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          disabled={saving || accounts.length === 0}
          style={{
            padding: 14,
            background: '#4f46e5',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 16,
          }}
        >
          {saving ? 'Saving...' : 'Add Transaction'}
        </button>
      </form>

      {accounts.length === 0 && (
        <p>No account found. Please create an account first.</p>
      )}
    </main>
  );
}

const inputStyle = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  padding: 12,
  marginTop: 6,
  border: '1px solid #d1d5db',
  borderRadius: 7,
  fontSize: 16,
};