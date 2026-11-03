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

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", user?.id);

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

  // TOTAL INCOME: Positive amounts
  const totalIncome = transactions
    .filter((t) => Number(t.amount) > 0)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  // TOTAL EXPENSES: Negative amounts
  const totalExpenses = transactions
    .filter((t) => Number(t.amount) < 0)
    .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);

  // CURRENT BALANCE
  const balance = totalIncome - totalExpenses;

  const styles = {
    container: {
      minHeight: "100vh",
      background: "#f7f6fc",
      fontFamily: "Arial, sans-serif",
      color: "#29243b",
    },
    navbar: {
      background: "#ffffff",
      padding: "18px 5%",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "16px",
      boxShadow: "0 3px 18px rgba(50,35,90,0.06)",
    },
    logo: {
      margin: 0,
      fontSize: "23px",
      color: "#6844b5",
      fontWeight: "800",
    },
    navLinks: {
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "22px",
    },
    link: {
      color: "#625b73",
      textDecoration: "none",
      fontSize: "14px",
      fontWeight: "600",
    },
    logoutButton: {
      background: "#f1edfa",
      color: "#6844b5",
      border: "none",
      padding: "10px 19px",
      borderRadius: "10px",
      cursor: "pointer",
      fontWeight: "700",
    },
    main: {
      maxWidth: "1200px",
      margin: "auto",
      padding: "40px 5%",
    },
    heading: {
      fontSize: "30px",
      margin: "0 0 10px",
      color: "#302747",
    },
    subtitle: {
      color: "#888198",
      marginBottom: "30px",
      fontSize: "15px",
    },
    cards: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
      gap: "22px",
      marginTop: "28px",
    },
    card: {
      background: "#ffffff",
      padding: "26px",
      borderRadius: "18px",
      boxShadow: "0 5px 22px rgba(60,40,100,0.06)",
      border: "1px solid #eeeaf6",
    },
    cardLabel: {
      color: "#888198",
      fontSize: "14px",
      margin: "0 0 15px",
      fontWeight: "600",
    },
    amount: {
      fontSize: "27px",
      fontWeight: "800",
      margin: 0,
    },
    section: {
      background: "#ffffff",
      marginTop: "32px",
      padding: "28px",
      borderRadius: "18px",
      boxShadow: "0 5px 22px rgba(60,40,100,0.06)",
      border: "1px solid #eeeaf6",
      overflowX: "auto",
    },
    sectionTitle: {
      fontSize: "20px",
      margin: "0 0 20px",
      color: "#302747",
    },
    table: {
      width: "100%",
      borderCollapse: "collapse",
      minWidth: "550px",
    },
    th: {
      textAlign: "left",
      padding: "14px 12px",
      background: "#f8f6fc",
      color: "#777087",
      fontSize: "13px",
      borderBottom: "1px solid #eeeaf6",
    },
    td: {
      padding: "15px 12px",
      borderBottom: "1px solid #f0edf5",
      fontSize: "14px",
    },
    deleteButton: {
      background: "#fff0f1",
      color: "#d64b61",
      border: "none",
      padding: "8px 13px",
      borderRadius: "8px",
      cursor: "pointer",
      fontWeight: "600",
    },
    addButton: {
      display: "inline-block",
      marginTop: "25px",
      background: "#7048bd",
      color: "#ffffff",
      padding: "13px 23px",
      borderRadius: "11px",
      textDecoration: "none",
      fontWeight: "700",
      boxShadow: "0 5px 14px rgba(112,72,189,0.2)",
    },
    empty: {
      color: "#898397",
      padding: "20px 0",
      textAlign: "center",
    },
  };

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <h2 style={styles.logo}>✦ Finance Tracker</h2>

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
        <h1 style={styles.heading}>
          Personal Finance Overview
        </h1>

        <p style={styles.subtitle}>
          Welcome back! Here's an overview of your finances.
        </p>

        {loading ? (
          <p>Loading transactions...</p>
        ) : (
          <>
            <div style={styles.cards}>
              <div style={styles.card}>
                <p style={styles.cardLabel}>Total Income</p>
                <p style={{ ...styles.amount, color: "#239b75" }}>
                  ₹{totalIncome.toFixed(2)}
                </p>
              </div>

              <div style={styles.card}>
                <p style={styles.cardLabel}>Total Expenses</p>
                <p style={{ ...styles.amount, color: "#df6377" }}>
                  ₹{totalExpenses.toFixed(2)}
                </p>
              </div>

              <div style={styles.card}>
                <p style={styles.cardLabel}>Current Balance</p>
                <p style={{ ...styles.amount, color: "#7048bd" }}>
                  ₹{balance.toFixed(2)}
                </p>
              </div>
            </div>

            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>
                Recent Transactions
              </h2>

              {transactions.length === 0 ? (
                <p style={styles.empty}>
                  No transactions added yet.
                </p>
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
                        <td style={styles.td}>
                          {transaction.date}
                        </td>

                        <td style={styles.td}>
                          {transaction.merchant || "Unknown"}
                        </td>

                        <td
                          style={{
                            ...styles.td,
                            fontWeight: "700",
                            color:
                              Number(transaction.amount) > 0
                                ? "#239b75"
                                : "#df6377",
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
            </section>

            <Link href="/add-transaction" style={styles.addButton}>
              + Add Transaction
            </Link>
          </>
        )}
      </main>
    </div>
  );
}