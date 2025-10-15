import React from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip
} from 'chart.js';

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement, Tooltip);

export default function SmallChart({ history = [] }) {
  // history items: { ts, productionTotal }
  const labels = history.map(h => {
    try { return new Date(h.ts).toLocaleTimeString(); } catch { return h.ts; }
  });
  const dataPoints = history.map(h => h.productionTotal || 0);

  const data = {
    labels,
    datasets: [
      {
        label: 'Produced total',
        data: dataPoints,
        fill: false,
        tension: 0.3,
        pointRadius: 0,
        borderWidth: 2
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { display: false },
      y: { display: true, ticks: { beginAtZero: true } }
    }
  };

  return (
    <div style={{ height: 140 }}>
      <Line data={data} options={options} />
    </div>
  );
}
