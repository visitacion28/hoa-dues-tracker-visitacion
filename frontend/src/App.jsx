
import { useEffect, useState } from "react";

const API = "/api";

const emptyLot = {
  block_no: "",
  lot_no: "",
  owner: "",
  user_id: "",
  status: "occupied",
};

const emptyDue = {
  month: "",
  monthly_amount: "500",
  description: "",
};

const emptyPayment = {
  lot_id: "",
  due_id: "",
  amount: "",
  payment_date: new Date().toISOString().slice(0, 10),
  method: "cash",
};

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API}/${endpoint}`, {
    credentials: "include",
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const result = await response.json();

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Something went wrong.");
  }

  return result;
}

function money(value) {
  return Number(value || 0).toLocaleString("en-PH", {
    style: "currency",
    currency: "PHP",
  });
}

export default function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("treasurer@hoa.test");
  const [password, setPassword] = useState("password");

  const [tab, setTab] = useState("balances");
  const [rows, setRows] = useState([]);
  const [lots, setLots] = useState([]);
  const [dues, setDues] = useState([]);

  const [form, setForm] = useState({});
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const isTreasurer = user?.role === "treasurer";

  const tabs = [
    { id: "balances", label: "Balances", icon: "💰" },
    { id: "lots", label: "Lots", icon: "🏠" },
    { id: "dues", label: "Monthly Dues", icon: "📅" },
    { id: "payments", label: "Payments", icon: "💳" },
    ...(isTreasurer
      ? [{ id: "delinquent", label: "Delinquent", icon: "⚠️" }]
      : []),
  ];

  async function login(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await apiRequest("login.php", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      setUser(result.user);
      setTab("balances");
      setMessage("Welcome to KapitbahayHOA!");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    try {
      await apiRequest("logout.php", { method: "POST" });
    } catch (err) {
      console.error(err);
    }

    setUser(null);
    setRows([]);
    setLots([]);
    setDues([]);
    setForm({});
    setEditingId(null);
    setMessage("");
    setError("");
  }

  async function loadData() {
    if (!user) return;

    setLoading(true);
    setError("");

    try {
      let endpoint = `${tab}.php`;

      if (tab === "balances") {
        endpoint = "balances.php";
      }

      const result = await apiRequest(endpoint);
      setRows(result.data || []);

      // Load lots and dues for the payment form.
      if (tab === "payments") {
        const [lotResult, dueResult] = await Promise.all([
          apiRequest("lots.php"),
          apiRequest("dues.php"),
        ]);

        setLots(lotResult.data || []);
        setDues(dueResult.data || []);
      }

      if (tab === "lots") {
        setLots(result.data || []);
      }

      if (tab === "dues") {
        setDues(result.data || []);
      }
    } catch (err) {
      setError(err.message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [user, tab]);

  function startNew() {
    setEditingId(null);

    if (tab === "lots") {
      setForm({ ...emptyLot });
    } else if (tab === "dues") {
      setForm({ ...emptyDue });
    } else if (tab === "payments") {
      setForm({ ...emptyPayment });
    }
  }

  function startEdit(item) {
    setEditingId(item.id);

    if (tab === "lots") {
      setForm({
        block_no: item.block_no || "",
        lot_no: item.lot_no || "",
        owner: item.owner || "",
        user_id: item.user_id || "",
        status: item.status || "occupied",
      });
    }

    if (tab === "dues") {
      setForm({
        month: item.month || "",
        monthly_amount: item.monthly_amount || "",
        description: item.description || "",
      });
    }

    if (tab === "payments") {
      setForm({
        lot_id: item.lot_id || "",
        due_id: item.due_id || "",
        amount: item.amount || "",
        payment_date: item.payment_date || "",
        method: item.method || "cash",
      });
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveRecord(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const endpoint = `${tab}.php`;
      const method = editingId ? "PUT" : "POST";
      const url = editingId
        ? `${endpoint}?id=${editingId}`
        : endpoint;

      const payload = { ...form };

      if (tab === "lots") {
        payload.user_id = payload.user_id || null;
      }

      if (tab === "payments") {
        payload.lot_id = Number(payload.lot_id);
        payload.due_id = Number(payload.due_id);
        payload.amount = Number(payload.amount);
      }

      if (tab === "dues") {
        payload.monthly_amount = Number(payload.monthly_amount);
      }

      const result = await apiRequest(url, {
        method,
        body: JSON.stringify(payload),
      });

      setMessage(result.message || "Record saved successfully.");
      setForm({});
      setEditingId(null);

      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function deleteRecord(id) {
    if (!window.confirm("Are you sure you want to delete this record?")) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const result = await apiRequest(`${tab}.php?id=${id}`, {
        method: "DELETE",
      });

      setMessage(result.message || "Record deleted.");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function getFilteredRows() {
    const query = search.toLowerCase().trim();

    if (!query) return rows;

    return rows.filter((item) =>
      Object.values(item).some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      )
    );
  }

  // LOGIN PAGE
  if (!user) {
    return (
      <div style={styles.loginPage}>
        <form onSubmit={login} style={styles.loginCard}>
          <div style={styles.logo}>🏠</div>
          <h1 style={styles.loginTitle}>HOA Dues Tracker</h1>
          <p style={styles.muted}>KapitbahayHOA - Login</p>

          {error && <div style={styles.error}>{error}</div>}

          <label style={styles.label}>Email</label>
          <input
            style={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />

          <label style={styles.label}>Password</label>
          <input
            style={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />

          <button style={styles.loginButton} disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>

          <div style={styles.demoBox}>
            <strong>Demo Accounts</strong>
            <p>Treasurer: treasurer@hoa.test</p>
            <p>Homeowner: maria@hoa.test</p>
            <p>Password: password123</p>
          </div>
        </form>
      </div>
    );
  }

  const filteredRows = getFilteredRows();

  const totalBalance = rows.reduce(
    (sum, item) => sum + Number(item.balance || 0),
    0
  );

  const totalUnpaidMonths = rows.reduce(
    (sum, item) => sum + Number(item.months_unpaid || 0),
    0
  );

  // MAIN APPLICATION
  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.brand}>🏠 HOA Dues Tracker</h1>
          <p style={styles.welcome}>
            Welcome, <strong>{user.name}</strong>{" "}
            ({user.role}) - {user.email}
          </p>
        </div>

        <button onClick={logout} style={styles.logoutButton}>
          Logout
        </button>
      </header>

      <nav style={styles.nav}>
        {tabs.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setTab(item.id);
              setSearch("");
              setForm({});
              setEditingId(null);
              setMessage("");
              setError("");
            }}
            style={{
              ...styles.navButton,
              ...(tab === item.id ? styles.activeNav : {}),
            }}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </nav>

      <main style={styles.main}>
        {message && <div style={styles.success}>{message}</div>}
        {error && <div style={styles.error}>{error}</div>}

        {loading && <p style={styles.muted}>Loading data...</p>}

        {/* BALANCES */}
        {tab === "balances" && (
          <>
            <h2>Balance Monitoring</h2>
            <p style={styles.muted}>
              View total dues, payments, remaining balances, and unpaid months.
            </p>

            <div style={styles.summaryGrid}>
              <div style={styles.summaryCard}>
                <span>Total Lots</span>
                <strong>{rows.length}</strong>
              </div>

              <div style={styles.summaryCard}>
                <span>Total Unpaid Months</span>
                <strong>{totalUnpaidMonths}</strong>
              </div>

              <div style={styles.summaryCard}>
                <span>Total Outstanding Balance</span>
                <strong>{money(totalBalance)}</strong>
              </div>
            </div>

            <SearchBox search={search} setSearch={setSearch} />

            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Block</th>
                    <th>Lot</th>
                    <th>Owner</th>
                    <th>Total Dues</th>
                    <th>Total Paid</th>
                    <th>Balance</th>
                    <th>Unpaid Months</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRows.map((item) => (
                    <tr key={item.lot_id}>
                      <td>{item.block_no}</td>
                      <td>{item.lot_no}</td>
                      <td>{item.owner}</td>
                      <td>{money(item.total_dues)}</td>
                      <td>{money(item.total_paid)}</td>
                      <td><strong>{money(item.balance)}</strong></td>
                      <td>{item.months_unpaid}</td>
                      <td>
                        <span
                          style={
                            item.is_delinquent
                              ? styles.dangerBadge
                              : styles.goodBadge
                          }
                        >
                          {item.is_delinquent ? "Delinquent" : "Updated"}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {filteredRows.length === 0 && (
                    <EmptyRow columns={8} />
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* LOTS */}
        {tab === "lots" && (
          <>
            <h2>Lots Management</h2>
            <p style={styles.muted}>
              Manage homeowner and lot information.
            </p>

            {isTreasurer && (
              <form onSubmit={saveRecord} style={styles.formCard}>
                <h3>{editingId ? "Edit Lot" : "Add New Lot"}</h3>

                <div style={styles.formGrid}>
                  <Field
                    label="Block Number"
                    value={form.block_no || ""}
                    onChange={(v) => updateForm("block_no", v)}
                    required
                  />

                  <Field
                    label="Lot Number"
                    value={form.lot_no || ""}
                    onChange={(v) => updateForm("lot_no", v)}
                    required
                  />

                  <Field
                    label="Owner Name"
                    value={form.owner || ""}
                    onChange={(v) => updateForm("owner", v)}
                    required
                  />

                  <Field
                    label="Homeowner User ID"
                    value={form.user_id || ""}
                    onChange={(v) => updateForm("user_id", v)}
                    placeholder="Example: 2"
                  />

                  <label style={styles.field}>
                    <span>Status</span>
                    <select
                      style={styles.input}
                      value={form.status || "occupied"}
                      onChange={(e) =>
                        updateForm("status", e.target.value)
                      }
                    >
                      <option value="occupied">Occupied</option>
                      <option value="vacant">Vacant</option>
                    </select>
                  </label>
                </div>

                <FormButtons
                  editingId={editingId}
                  loading={loading}
                  onCancel={() => {
                    setForm({});
                    setEditingId(null);
                  }}
                />
              </form>
            )}

            <SearchBox search={search} setSearch={setSearch} />

            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Block</th>
                    <th>Lot</th>
                    <th>Owner</th>
                    <th>Status</th>
                    {isTreasurer && <th>Actions</th>}
                  </tr>
                </thead>

                <tbody>
                  {filteredRows.map((item) => (
                    <tr key={item.id}>
                      <td>{item.block_no}</td>
                      <td>{item.lot_no}</td>
                      <td>{item.owner}</td>
                      <td>{item.status}</td>

                      {isTreasurer && (
                        <td>
                          <ActionButtons
                            onEdit={() => startEdit(item)}
                            onDelete={() => deleteRecord(item.id)}
                          />
                        </td>
                      )}
                    </tr>
                  ))}

                  {filteredRows.length === 0 && (
                    <EmptyRow columns={isTreasurer ? 5 : 4} />
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* DUES */}
        {tab === "dues" && (
          <>
            <h2>Monthly Dues</h2>
            <p style={styles.muted}>
              View monthly dues and their required amounts.
            </p>

            {isTreasurer && (
              <form onSubmit={saveRecord} style={styles.formCard}>
                <h3>{editingId ? "Edit Monthly Due" : "Add Monthly Due"}</h3>

                <div style={styles.formGrid}>
                  <Field
                    label="Due Month"
                    type="month"
                    value={form.month || ""}
                    onChange={(v) => updateForm("month", v)}
                    required
                  />

                  <Field
                    label="Monthly Amount (₱)"
                    type="number"
                    value={form.monthly_amount || ""}
                    onChange={(v) => updateForm("monthly_amount", v)}
                    required
                  />

                  <Field
                    label="Description"
                    value={form.description || ""}
                    onChange={(v) => updateForm("description", v)}
                    required
                  />
                </div>

                <FormButtons
                  editingId={editingId}
                  loading={loading}
                  onCancel={() => {
                    setForm({});
                    setEditingId(null);
                  }}
                />
              </form>
            )}

            <SearchBox search={search} setSearch={setSearch} />

            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Description</th>
                    <th>Monthly Amount</th>
                    {isTreasurer && <th>Actions</th>}
                  </tr>
                </thead>

                <tbody>
                  {filteredRows.map((item) => (
                    <tr key={item.id}>
                      <td>{item.month}</td>
                      <td>{item.description}</td>
                      <td>{money(item.monthly_amount)}</td>

                      {isTreasurer && (
                        <td>
                          <ActionButtons
                            onEdit={() => startEdit(item)}
                            onDelete={() => deleteRecord(item.id)}
                          />
                        </td>
                      )}
                    </tr>
                  ))}

                  {filteredRows.length === 0 && (
                    <EmptyRow columns={isTreasurer ? 4 : 3} />
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* PAYMENTS */}
        {tab === "payments" && (
          <>
            <h2>Payment Records</h2>
            <p style={styles.muted}>
              View payment history and record homeowner payments.
            </p>

            {isTreasurer && (
              <form onSubmit={saveRecord} style={styles.formCard}>
                <h3>{editingId ? "Edit Payment" : "Record New Payment"}</h3>

                <div style={styles.formGrid}>
                  <label style={styles.field}>
                    <span>Lot</span>
                    <select
                      style={styles.input}
                      value={form.lot_id || ""}
                      onChange={(e) =>
                        updateForm("lot_id", e.target.value)
                      }
                      required
                    >
                      <option value="">Select Lot</option>
                      {lots.map((lot) => (
                        <option key={lot.id} value={lot.id}>
                          Block {lot.block_no} - Lot {lot.lot_no} ({lot.owner})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={styles.field}>
                    <span>Monthly Due</span>
                    <select
                      style={styles.input}
                      value={form.due_id || ""}
                      onChange={(e) => {
                        const selected = dues.find(
                          (d) => String(d.id) === e.target.value
                        );

                        updateForm("due_id", e.target.value);

                        if (selected) {
                          updateForm("amount", selected.monthly_amount);
                        }
                      }}
                      required
                    >
                      <option value="">Select Due Month</option>
                      {dues.map((due) => (
                        <option key={due.id} value={due.id}>
                          {due.month} - {money(due.monthly_amount)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <Field
                    label="Amount (₱)"
                    type="number"
                    value={form.amount || ""}
                    onChange={(v) => updateForm("amount", v)}
                    required
                  />

                  <Field
                    label="Payment Date"
                    type="date"
                    value={form.payment_date || ""}
                    onChange={(v) => updateForm("payment_date", v)}
                    required
                  />

                  <label style={styles.field}>
                    <span>Payment Method</span>
                    <select
                      style={styles.input}
                      value={form.method || "cash"}
                      onChange={(e) =>
                        updateForm("method", e.target.value)
                      }
                    >
                      <option value="cash">Cash</option>
                      <option value="gcash">GCash</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                </div>

                <FormButtons
                  editingId={editingId}
                  loading={loading}
                  onCancel={() => {
                    setForm({});
                    setEditingId(null);
                  }}
                />
              </form>
            )}

            <SearchBox search={search} setSearch={setSearch} />

            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Block</th>
                    <th>Lot</th>
                    <th>Owner</th>
                    <th>Month</th>
                    <th>Amount</th>
                    <th>Date Paid</th>
                    <th>Method</th>
                    {isTreasurer && <th>Actions</th>}
                  </tr>
                </thead>

                <tbody>
                  {filteredRows.map((item) => (
                    <tr key={item.id}>
                      <td>{item.block_no}</td>
                      <td>{item.lot_no}</td>
                      <td>{item.owner}</td>
                      <td>{item.month}</td>
                      <td>{money(item.amount)}</td>
                      <td>{item.payment_date}</td>
                      <td>{item.method}</td>

                      {isTreasurer && (
                        <td>
                          <ActionButtons
                            onEdit={() => startEdit(item)}
                            onDelete={() => deleteRecord(item.id)}
                          />
                        </td>
                      )}
                    </tr>
                  ))}

                  {filteredRows.length === 0 && (
                    <EmptyRow columns={isTreasurer ? 8 : 7} />
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* DELINQUENT */}
        {tab === "delinquent" && isTreasurer && (
          <>
            <h2>Delinquent Homeowners</h2>
            <p style={styles.muted}>
              Lots with three or more unpaid monthly dues.
            </p>

            <SearchBox search={search} setSearch={setSearch} />

            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Block</th>
                    <th>Lot</th>
                    <th>Owner</th>
                    <th>Total Dues</th>
                    <th>Total Paid</th>
                    <th>Balance</th>
                    <th>Unpaid Months</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRows.map((item) => (
                    <tr key={item.lot_id}>
                      <td>{item.block_no}</td>
                      <td>{item.lot_no}</td>
                      <td>{item.owner}</td>
                      <td>{money(item.total_dues)}</td>
                      <td>{money(item.total_paid)}</td>
                      <td>{money(item.balance)}</td>
                      <td>
                        <span style={styles.dangerBadge}>
                          {item.months_unpaid} months
                        </span>
                      </td>
                    </tr>
                  ))}

                  {filteredRows.length === 0 && (
                    <EmptyRow columns={7} />
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>

      <footer style={styles.footer}>
        <strong>KapitbahayHOA</strong>
        <p>Homeowners Association Dues Management System</p>
        <small>Developed by Kylle Froi Visitacion - BSIT-3C</small>
      </footer>
    </div>
  );
}

// REUSABLE COMPONENTS

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  required = false,
}) {
  return (
    <label style={styles.field}>
      <span>{label}</span>
      <input
        style={styles.input}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        required={required}
      />
    </label>
  );
}

function SearchBox({ search, setSearch }) {
  return (
    <input
      style={styles.search}
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      placeholder="Search records..."
    />
  );
}

function FormButtons({ editingId, loading, onCancel }) {
  return (
    <div style={styles.formActions}>
      <button style={styles.primaryButton} disabled={loading}>
        {loading ? "Saving..." : editingId ? "Update Record" : "Save Record"}
      </button>

      <button
        type="button"
        onClick={onCancel}
        style={styles.cancelButton}
      >
        Cancel
      </button>
    </div>
  );
}

function ActionButtons({ onEdit, onDelete }) {
  return (
    <div style={styles.actionGroup}>
      <button onClick={onEdit} style={styles.editButton}>
        Edit
      </button>

      <button onClick={onDelete} style={styles.deleteButton}>
        Delete
      </button>
    </div>
  );
}

function EmptyRow({ columns }) {
  return (
    <tr>
      <td colSpan={columns} style={styles.empty}>
        No records found.
      </td>
    </tr>
  );
}

// STYLES

const styles = {
  app: {
    minHeight: "100vh",
    background: "#f4f7f5",
    color: "#1f2937",
    fontFamily: "Arial, sans-serif",
  },

  loginPage: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "20px",
    background: "linear-gradient(135deg, #e7f4eb, #f4f7f5)",
  },

  loginCard: {
    width: "100%",
    maxWidth: "430px",
    padding: "35px",
    background: "white",
    borderRadius: "16px",
    boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
  },

  logo: {
    textAlign: "center",
    fontSize: "45px",
  },

  loginTitle: {
    textAlign: "center",
    margin: "10px 0",
    color: "#14532d",
  },

  muted: {
    color: "#6b7280",
    marginTop: "5px",
  },

  label: {
    display: "block",
    marginTop: "18px",
    marginBottom: "7px",
    fontWeight: "bold",
  },

  input: {
    width: "100%",
    padding: "12px",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    fontSize: "15px",
    boxSizing: "border-box",
    background: "white",
  },

  loginButton: {
    width: "100%",
    padding: "13px",
    marginTop: "22px",
    border: "none",
    borderRadius: "8px",
    background: "#15803d",
    color: "white",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
  },

  demoBox: {
    marginTop: "22px",
    padding: "13px",
    background: "#f0fdf4",
    borderRadius: "8px",
    fontSize: "13px",
    color: "#166534",
  },

  header: {
    background: "white",
    padding: "22px 5%",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap",
    borderBottom: "1px solid #e5e7eb",
  },

  brand: {
    margin: 0,
    color: "#14532d",
  },

  welcome: {
    marginBottom: 0,
    color: "#4b5563",
  },

  logoutButton: {
    background: "#991b1b",
    color: "white",
    border: "none",
    padding: "10px 18px",
    borderRadius: "7px",
    cursor: "pointer",
  },

  nav: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    padding: "18px 5%",
    background: "white",
  },

  navButton: {
    padding: "11px 16px",
    border: "1px solid #e5e7eb",
    borderRadius: "8px",
    background: "white",
    cursor: "pointer",
    fontSize: "14px",
  },

  activeNav: {
    background: "#14532d",
    color: "white",
    borderColor: "#14532d",
  },

  main: {
    maxWidth: "1250px",
    margin: "25px auto",
    padding: "0 20px",
    minHeight: "60vh",
  },

  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: "15px",
    margin: "20px 0",
  },

  summaryCard: {
    background: "white",
    padding: "20px",
    borderRadius: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },

  formCard: {
    background: "white",
    padding: "22px",
    margin: "20px 0",
    borderRadius: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: "15px",
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
    fontWeight: "bold",
    fontSize: "14px",
  },

  formActions: {
    display: "flex",
    gap: "10px",
    marginTop: "18px",
    flexWrap: "wrap",
  },

  primaryButton: {
    background: "#15803d",
    color: "white",
    border: "none",
    borderRadius: "7px",
    padding: "11px 18px",
    cursor: "pointer",
  },

  cancelButton: {
    background: "#e5e7eb",
    color: "#374151",
    border: "none",
    borderRadius: "7px",
    padding: "11px 18px",
    cursor: "pointer",
  },

  search: {
    width: "100%",
    maxWidth: "350px",
    padding: "12px",
    margin: "15px 0",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    boxSizing: "border-box",
  },

  tableWrap: {
    overflowX: "auto",
    background: "white",
    borderRadius: "10px",
    marginTop: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "700px",
    textAlign: "left",
  },

  empty: {
    textAlign: "center",
    padding: "25px",
    color: "#6b7280",
  },

  actionGroup: {
    display: "flex",
    gap: "7px",
  },

  editButton: {
    background: "#dbeafe",
    color: "#1d4ed8",
    border: "none",
    padding: "7px 10px",
    borderRadius: "5px",
    cursor: "pointer",
  },

  deleteButton: {
    background: "#fee2e2",
    color: "#b91c1c",
    border: "none",
    padding: "7px 10px",
    borderRadius: "5px",
    cursor: "pointer",
  },

  dangerBadge: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "5px 9px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "bold",
  },

  goodBadge: {
    background: "#dcfce7",
    color: "#166534",
    padding: "5px 9px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "bold",
  },

  success: {
    padding: "12px",
    background: "#dcfce7",
    color: "#166534",
    borderRadius: "8px",
    marginBottom: "15px",
  },

  error: {
    padding: "12px",
    background: "#fee2e2",
    color: "#991b1b",
    borderRadius: "8px",
    marginBottom: "15px",
  },

  footer: {
    textAlign: "center",
    padding: "25px 15px",
    background: "white",
    color: "#6b7280",
    marginTop: "40px",
    borderTop: "1px solid #e5e7eb",
  },
};
