import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Observer } from "gsap/Observer";
import { drawCar3D } from "./Car3D";
import { driveState } from "./driveMotion";

gsap.registerPlugin(Observer);

export function useGateDrive({ rootRef, canvasRef, scanBeamRef, barrierLedRef, onScrollStateChange }) {
  const onChangeRef = useRef(onScrollStateChange);
  onChangeRef.current = onScrollStateChange;

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    // Car state in the SVG's 1440x900 coordinates
    const carState = { ...driveState(reduce ? 1 : 0), indicator: 0 };

    const renderCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      // Same xMidYMax slice mapping as the SVG
      const s = Math.max(rect.width / 1440, rect.height / 900);
      const x = (rect.width - 1440 * s) / 2 + carState.x * s;
      const y = rect.height - 900 * s + carState.y * s;

      ctx.save();
      // nose dips under braking (strongest in side view)
      ctx.translate(x, y);
      ctx.rotate((carState.dive || 0) * Math.cos(carState.yaw));
      ctx.translate(-x, -y);
      drawCar3D(ctx, { ...carState, x, y, scale: carState.scale * s });
      ctx.restore();
    };

    renderCanvas();
    window.addEventListener("resize", renderCanvas);
    let observer;

    const gCtx = gsap.context(() => {
      const loop = { repeat: -1, yoyo: true, ease: "sine.inOut" };
      gsap.to(".hero-cloud-1", { x: 75, duration: 32, ...loop });
      gsap.to(".hero-cloud-2", { x: -65, duration: 38, ...loop });
      gsap.to(".hero-tree-sway", {
        rotation: 1.4,
        transformOrigin: "bottom center",
        duration: 4,
        stagger: 0.5,
        ...loop,
      });
      gsap.from(".hero-copy-item", {
        y: 18,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        delay: reduce ? 0 : 2.8,
        ease: "power3.out",
      });

      if (reduce) return;

      gsap.set(scanBeamRef.current, { opacity: 0, scaleY: 0.4 });
      gsap.set(barrierLedRef.current, { fill: "#ff7a59" });

      const tl = gsap.timeline({ paused: true, onUpdate: renderCanvas });
      tl.timeScale(0.25); // lower = slower

      // Drive, turn and stop (speed changes live inside driveState)
      const drive = { u: 0 };
      tl.to(drive, {
        u: 1,
        duration: 1.15,
        ease: "none",
        onUpdate: () => Object.assign(carState, driveState(drive.u)),
      }, 0);

      // Plate scan, then verified
      tl.to(scanBeamRef.current, {
        opacity: 0.72,
        scaleY: 1,
        transformOrigin: "top center",
        duration: 0.08,
        ease: "power2.out",
      }, 1.18)
        .to(barrierLedRef.current, { fill: "#0fa3a8", duration: 0.06 }, 1.3)
        .to(scanBeamRef.current, { opacity: 0, duration: 0.06 }, 1.32);

      let started = false;
      const setStarted = (next) => {
        if (started === next) return;
        started = next;
        onChangeRef.current?.(next);
        if (next) tl.play();
        else tl.reverse();
      };

      observer = Observer.create({
        target: window,
        type: "wheel,touch",
        wheelSpeed: -1,
        tolerance: 10,
        preventDefault: true,
        onUp: () => setStarted(true),
        onDown: () => setStarted(false),
      });
    }, rootRef);

    return () => {
      window.removeEventListener("resize", renderCanvas);
      observer?.kill();
      gCtx.revert();
    };
  }, [rootRef, canvasRef, scanBeamRef, barrierLedRef]);
}