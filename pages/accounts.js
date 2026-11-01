import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function Accounts() {
  const [accountName, setAccountName] = useState("");
  const [message, setMessage] = useState("");

  const addAccount = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!accountName.trim()) {
      setMessage("Please enter an account name.");
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("Please login first.");
      return;
    }

    const { error } = await supabase.from("accounts").insert([
      {
        user_id: user.id,
        name: accountName.trim(),
      },
    ]);

    if (error) {
      console.error(error);
      setMessage(error.message);
      return;
    }

    setAccountName("");
    setMessage("Account added successfully!");
  };

  return (
    <div style={{ padding: "40px" }}>
      <h1>Accounts</h1>

      <form onSubmit={addAccount}>
        <input
          type="text"
          placeholder="Account name"
          value={accountName}
          onChange={(e) => setAccountName(e.target.value)}
          style={{
            padding: "10px",
            width: "300px",
            marginRight: "10px",
          }}
        />

        <button type="submit" style={{ padding: "10px 20px" }}>
          Add Account
        </button>
      </form>

      {message && <p>{message}</p>}
    </div>
  );
}