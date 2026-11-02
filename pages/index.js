import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { supabase } from "../lib/supabaseClient";

export default function Home() {
  const router = useRouter();

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let active = true;

    async function checkUser() {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !session) {
        await router.replace("/login");
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", session.user.id)
        .order("date", { ascending: false });

      if (!active) return;

      if (fetchError) {
        console.error("Error fetching transactions:", fetchError);
        setTransactions([]);
      } else {
        setTransactions(data || []);
      }

      setLoading(false);
    }

    checkUser();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    setDeletingId(id);

    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id);

    if (error) {
      alert("Unable to delete transaction: " + error.message);
      setDeletingId(null);
      return;
    }

    setTransactions((previous) =>
      previous.filter((transaction) => transaction.id !== id)
    );

    setDeletingId(null);
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout error:", error);
      return;
    }

    await router.replace("/login");
  }

  const totalIncome = transactions
    .filter((t) => Number(t.amount) < 0)
    .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);

  const totalExpenses = transactions
    .filter((t) => Number(t.amount) > 0)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const balance = totalIncome - totalExpenses;

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <h2 style={styles.logo}>💰 Finance Tracker</h2>

        <div style={styles.navLinks}>
          <Link href="/dashboard" style={styles.link}>
            Dashboard
          </Link>

          <Link href="/add-transaction" style={styles.link}>
            Add Transaction
          </Link>

          <Link href="/saving-goals" style={styles.link}>
            Savings Goals
          </Link>

          <button onClick={handleLogout} style={styles.logoutButton}>
            Logout
          </button>
        </div>
      </nav>

      <main style={styles.main}>
        <h1>Personal Finance Dashboard</h1>

        <p style={styles.subtitle}>
          Track your income, expenses and spending easily.
        </p>

        {loading ? (
          <p>Loading transactions...</p>
        ) : (
          <>
            <div style={styles.cards}>
              <div style={styles.card}>
                <h3>Total Income</h3>
                <p style={styles.income}>₹{totalIncome.toFixed(2)}</p>
              </div>

              <div style={styles.card}>
                <h3>Total Expenses</h3>
                <p style={styles.expense}>₹{totalExpenses.toFixed(2)}</p>
              </div>

              <div style={styles.card}>
                <h3>Current Balance</h3>
                <p style={styles.balance}>₹{balance.toFixed(2)}</p>
              </div>
            </div>

            <div style={styles.section}>
              <h2>Recent Transactions</h2>

              {transactions.length === 0 ? (
                <p>No transactions added yet.</p>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Date</th>
                      <th style={styles.th}>Merchant</th>
                      <th style={styles.th}>Amount</th>
                      <th style={styles.th}>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {transactions.slice(0, 5).map((transaction) => (
                      <tr key={transaction.id}>
                        <td style={styles.td}>{transaction.date}</td>

                        <td style={styles.td}>
                          {transaction.merchant || "Unknown"}
                        </td>

                        <td
                          style={{
                            ...styles.td,
                            fontWeight: "bold",
                            color:
                              Number(transaction.amount) > 0
                                ? "#dc2626"
                                : "#16a34a",
                          }}
                        >
                          ₹{Math.abs(Number(transaction.amount)).toFixed(2)}
                        </td>

                        <td style={styles.td}>
                          <button
                            style={styles.deleteButton}
                            onClick={() => handleDelete(transaction.id)}
                            disabled={deletingId === transaction.id}
                          >
                            {deletingId === transaction.id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <Link href="/add-transaction">
              <button style={styles.button}>
                + Add Transaction
              </button>
            </Link>
          </>
        )}
      </main>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    backgroundColor: "#f5f7fb",
    fontFamily: "Arial, sans-serif",
  },

  navbar: {
    backgroundColor: "#ffffff",
    padding: "18px 40px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
  },

  logo: { margin: 0 },

  navLinks: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
  },

  link: {
    textDecoration: "none",
    color: "#333",
    fontWeight: "bold",
  },

  logoutButton: {
    padding: "9px 15px",
    border: "none",
    borderRadius: "6px",
    backgroundColor: "#dc2626",
    color: "#ffffff",
    cursor: "pointer",
    fontWeight: "bold",
  },

  main: { padding: "40px" },

  subtitle: { color: "#666" },

  cards: {
    display: "flex",
    gap: "20px",
    marginTop: "30px",
    flexWrap: "wrap",
  },

  card: {
    backgroundColor: "#ffffff",
    padding: "25px",
    borderRadius: "12px",
    width: "250px",
    boxShadow: "0 3px 12px rgba(0,0,0,0.08)",
  },

  income: {
    fontSize: "28px",
    fontWeight: "bold",
    color: "#16a34a",
  },

  expense: {
    fontSize: "28px",
    fontWeight: "bold",
    color: "#dc2626",
  },

  balance: {
    fontSize: "28px",
    fontWeight: "bold",
    color: "#2563eb",
  },

  section: {
    backgroundColor: "#ffffff",
    marginTop: "30px",
    padding: "25px",
    borderRadius: "12px",
    boxShadow: "0 3px 12px rgba(0,0,0,0.08)",
    overflowX: "auto",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    marginTop: "15px",
  },

  th: {
    textAlign: "left",
    padding: "12px",
    borderBottom: "2px solid #ddd",
  },

  td: {
    padding: "12px",
    borderBottom: "1px solid #eee",
  },

  deleteButton: {
    padding: "7px 12px",
    backgroundColor: "#dc2626",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },

  button: {
    marginTop: "25px",
    padding: "12px 20px",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "16px",
    fontWeight: "bold",
  },
};