import { useState, useEffect } from "react";
import "./App.css";
const API = "https://tasko-backend-nm2c.onrender.com";



export default function App() {
  const [user, setUser] = useState(
    () => localStorage.getItem("loggedUser") || null
  );

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [message, setMessage] = useState("");

  const [tasks, setTasks] = useState([]);
  const [input, setInput] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [filter, setFilter] = useState("today");

  const [toast, setToast] = useState("");
  const [darkMode, setDarkMode] = useState(false);

  const [showAdd, setShowAdd] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const [confirmModal, setConfirmModal] = useState({
    show: false,
    message: "",
    onConfirm: null
  });

  /* ================= AUTH ================= */
  async function register() {
    if (!username || !password) return setMessage("Fill all fields");

    const res = await fetch(`${API}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json();
    if (!res.ok) return setMessage(data.message);

    setIsRegister(false);
    setUsername("");
    setPassword("");
    setMessage("Account created. Please login.");
  }

  async function login() {
    const res = await fetch(`${API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json();
    if (!res.ok) return setMessage(data.message);

    setUser(data.username);
    localStorage.setItem("loggedUser", data.username);
    setMessage("");
  }

  function logout() {
    openConfirm("Logout from this account?", () => {
      setUser(null);
      setTasks([]);
      localStorage.removeItem("loggedUser");
    });
  }

  /* ================= FETCH TASKS ================= */
  useEffect(() => {
    if (!user) return;

    fetch(`${API}/tasks/${user}`)
      .then(res => res.json())
      .then(data => setTasks(data));
  }, [user]);

  /* ================= TOAST ================= */
  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  }

  /* ================= MODAL ================= */
  function openConfirm(message, onConfirm) {
    setConfirmModal({ show: true, message, onConfirm });
  }

  function closeConfirm() {
    setConfirmModal({ show: false, message: "", onConfirm: null });
  }

  /* ================= TASKS ================= */
  async function addTask(e) {
    e.preventDefault();
    if (!input.trim()) return showToast("Enter a task");
    if (!dueDate) return showToast("Select a due date");

    const res = await fetch(`${API}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: input,
        dueDate,
        user
      })
    });

    const newTask = await res.json();
    setTasks([...tasks, newTask]);

    setInput("");
    setDueDate("");
    setShowAdd(false);
    showToast("Task added");
  }

  function toggleTask(id) {
    const task = tasks.find(t => t._id === id);
    if (task.completed) return;

    openConfirm("Mark task as completed?", async () => {
      const res = await fetch(`${API}/tasks/${id}`, { method: "PUT" });
      const updated = await res.json();

      setTasks(tasks.map(t => (t._id === id ? updated : t)));
    });
  }

  function deleteTask(id) {
    openConfirm("Delete this task?", async () => {
      await fetch(`${API}/tasks/${id}`, { method: "DELETE" });
      setTasks(tasks.filter(t => t._id !== id));
      showToast("Task deleted");
    });
  }

  /* ================= FILTER ================= */
  const filteredTasks = tasks.filter(task => {
    const today = new Date().toDateString();
    const taskDate = new Date(task.dueDate).toDateString();

    if (filter === "today") return taskDate === today && !task.completed;
    if (filter === "upcoming") return new Date(task.dueDate) > new Date() && !task.completed;
    if (filter === "completed") return task.completed;
    return true;
  });

  /* ================= GROUPING ================= */
  function getDayLabel(dateStr) {
    const date = new Date(dateStr);
    const today = new Date();
    const diff = new Date(date.toDateString()) - new Date(today.toDateString());

    if (diff === 0) return "Today";
    if (diff === 86400000) return "Tomorrow";

    return date.toLocaleDateString("en-US", {
      weekday: "short",
      day: "numeric",
      month: "short"
    });
  }

  function groupByDate(tasks) {
    return tasks.reduce((groups, task) => {
      const key = new Date(task.dueDate).toDateString();
      if (!groups[key]) groups[key] = [];
      groups[key].push(task);
      return groups;
    }, {});
  }

  const groupedTasks = groupByDate(filteredTasks);

  /* ================= STATS ================= */
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.completed).length;
  const pendingTasks = totalTasks - completedTasks;
  const progress =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  /* ================= THEME ================= */
  useEffect(() => {
    document.body.className = darkMode ? "dark" : "";
  }, [darkMode]);

  function formatTime(date) {
    return new Date(date).toLocaleString("en-US", {
      hour: "numeric",
      minute: "numeric",
      hour12: true
    });
  }

  function getInitials(name) {
    return name.slice(0, 2).toUpperCase();
  }

  /* ================= LOGIN PAGE ================= */
  if (!user) {
    return (
      <div className="login-screen">
        <div className="login-overlay">
          <h1 className="app-title">TASKO</h1>
        </div>

        <div className="login-panel">
          <h2>Welcome</h2>
          <p className="login-subtitle">Log in to your account</p>

          <input
            placeholder="Username"
            value={username}
            onChange={e => setUsername(e.target.value)}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />

          <button className="login-btn" onClick={isRegister ? register : login}>
            {isRegister ? "Register" : "Login"}
          </button>

          <button
            className="register-btn"
            onClick={() => setIsRegister(!isRegister)}
          >
            {isRegister ? "Back to Login" : "Create an account"}
          </button>

          {message && <p className="login-message">{message}</p>}
        </div>
      </div>
    );
  }

  /* ================= DASHBOARD ================= */
  return (
    <div className="dashboard">
      {toast && <div className="toast">{toast}</div>}

      {confirmModal.show && (
        <div className="modal-backdrop">
          <div className="modal">
            <p>{confirmModal.message}</p>
            <div className="modal-actions">
              <button onClick={closeConfirm}>Cancel</button>
              <button className="danger" onClick={() => {
                confirmModal.onConfirm();
                closeConfirm();
              }}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="polished-header">
        <div className="header-left">
          <h1 className="page-title">{filter}</h1>
          <span className="page-subtitle">Your tasks at a glance</span>
        </div>

        <div className="header-actions">
          <button className="icon-btn" onClick={() => setDarkMode(!darkMode)}>
            {darkMode ? "☀️" : "🌙"}
          </button>

          <div className="avatar" onClick={() => setShowProfile(!showProfile)}>
            {getInitials(user)}
          </div>

          {showProfile && (
            <div className="profile-dropdown">
              <p>{user}</p>
              <button onClick={logout}>Logout</button>
            </div>
          )}
        </div>
      </header>

      <section className="dashboard-section">
        <div className="stats compact">
          <div><strong>{totalTasks}</strong><span>Total</span></div>
          <div><strong>{pendingTasks}</strong><span>Pending</span></div>
          <div><strong>{completedTasks}</strong><span>Done</span></div>
        </div>

        <div className="progress-bar">
          <div style={{ width: `${progress}%` }} />
        </div>
      </section>

      <main className="main mobile-main">
        {Object.keys(groupedTasks).length === 0 ? (
          <div className="empty-state">
            <div className="illustration">📭</div>
            <p>No tasks here</p>
          </div>
        ) : (
          Object.entries(groupedTasks).map(([date, tasks]) => (
            <div key={date}>
              <h3 className="date-group">{getDayLabel(date)}</h3>
              <ul className="task-list">
                {tasks.map(task => (
                  <li key={task._id} className={`task-card ${task.completed ? "completed" : ""}`}>
                    <div className="task-content" onClick={() => toggleTask(task._id)}>
                      <div className="task-title">{task.text}</div>
                      <div className="task-meta">Due · {formatTime(task.dueDate)}</div>
                    </div>
                    <button className="delete" onClick={() => deleteTask(task._id)}>🗑️</button>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </main>

      {showAdd && (
        <form className="mobile-add-bar" onSubmit={addTask}>
          <input
            placeholder="Task title"
            value={input}
            onChange={e => setInput(e.target.value)}
          />
          <input
            type="datetime-local"
            value={dueDate}
            onChange={e => setDueDate(e.target.value)}
          />
          <button type="submit">+</button>
        </form>
      )}

      <button
        className={`fab ${showAdd ? "open" : ""}`}
        onClick={() => setShowAdd(!showAdd)}
      >
        +
      </button>

      <div className="bottom-tabs">
        <button className={filter==="today"?"active":""} onClick={()=>setFilter("today")}>📅<span>Today</span></button>
        <button className={filter==="upcoming"?"active":""} onClick={()=>setFilter("upcoming")}>⏳<span>Upcoming</span></button>
        <button className={filter==="all"?"active":""} onClick={()=>setFilter("all")}>📋<span>All</span></button>
        <button className={filter==="completed"?"active":""} onClick={()=>setFilter("completed")}>✅<span>Done</span></button>
      </div>
    </div>
  );
}
