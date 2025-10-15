import React from 'react';

function percentColor(p) {
  const val = parseFloat(p);
  if (isNaN(val)) return '#fff';
  if (val >= 100) return '#7ee787';
  if (val >= 90) return '#ffd166';
  return '#ff6b6b';
}

export default function ProductionCard({ snapshot }) {
  return (
    <div className="card big">
      <h2>Production Summary</h2>

      <div className="prod-row">
        <div>
          <h4>Orders</h4>
          <div>Spring: <strong>{snapshot.orders.Spring}</strong></div>
          <div>Cirrus: <strong>{snapshot.orders.Cirrus}</strong></div>
          <div>Total: <strong>{snapshot.orders.total}</strong></div>
        </div>

        <div>
          <h4>Produced</h4>
          <div>Spring: <strong>{snapshot.production.Spring}</strong></div>
          <div>Cirrus: <strong>{snapshot.production.Cirrus}</strong></div>
          <div>Total: <strong>{snapshot.production.total}</strong></div>
        </div>

        <div>
          <h4>Efficiency</h4>
          <div style={{ color: percentColor(snapshot.efficiency.Spring) }}>
            Spring: <strong>{snapshot.efficiency.Spring}%</strong>
          </div>
          <div style={{ color: percentColor(snapshot.efficiency.Cirrus) }}>
            Cirrus: <strong>{snapshot.efficiency.Cirrus}%</strong>
          </div>
          <div style={{ color: percentColor(snapshot.efficiency.total) }}>
            Total: <strong>{snapshot.efficiency.total}%</strong>
          </div>
        </div>

        <div>
          <h4>Cycle Time (min)</h4>
          <div>Spring: <strong>{snapshot.cycleTime.Spring}</strong></div>
          <div>Cirrus: <strong>{snapshot.cycleTime.Cirrus}</strong></div>
        </div>
      </div>
    </div>
  );
}
