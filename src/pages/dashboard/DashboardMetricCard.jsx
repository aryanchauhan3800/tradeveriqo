import React, { useLayoutEffect, useRef } from "react";
import { MetricCard } from "../../components/common.jsx";

const hoverMotion = "(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)";

export function DashboardMetricCard({ value, ...props }) {
  const frame = useRef(null);
  const digits = useRef(null);
  const played = useRef(false);

  useLayoutEffect(() => {
    const output = digits.current;
    const text = String(value);
    const parts = /^(\d[\d,]*)(?:\.(\d+))?([%a-z]*)$/i.exec(text);
    output.textContent = text;
    if (played.current || !parts || !("IntersectionObserver" in window)) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    const [, whole, decimal = "", unit] = parts;
    const target = Number(whole.replaceAll(",", "") + "." + decimal);
    const format = new Intl.NumberFormat("en-US", {
      useGrouping: whole.includes(","),
      minimumIntegerDigits: whole.startsWith("0") ? whole.length : 1,
      minimumFractionDigits: decimal.length,
      maximumFractionDigits: decimal.length
    });

    let animation = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .25) return;
      observer.disconnect();
      played.current = true;
      const start = performance.now();
      function tick(now) {
        const progress = Math.min((now - start) / 950, 1);
        const eased = 1 - (1 - progress) ** 3;
        output.textContent = progress < 1 ? format.format(target * eased) + unit : text;
        if (progress < 1) animation = requestAnimationFrame(tick);
      }
      animation = requestAnimationFrame(tick);
    }, { threshold: .25 });

    function finish() {
      observer.disconnect();
      cancelAnimationFrame(animation);
      output.textContent = text;
    }
    output.textContent = format.format(0) + unit;
    observer.observe(frame.current);
    reduced.addEventListener("change", finish);
    return () => {
      finish();
      reduced.removeEventListener("change", finish);
    };
  }, [value]);

  function tilt(event) {
    if (event.pointerType === "touch" || !window.matchMedia(hoverMotion).matches) return;
    const frame = event.currentTarget;
    const bounds = frame.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    frame.style.setProperty("--tilt-y", ((x - .5) * 8).toFixed(2) + "deg");
    frame.style.setProperty("--tilt-x", ((.5 - y) * 6).toFixed(2) + "deg");
    frame.style.setProperty("--shine-x", (x * 100).toFixed(1) + "%");
    frame.style.setProperty("--shine-y", (y * 100).toFixed(1) + "%");
    frame.dataset.tilting = "true";
  }

  function reset(event) {
    delete event.currentTarget.dataset.tilting;
  }

  return <div ref={frame} className="metric-frame" onPointerMove={tilt}
    onPointerLeave={reset} onPointerCancel={reset}>
    <MetricCard {...props} value={<>
      <span className="metric-exact">{value}</span>
      <span aria-hidden="true" className="metric-digits" ref={digits}>{value}</span>
    </>}/>
  </div>;
}
