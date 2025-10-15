/**
 * Peps Production Backend
 * - Simulates PLC/HMI data using values from the uploaded PPT
 * - Broadcasts via WebSocket
 * - REST endpoints to fetch snapshot, history, dispatch, workforce
 */

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const { nanoid } = require('nanoid');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const PORT = process.env.PORT || 4000;

// Baseline numbers from PPT (30-09-25)
const baseline = {
  date: '2025-09-30',
  orders: { Spring: 575, Cirrus: 230, total: 805 },
  production: { Spring: 587, Cirrus: 235, total: 822 },
  dispatch: { mattressCount: 750, vehiclesUsed: 22 },
  manpowerCount: 48
};

// In-memory snapshot & history
let snapshot = createInitialSnapshot();
let history = [createHistoryEntry(snapshot)];
let refreshIntervalMs = 15000; // demo default (15s). For real use set to 15*60*1000 (15min)
const HISTORY_MAX = 200;

// Helper to compute efficiency
function computeEfficiency(orderQty, actualQty) {
  if (!orderQty || orderQty === 0) return 0;
  return ((actualQty / orderQty) * 100).toFixed(1);
}

function createInitialSnapshot() {
  const producedSpring = baseline.production.Spring;
  const producedCirrus = baseline.production.Cirrus;
  const producedTotal = baseline.production.total;
  return {
    id: nanoid(8),
    date: baseline.date,
    orders: baseline.orders,
    production: {
      Spring: producedSpring,
      Cirrus: producedCirrus,
      total: producedTotal
    },
    efficiency: {
      Spring: computeEfficiency(baseline.orders.Spring, producedSpring),
      Cirrus: computeEfficiency(baseline.orders.Cirrus, producedCirrus),
      total: computeEfficiency(baseline.orders.total, producedTotal)
    },
    cycleTime: {
      Spring: 8.2, // minutes - sample
      Cirrus: 9.1
    },
    dispatch: baseline.dispatch,
    manpowerCount: baseline.manpowerCount,
    machineStatus: 'Running',
    lastUpdated: new Date().toISOString()
  };
}

function createHistoryEntry(snap) {
  return {
    ts: new Date().toISOString(),
    productionTotal: snap.production.total,
    productionSpring: snap.production.Spring,
    productionCirrus: snap.production.Cirrus,
    efficiencyTotal: snap.efficiency.total
  };
}

/* ---------- REST Endpoints ---------- */

// Current production snapshot
app.get('/api/production', (req, res) => {
  res.json(snapshot);
});

// Short history for charts
app.get('/api/history', (req, res) => {
  // return last N entries
  res.json(history.slice(-60));
});

// Dispatch info
app.get('/api/dispatch', (req, res) => {
  res.json(snapshot.dispatch);
});

// Workforce info
app.get('/api/workforce', (req, res) => {
  res.json({ manpowerCount: snapshot.manpowerCount });
});

// Set refresh interval (milliseconds)
app.post('/api/refresh-interval', (req, res) => {
  const { millis } = req.body;
  if (!millis || typeof millis !== 'number') {
    return res.status(400).json({ error: 'Provide millis number' });
  }
  refreshIntervalMs = millis;
  res.json({ ok: true, refreshIntervalMs });
});

// Manual update endpoint for demo (update counts or fields)
app.post('/api/update', (req, res) => {
  const data = req.body || {};
  // allow updating production counts or dispatch or manpower
  if (data.production) {
    snapshot.production = { ...snapshot.production, ...data.production };
  }
  if (data.dispatch) {
    snapshot.dispatch = { ...snapshot.dispatch, ...data.dispatch };
  }
  if (typeof data.manpowerCount === 'number') {
    snapshot.manpowerCount = data.manpowerCount;
  }
  // recompute efficiency if production/orders changed
  const o = snapshot.orders;
  snapshot.efficiency = {
    Spring: computeEfficiency(o.Spring, snapshot.production.Spring),
    Cirrus: computeEfficiency(o.Cirrus, snapshot.production.Cirrus),
    total: computeEfficiency(o.total, snapshot.production.total)
  };
  snapshot.lastUpdated = new Date().toISOString();
  snapshot.id = nanoid(8);
  addHistory(snapshot);
  broadcastUpdate(snapshot);
  res.json({ ok: true, snapshot });
});

/* ---------- Server + WebSocket ---------- */

const server = app.listen(PORT, () => {
  console.log(`Backend listening on ${PORT}`);
});

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  console.log('WS client connected');
  // send current snapshot immediately
  ws.send(JSON.stringify({ type: 'production_update', payload: snapshot }));

  ws.on('message', (msg) => {
    // For demo: allow client to request certain commands
    try {
      const m = JSON.parse(msg.toString());
      if (m && m.cmd === 'get_snapshot') {
        ws.send(JSON.stringify({ type: 'production_update', payload: snapshot }));
      }
    } catch (err) {}
  });

  ws.on('close', () => {
    console.log('WS client disconnected');
  });
});

function broadcastUpdate(snap) {
  const msg = JSON.stringify({ type: 'production_update', payload: snap });
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(msg);
  }
}

/* ---------- Simulation logic ---------- */

// Slight periodic changes to simulate live factory
setInterval(() => {
  // small random changes
  const deltaSpring = Math.floor(Math.random() * 7); // 0..6
  const deltaCirrus = Math.floor(Math.random() * 4); // 0..3
  snapshot.production.Spring += deltaSpring;
  snapshot.production.Cirrus += deltaCirrus;
  snapshot.production.total = snapshot.production.Spring + snapshot.production.Cirrus;

  // update efficiency
  snapshot.efficiency = {
    Spring: computeEfficiency(snapshot.orders.Spring, snapshot.production.Spring),
    Cirrus: computeEfficiency(snapshot.orders.Cirrus, snapshot.production.Cirrus),
    total: computeEfficiency(snapshot.orders.total, snapshot.production.total)
  };

  snapshot.lastUpdated = new Date().toISOString();
  snapshot.id = nanoid(8);
  addHistory(snapshot);
  broadcastUpdate(snapshot);
}, refreshIntervalMs);

// occasional larger dispatch or manpower fluctuation
setInterval(() => {
  if (Math.random() < 0.15) {
    snapshot.dispatch.mattressCount = Math.max(0, snapshot.dispatch.mattressCount + Math.floor(Math.random() * 30 - 10));
    snapshot.manpowerCount = Math.max(10, snapshot.manpowerCount + Math.floor(Math.random() * 5 - 2));
    snapshot.lastUpdated = new Date().toISOString();
    snapshot.id = nanoid(8);
    addHistory(snapshot);
    broadcastUpdate(snapshot);
  }
}, 10000);

function addHistory(snap) {
  history.push(createHistoryEntry(snap));
  if (history.length > HISTORY_MAX) history = history.slice(-HISTORY_MAX);
}
