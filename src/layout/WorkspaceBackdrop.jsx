import React, { useEffect, useRef } from "react";
import { createSculpture } from "./liquidSculpture.js";

export default function WorkspaceBackdrop() {
  const backdrop = useRef(null);
  const artwork = useRef(null);

  useEffect(() => {
    const element = backdrop.current, canvas = artwork.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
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
        x += (targetX - x) * blend;
        y += (targetY - y) * blend;
        yaw += (.25 + spin + (x - .5) * .8 + Math.sin(time * .19) * .23 - yaw) * blend;
        pitch += (-.32 + (.5 - y) * .45 + Math.sin(time * .14) * .13 - pitch) * blend;
        pulse *= Math.exp(-dt * 2.2);
        element.style.setProperty("--light-x", (x * 100).toFixed(2) + "vw");
        element.style.setProperty("--light-y", (y * 100).toFixed(2) + "vh");
      }
      renderer?.draw(moving ? yaw : .3, moving ? pitch : -.32, moving ? time : 0, moving ? pulse : 0);
      canvas.style.opacity = renderer ? "1" : "0";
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
    <div className="sculpture-stage"><canvas ref={artwork}/></div>
  </div>;
}
