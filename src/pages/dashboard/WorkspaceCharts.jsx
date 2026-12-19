import React, { useEffect, useRef } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// Observe the plot itself; a tall panel can enter view well before its graph.
function ChartReveal({ className, children }) {
  const plot = useRef(null);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const node = plot.current;
    node.dataset.reveal = "waiting";
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.intersectionRatio >= 0.18)) {
          node.dataset.reveal = "visible";
          observer.disconnect();
        }
      },
      { threshold: 0.18 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={plot} className={className}>
      {children}
    </div>
  );
}

const tick = { fill: "var(--muted)", fontSize: 11 };
const tooltip = {
  contentStyle: { background: "#18181bf5", border: "1px solid #52525b", borderRadius: 2, fontSize: 12 },
  itemStyle: { paddingBlock: 2 },
};

export function ActivityChart({ volumeData }) {
  return (
    <ChartReveal className="chart-wrap activity-plot">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={volumeData} margin={{ top: 12, right: 12, left: -22, bottom: 0 }}>
          <defs>
            <linearGradient id="matchedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e4e4e7" stopOpacity={0.24} />
              <stop offset="60%" stopColor="#a1a1aa" stopOpacity={0.07} />
              <stop offset="100%" stopColor="#71717a" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#ffffff16" strokeDasharray="2 5" vertical={false} />
          <XAxis
            dataKey="day"
            tickFormatter={(d) => d.slice(5)}
            axisLine={false}
            tickLine={false}
            tick={tick}
            dy={6}
          />
          <YAxis axisLine={false} tickLine={false} tick={tick} />
          <Tooltip {...tooltip} cursor={{ stroke: "#a1a1aa", strokeDasharray: "2 4" }} />
          <Area
            type="monotone"
            dataKey="matched"
            name="Matched trades"
            stroke="#fafafa"
            strokeWidth={2.4}
            fill="url(#matchedFill)"
            fillOpacity={1}
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="exceptions"
            name="Exceptions"
            stroke="#a1a1aa"
            strokeDasharray="4 4"
            strokeWidth={1.8}
            fill="none"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartReveal>
  );
}

export function VolumeChart({ volumeData }) {
  return (
    <ChartReveal className="chart-wrap tall volume-plot">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={volumeData} barGap={3} barCategoryGap="26%">
          <defs>
            <linearGradient id="volumeSilver" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fafafa" />
              <stop offset="8%" stopColor="#d4d4d8" />
              <stop offset="100%" stopColor="#73737e" />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#ffffff16" strokeDasharray="2 5" vertical={false} />
          <XAxis
            dataKey="day"
            tickFormatter={(d) => d.slice(5)}
            axisLine={false}
            tickLine={false}
            tick={tick}
          />
          <YAxis axisLine={false} tickLine={false} tick={tick} />
          <Tooltip {...tooltip} itemStyle={{ color: "#fafafa" }} cursor={{ fill: "#ffffff08" }} />
          {["matched", "exceptions"].map((key) => (
            <Bar
              key={key}
              dataKey={key}
              name={key === "matched" ? "Matched trades" : "Exceptions"}
              fill={key === "matched" ? "url(#volumeSilver)" : "#71717a"}
              isAnimationActive={false}
            >
              {volumeData.map(({ day }, index) => (
                <Cell key={day} className="volume-column" style={{ "--entry-delay": index * 55 + "ms" }} />
              ))}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartReveal>
  );
}

export function MatchRateRing({ rate }) {
  return (
    <ChartReveal className="donut-wrap">
      <div className="match-ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id="ringSilver" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fafafa" />
              <stop offset="55%" stopColor="#d4d4d8" />
              <stop offset="100%" stopColor="#71717a" />
            </linearGradient>
          </defs>
          <circle className="ring-track" cx="60" cy="60" r="51" />
          <circle
            className="ring-fill"
            cx="60"
            cy="60"
            r="51"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={100 - rate}
            transform="rotate(-90 60 60)"
          />
        </svg>
        <div className="donut-center">
          <b>{rate}%</b>
          <span>Match rate</span>
        </div>
      </div>
    </ChartReveal>
  );
}
