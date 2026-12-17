import { useRef } from "react";
import { useGateDrive } from "./useGateDrive";
import { CameraPreview } from "./CameraPreview";
import { VehicleLogHighlight } from "./VehicleLogHighlight";
import { ComputerLogScreen } from "./ComputerLogScreen";

const WHITE = "#ffffff";

// [x, y, width, height, fill, rx, opacity]
const R = ({ d }) =>
  d.map(([x, y, width, height, fill, rx, opacity], i) => (
    <rect key={i} x={x} y={y} width={width} height={height} fill={fill} rx={rx} opacity={opacity} />
  ));

// stops: [offset, color, opacity]
const Grad = ({ id, stops, to = [0, 1], radial, c }) => {
  const kids = stops.map(([o, color, a]) => <stop key={o} offset={o} stopColor={color} stopOpacity={a} />);
  return radial ? (
    <radialGradient id={id} cx={c?.[0]} cy={c?.[1]} r={c ? "70%" : "50%"}>{kids}</radialGradient>
  ) : (
    <linearGradient id={id} x1="0" y1="0" x2={to[0]} y2={to[1]}>{kids}</linearGradient>
  );
};

export default function Hero({ onScrollStateChange }) {
  const rootRef = useRef(null);
  const sceneRef = useRef(null);
  const copyRef = useRef(null);
  const canvasRef = useRef(null);
  const previewRef = useRef(null);
  const previewCanvasRef = useRef(null);
  const logCardRef = useRef(null);
  const computerRef = useRef(null);

  const { atGate, previewState, logAdded } = useGateDrive({
    rootRef,
    sceneRef,
    copyRef,
    canvasRef,
    previewRef,
    previewCanvasRef,
    logCardRef,
    computerRef,
    onScrollStateChange,
  });

  return (
    <section
      id="scene-gate"
      ref={rootRef}
      className="relative h-screen min-h-[640px] w-full overflow-hidden bg-[#d7f1f4] font-['Bricolage_Grotesque',system-ui,sans-serif]"
    >
      <div ref={sceneRef} className="absolute inset-0 h-full w-full will-change-transform">
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-0 h-full w-full select-none"
          role="img"
          aria-label="Daytime 3D view of My Society residential complex with a car turning into the gate and stopping at the barricade"
        >
          <defs>
            <Grad id="daySky" stops={[["0%", "#94d5f2"], ["52%", "#d4f0f4"], ["100%", "#effaf9"]]} />
            <Grad id="sunGlow" radial stops={[["0%", "#fffef5", 0.95], ["40%", "#fef3c7", 0.45], ["100%", "#fef3c7", 0]]} />
          </defs>

          {/* Sky */}
          <R d={[[0, 0, 1440, 900, "url(#daySky)"]]} />
          <circle cx="1240" cy="140" r="165" fill="url(#sunGlow)" />
          <circle cx="1240" cy="140" r="32" fill="#fffdf2" opacity="0.94" />
          <g className="hero-cloud-1" opacity="0.86">
            <path fill={WHITE} d="M110 148 h160 a26 26 0 0 0 -10 -48 a38 38 0 0 0 -72 -12 a32 32 0 0 0 -62 18 a22 22 0 0 0 -16 42 z" />
          </g>
          <g className="hero-cloud-2" opacity="0.78">
            <path fill={WHITE} d="M840 112 h170 a28 28 0 0 0 -12 -50 a42 42 0 0 0 -78 -14 a34 34 0 0 0 -62 20 a24 24 0 0 0 -18 44 z" />
          </g>
        </svg>

        <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[5] h-full w-full" />
      </div>

      <div className="relative z-10 flex h-full w-full items-start px-5 pt-24 sm:px-10 sm:pt-28 lg:px-14">
        <div
          ref={copyRef}
          className="max-w-lg rounded-3xl border border-white/80 bg-white/75 p-6 shadow-[0_20px_50px_rgba(2,21,22,0.09)] backdrop-blur-md sm:p-7"
        >
          <div className="hero-copy-item inline-flex items-center gap-2 rounded-full border border-[#0b4a4d]/15 bg-[#e6fbf8] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#052a2c]">
            <span className="h-2 w-2 rounded-full bg-[#0fa3a8]" />
            SMART GATE &amp; SOCIETY LIVING
          </div>
          <h1 className="hero-copy-item mt-3.5 text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-[#021516] sm:text-5xl">
            Seamless entry for <span className="text-[#0b4a4d]">every resident</span>.
          </h1>
          <p className="hero-copy-item mt-3 text-sm leading-relaxed text-[#052a2c]/90 sm:text-base">
            From roadside arrival to smart barricade verification—
            <span className="rounded-md bg-[#e6fbf8] px-1.5 py-0.5 font-bold text-[#0b4a4d]">
              each &amp; every vehicle is automatically logged
            </span>{" "}
            with ANPR plate capture, entry timestamps, and visitor records in one place.
          </p>
        </div>
      </div>

      {atGate && !previewState.active && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-20 -translate-x-1/2">
          <div className="flex items-center gap-2 rounded-full border border-[#0fa3a8]/40 bg-[#021516]/85 px-4 py-2 text-xs font-semibold tracking-wide text-[#8ff3e4] shadow-[0_12px_30px_rgba(2,21,22,0.3)] backdrop-blur-md">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#8ff3e4]" />
            Car stopped at gate • Scroll again for ANPR camera preview
          </div>
        </div>
      )}

      <VehicleLogHighlight ref={logCardRef} phase={previewState.phase} />

      <CameraPreview
        ref={previewRef}
        canvasRef={previewCanvasRef}
        phase={previewState.phase}
        scanProgress={previewState.scanProgress}
      />

      <ComputerLogScreen ref={computerRef} logAdded={logAdded} />
    </section>
  );
}