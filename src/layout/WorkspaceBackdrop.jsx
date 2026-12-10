import React, { useEffect, useRef } from "react";
import { createSculpture } from "./liquidSculpture.js";

// Two periods keep the ribbons seamless when the strip advances by one period.
const ribbonPaths = Array.from({ length: 12 }, (_, row) => {
  const points = [];
  for (let x = 0; x <= 640; x += 4) {
    const angle = x * Math.PI / 160;
    const offset = row / 11;
    const y = 48 + 20 * Math.sin(angle + offset * 2)
      + 9 * Math.sin(2 * angle - offset * 1.8) + 9 * (offset - .5);
    points.push((x ? "L" : "M") + x + " " + y.toFixed(2));
  }
  return points.join(" ");
});

export default function WorkspaceBackdrop() {
  const backdrop = useRef(null);
  const artwork = useRef(null);

  useEffect(() => {
    const element = backdrop.current, canvas = artwork.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let twist = 0, targetTwist = 0;
    let renderer = createSculpture(canvas);
    let frame = 0, last = 0, time = 0, pulse = 0, yaw = .3, pitch = -.32;
    let x = .72, y = .28, targetX = x, targetY = y, spin = 0, pointerId = null, lastX = 0;

    function schedule() {
      if (!document.hidden && !frame) frame = requestAnimationFrame(draw);
    }
    function draw(now) {
      frame = 0;
      const dt = Math.min((now - last) / 1000, .05);
      last = now;
      const blend = 1 - Math.exp(-dt * 8);
      const moving = !reduced.matches;
      if (moving) {
        time += dt;
        const pointerMoving = Math.abs(targetX - x) + Math.abs(targetY - y) > .0001;
        x += (targetX - x) * blend;
        y += (targetY - y) * blend;
        yaw += (.25 + spin + (x - .5) * .8 + Math.sin(time * .19) * .23 - yaw) * blend;
        pitch += (-.32 + (.5 - y) * .45 + Math.sin(time * .14) * .13 - pitch) * blend;
        pulse *= Math.exp(-dt * 2.2);
        if (pointerMoving) {
          element.style.setProperty("--light-x", (x * 100).toFixed(2) + "vw");
          element.style.setProperty("--light-y", (y * 100).toFixed(2) + "vh");
        }
      }
      twist += (targetTwist - twist) * (moving ? blend : 1);
      renderer?.draw(moving ? yaw : .3, moving ? pitch : -.32, moving ? time : 0, moving ? pulse : 0, twist);
      const opacity = renderer ? "1" : "0";
      if (canvas.style.opacity !== opacity) canvas.style.opacity = opacity;
      if (moving && (renderer || Math.abs(targetX-x) + Math.abs(targetY-y) > .001)) schedule();
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      schedule();
    }
    function move(event) {
      if (reduced.matches || !event.isPrimary) return;
      if (event.pointerType === "touch" && pointerId !== event.pointerId) return;
      targetX = event.clientX / window.innerWidth;
      targetY = event.clientY / window.innerHeight;
      if (pointerId === event.pointerId) {
        spin += (event.clientX - lastX) * .009;
        lastX = event.clientX;
      }
      schedule();
    }
    function press(event) {
      if (reduced.matches || !event.isPrimary || event.button !== 0) return;
      if (!event.target.closest(".overview-hero, .section-heading") || event.target.closest("button, a, input, select")) return;
      pointerId = event.pointerId;
      lastX = event.clientX;
      pulse = 1;
      move(event);
    }
    function release() { pointerId = null; }
    function visibility() {
      cancelAnimationFrame(frame);
      frame = 0;
      release();
      schedule();
    }
    function lost(event) {
      event.preventDefault();
      renderer = null;
      schedule();
    }
    function restore() { renderer = createSculpture(canvas); resize(); }

    function morph() {
      targetTwist = targetTwist === 0 ? 1.8 : targetTwist > 0 ? -1.4 : 0;
      pulse = 1;
      spin += .45;
      element.dataset.form = String(targetTwist);
      schedule();
    }
    window.addEventListener("sculpture-morph", morph);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restore);
    window.addEventListener("pointermove", move, {passive:true});
    window.addEventListener("pointerdown", press, {passive:true});
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", visibility);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("sculpture-morph", morph);
      observer.disconnect();
      renderer?.dispose();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restore);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", visibility);
    };
  }, []);

  return <div ref={backdrop} className="workspace-backdrop" aria-hidden="true">
    <div className="ambient-light"/>
    <div className="sculpture-stage">
      <div className="sculpture-halo"/>
      <svg className="sculpture-ribbons" viewBox="0 0 320 96" preserveAspectRatio="none">
        <g>{ribbonPaths.map((d, i) => <path key={i} d={d}/>)}</g>
      </svg>
      <canvas ref={artwork}/>
    </div>
  </div>;
}
