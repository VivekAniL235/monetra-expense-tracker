
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Filler,
} from "chart.js";

import { Doughnut, Bar } from "react-chartjs-2";

import {
  TrendingUp,
  Wallet,
  ChartNoAxesCombined,
  ArrowUpRight,
} from "lucide-react";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Filler
);

const categories = ["Food", "Travel", "Shopping", "Education", "Other"];

const categoryColors = [
  "#f59e0b",
  "#38bdf8",
  "#c084fc",
  "#34d399",
  "#fb7185",
];

function Analytics({ expenses }) {
  const total = expenses.reduce(
    (sum, expense) => sum + expense.amount,
    0
  );

  // Category totals
  const categoryTotals = categories.map((category) =>
    expenses
      .filter((expense) => expense.category === category)
      .reduce((sum, expense) => sum + expense.amount, 0)
  );

  const highestCategoryIndex = categoryTotals.indexOf(
    Math.max(...categoryTotals)
  );

  const highestCategory = total > 0
    ? categories[highestCategoryIndex]
    : "None";

  // Doughnut chart
  const doughnutData = {
    labels: categories,
    datasets: [
      {
        data: categoryTotals,
        backgroundColor: categoryColors,
        borderColor: "transparent",
        borderWidth: 4,
        hoverOffset: 9,
        spacing: 4,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "72%",
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: "#151e33",
        padding: 12,
        callbacks: {
          label: (context) =>
            ` ${context.label}: ₹${context.raw.toLocaleString("en-IN")}`,
        },
      },
    },
  };

  // Last six months
  const months = [];

  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - i);

    const key = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}`;

    months.push({
      key,
      label: date.toLocaleString("en-IN", { month: "short" }),
    });
  }

  function getExpenseDate(expense) {
    return expense.date ||
      new Date(expense.id).toISOString().slice(0, 10);
  }

  const monthlyTotals = months.map((month) =>
    expenses
      .filter((expense) =>
        getExpenseDate(expense).startsWith(month.key)
      )
      .reduce((sum, expense) => sum + expense.amount, 0)
  );

  const barData = {
    labels: months.map((month) => month.label),
    datasets: [
      {
        label: "Spending",
        data: monthlyTotals,
        backgroundColor: monthlyTotals.map((value, index) =>
          index === monthlyTotals.length - 1
            ? "#a78bfa"
            : "rgba(96, 165, 250, 0.55)"
        ),
        borderRadius: 7,
        borderSkipped: false,
        barThickness: 24,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: "#151e33",
        padding: 12,
        callbacks: {
          label: (context) =>
            ` Spending: ₹${context.raw.toLocaleString("en-IN")}`,
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: "#929bb2",
        },
      },
      y: {
        beginAtZero: true,
        grid: {
          color: "rgba(148, 163, 184, 0.1)",
        },
        ticks: {
          color: "#929bb2",
        },
      },
    },
  };

  const money = (value) =>
    `₹${value.toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  const highestValue = Math.max(...categoryTotals);

  return (
    <section className="analytics">

      {/* ANALYTICS SUMMARY */}
      <div className="analytics-overview">

        <div className="analytics-stat">
          <div className="analytics-stat-icon">
            <Wallet size={19} />
          </div>
          <span>Total recorded spending</span>
          <h3>{money(total)}</h3>
        </div>

        <div className="analytics-stat">
          <div className="analytics-stat-icon">
            <ChartNoAxesCombined size={19} />
          </div>
          <span>Categories used</span>
          <h3>
            {categoryTotals.filter((value) => value > 0).length}
          </h3>
        </div>

        <div className="analytics-stat">
          <div className="analytics-stat-icon">
            <TrendingUp size={19} />
          </div>
          <span>Top spending category</span>
          <h3>{highestCategory}</h3>
        </div>

      </div>

      {/* CHARTS */}
      <div className="analytics-grid">

        <div className="chart-card">
          <div className="chart-heading">
            <div>
              <span className="eyebrow">DISTRIBUTION</span>
              <h3>Category breakdown</h3>
            </div>
          </div>

          {total === 0 ? (
            <p className="empty-state">Add expenses to see your breakdown.</p>
          ) : (
            <>
              <div className="analytics-doughnut">
                <Doughnut data={doughnutData} options={doughnutOptions} />
                <div className="doughnut-center">
                  <span>Total spent</span>
                  <strong>{money(total)}</strong>
                </div>
              </div>

              <div className="analytics-legend">
                {categories.map((category, index) => (
                  <div className="legend-item" key={category}>
                    <span
                      className="legend-dot"
                      style={{ background: categoryColors[index] }}
                    />
                    <span>{category}</span>
                    <strong>
                      {total
                        ? `${((categoryTotals[index] / total) * 100).toFixed(1)}%`
                        : "0%"}
                    </strong>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="chart-card">
          <div className="chart-heading">
            <div>
              <span className="eyebrow">HISTORY</span>
              <h3>Monthly spending</h3>
            </div>
            <ArrowUpRight size={19} color="#a78bfa" />
          </div>

          <div className="chart-container">
            <Bar data={barData} options={barOptions} />
          </div>
        </div>

      </div>

      {/* CATEGORY BREAKDOWN */}
      <div className="chart-card category-details">
        <div className="chart-heading">
          <div>
            <span className="eyebrow">YOUR SPENDING</span>
            <h3>Category details</h3>
          </div>
        </div>

        {categories.map((category, index) => {
          const percentage = total
            ? (categoryTotals[index] / total) * 100
            : 0;

          return (
            <div className="analytics-category" key={category}>
              <div className="analytics-category-top">
                <span>{category}</span>
                <strong>{money(categoryTotals[index])}</strong>
              </div>

              <div className="analytics-progress">
                <div
                  style={{
                    width: `${percentage}%`,
                    background: categoryColors[index],
                  }}
                />
              </div>

              <small>{percentage.toFixed(1)}% of total spending</small>
            </div>
          );
        })}
      </div>

    </section>
  );
}

export default Analytics;
