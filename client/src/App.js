import React, { useEffect, useState } from "react";
import "./App.css";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [data, setData] = useState(null);
  const [trend, setTrend] = useState([]);

  useEffect(() => {
    if (!isLoggedIn) return;
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [isLoggedIn]);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/production");
      const json = await res.json();
      setData(json);
      setTrend((prev) => [
        ...prev.slice(-19),
        (json.production.Spring || 0) + (json.production.Cirrus || 0),
      ]);
    } catch (err) {
      console.error("Error fetching data:", err);
    }
  };

  const handleAction = async (type) => {
    try {
      await fetch(`/api/${type}`, { method: "POST" });
      fetchData();
    } catch (err) {
      console.error("Action failed:", err);
    }
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (username === "admin" && password === "password123") {
      setIsLoggedIn(true);
      setLoginError("");
    } else {
      setLoginError("Invalid username or password");
    }
  };

  if (!isLoggedIn) {
    return (
      <div
        style={{
          backgroundColor: "#12318f",
          height: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            backgroundColor: "#fff",
            padding: "50px 60px",
            borderRadius: 20,
            width: 520,
            boxSizing: "border-box",
            textAlign: "center",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          }}
        >
          <h2 style={{ marginBottom: 30, fontWeight: "normal", letterSpacing: 2 }}>
            LOGIN
          </h2>

          <label
            htmlFor="username"
            style={{
              fontSize: 12,
              fontWeight: "bold",
              letterSpacing: 1,
              display: "block",
              marginBottom: 6,
              textAlign: "left",
            }}
          >
            USERNAME
          </label>
          <input
            id="username"
            type="text"
            placeholder="Enter username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            style={{
              width: "100%",
              height: 40,
              borderRadius: 15,
              border: "1.5px solid #12318f",
              padding: "0 15px",
              marginBottom: 20,
              backgroundColor: "#d1d1d1",
              fontSize: 14,
              outline: "none",
            }}
          />

          <label
            htmlFor="password"
            style={{
              fontSize: 12,
              fontWeight: "bold",
              letterSpacing: 1,
              display: "block",
              marginBottom: 6,
              textAlign: "left",
            }}
          >
            PASSWORD
          </label>
          <input
            id="password"
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{
              width: "100%",
              height: 40,
              borderRadius: 15,
              border: "1.5px solid #12318f",
              padding: "0 15px",
              marginBottom: 30,
              backgroundColor: "#d1d1d1",
              fontSize: 14,
              outline: "none",
            }}
          />

          {loginError && (
            <p style={{ color: "red", marginBottom: 10, fontSize: 14 }}>
              {loginError}
            </p>
          )}

          <button
            type="submit"
            onClick={handleLoginSubmit}
            style={{
              width: "100%",
              backgroundColor: "#12318f",
              border: "none",
              padding: "12px 0",
              borderRadius: 6,
              color: "white",
              fontWeight: "bold",
              cursor: "pointer",
              letterSpacing: 2,
              fontSize: 14,
            }}
          >
            LOGIN
          </button>
        </div>
      </div>
    );
  }

  if (!data) return <div className="loading">Loading Dashboard...</div>;

  const chartData = {
    labels: trend.map((_, i) => i + 1),
    datasets: [
      {
        label: "Total Production",
        data: trend,
        borderColor: "rgb(75, 192, 75)",
        backgroundColor: "rgba(75, 192, 75, 0.2)",
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const chartOptions = {
    plugins: { legend: { display: false } },
    scales: {
      y: {
        beginAtZero: true,
        min: 0,
      },
    },
  };

  return (
    <div className="dashboard">
      <header className="header">
        <h1>PEPS MATTRESS – PRODUCTION DASHBOARD</h1>
      </header>

      <div className="cards">
        <div className="card summary">
          <h2>Production Summary</h2>
          <div className="summary-grid">
            <div>
              <h4>Orders</h4>
              <p>Spring: {data.orders?.Spring ?? "N/A"}</p>
              <p>Cirrus: {data.orders?.Cirrus ?? "N/A"}</p>
              <p>Total: {data.orders?.total ?? "N/A"}</p>
            </div>
            <div>
              <h4>Produced</h4>
              <p>Spring: {data.production?.Spring ?? "N/A"}</p>
              <p>Cirrus: {data.production?.Cirrus ?? "N/A"}</p>
              <p>Total: {data.production?.total ?? "N/A"}</p>
            </div>
            <div>
              <h4>Efficiency</h4>
              <p>Spring: {data.efficiency?.Spring ?? "N/A"}%</p>
              <p>Cirrus: {data.efficiency?.Cirrus ?? "N/A"}%</p>
              <p>Total: {data.efficiency?.total ?? "N/A"}%</p>
            </div>
            <div>
              <h4>Cycle Time (min)</h4>
              <p>Spring: {data.cycleTime?.Spring ?? "N/A"}</p>
              <p>Cirrus: {data.cycleTime?.Cirrus ?? "N/A"}</p>
            </div>
          </div>
        </div>

        <div className="card dispatch">
          <h2>Dispatch</h2>
          <h1>{data.dispatch?.mattressCount ?? "N/A"}</h1>
          <p>Vehicles: {data.dispatch?.vehiclesUsed ?? "N/A"}</p>
        </div>

        <div className="card workforce">
          <h2>Workforce</h2>
          <h1>{data.manpowerCount ?? "N/A"}</h1>
          <p>Machine: {data.machineStatus ?? "N/A"}</p>
        </div>
      </div>

      <div className="trend">
        <h3>Production Trend (Total)</h3>
        <Line data={chartData} options={chartOptions} />
      </div>

      <div className="bottom">
        <div className="card meta">
          <h4>META</h4>
          <p>Date: {data.date ?? "N/A"}</p>
          <p>Last updated: {new Date(data.lastUpdated).toLocaleString()}</p>
          <p>Snapshot ID: {data.id ?? "N/A"}</p>
        </div>

        <div className="card action">
          <h4>Action (Demo)</h4>
          <button onClick={() => handleAction("update")}>
            Increment Spring +1
          </button>
          <button onClick={() => handleAction("dispatchPlus")}>
            Dispatch +10
          </button>
        </div>
      </div>

      <div className="footer">
        <p>
          Auto Refresh: <span>15s (Demo)</span>
        </p>
      </div>
    </div>
  );
}

export default App;
