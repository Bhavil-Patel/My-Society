import { useRef } from "react";
import { useGateDrive } from "./useGateDrive";

const DARK = "#052a2c", DEEP = "#0b4a4d", TEAL = "#0fa3a8", CORAL = "#ff7a59";
const GLASS = "url(#tealGlass)", SHADOW = "url(#softShadow)", WHITE = "#ffffff";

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

const Label = ({ x, y, size, space, fill = WHITE, weight = 800, opacity, children }) => (
  <text x={x} y={y} textAnchor="middle" fill={fill} fontSize={size} fontWeight={weight} letterSpacing={space} opacity={opacity}>
    {children}
  </text>
);

export default function Hero({ onScrollStateChange }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const scanBeamRef = useRef(null);
  const barrierLedRef = useRef(null);

  useGateDrive({ rootRef, canvasRef, scanBeamRef, barrierLedRef, onScrollStateChange });

  return (
    <section
      id="scene-gate"
      ref={rootRef}
      className="relative h-screen min-h-[640px] w-full overflow-hidden bg-[#d7f1f4] font-['Bricolage_Grotesque',system-ui,sans-serif]"
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full select-none"
        role="img"
        aria-label="Daytime view of My Society residential complex with a car turning into the gate and stopping at the barricade"
      >
        <defs>
          <Grad id="daySky" stops={[["0%", "#94d5f2"], ["52%", "#d4f0f4"], ["100%", "#effaf9"]]} />
          <Grad id="sunGlow" radial stops={[["0%", "#fffef5", 0.95], ["40%", "#fef3c7", 0.45], ["100%", "#fef3c7", 0]]} />
          <Grad id="towerFacade" to={[0.2, 1]} stops={[["0%", WHITE], ["65%", "#edf4f4"], ["100%", "#d7e6e7"]]} />
          <Grad id="towerSide" to={[1, 1]} stops={[["0%", "#bfd5d7"], ["100%", "#9ab9bc"]]} />
          <Grad id="tealGlass" to={[1, 1]} stops={[["0%", "#9bf5e8", 0.9], ["42%", "#149ea3", 0.92], ["100%", "#073b3e", 0.98]]} />
          <Grad id="treeLight" radial c={["35%", "30%"]} stops={[["0%", "#48b899"], ["60%", "#1f7d64"], ["100%", "#114b3c"]]} />
          <Grad id="treeDeep" radial c={["35%", "30%"]} stops={[["0%", "#359c7f"], ["70%", "#186551"], ["100%", "#0d3d30"]]} />
          <Grad id="roadSurface" stops={[["0%", "#364448"], ["30%", "#2a363a"], ["100%", "#1b2427"]]} />
          <Grad id="drivewaySurface" to={[0.3, 1]} stops={[["0%", "#425257"], ["100%", "#2a363a"]]} />
          <Grad id="softShadow" radial stops={[["0%", "#021516", 0.48], ["70%", "#021516", 0.18], ["100%", "#021516", 0]]} />
          <Grad id="anprBeam" stops={[["0%", "#8ff3e4", 0.8], ["100%", TEAL, 0]]} />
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
        <g opacity="0.32" fill="#9bc2c6">
          <path d="M0 545 Q180 512 360 540 T720 532 T1100 518 T1440 542 L1440 600 L0 600 Z" />
          <R d={[[42, 482, 44, 75, undefined, 2], [96, 462, 38, 95, undefined, 2], [1315, 458, 46, 98, undefined, 2], [1370, 486, 38, 70, undefined, 2]]} />
        </g>
        <R d={[[0, 542, 1440, 148, "#d9eee8"], [0, 554, 1440, 120, "#59ab85", 0, 0.22]]} />

        {/* Tower A */}
        <g transform="translate(587, 570) scale(0.81) translate(-587, -570)">
          <R d={[[505, 255, 165, 315, "url(#towerFacade)", 4]]} />
          <polygon points="670,255 702,275 702,570 670,570" fill="url(#towerSide)" />
          <R d={[[500, 244, 175, 13, DEEP, 3], [525, 232, 108, 12, DARK, 2], [538, 226, 36, 6, TEAL], [516, 257, 8, 313, DEEP], [650, 257, 8, 313, DEEP]]} />
          {[0, 1, 2, 3, 4, 5].map((f) => {
            const y = 278 + f * 44;
            return (
              <g key={f}>
                <R d={[[532, y - 2, 50, 31, DARK, 2, 0.25], [534, y, 46, 27, GLASS, 2], [592, y - 2, 50, 31, DARK, 2, 0.25], [594, y, 46, 27, GLASS, 2]]} />
                <path d={`M557 ${y}v27 M617 ${y}v27`} stroke={DARK} strokeWidth="2" />
                <R d={[[528, y + 28, 116, 5, DARK], [530, y + 18, 112, 10, "#8ff3e4", 0, 0.3]]} />
                <path d={`M530 ${y + 18}H642`} stroke={TEAL} strokeWidth="1.5" />
              </g>
            );
          })}
        </g>

        {/* Tower B */}
        <g transform="translate(820, 570) scale(0.71) translate(-820, -570)">
          <R d={[[720, 168, 200, 402, "url(#towerFacade)", 4]]} />
          <polygon points="920,168 960,192 960,570 920,570" fill="url(#towerSide)" />
          <R d={[[713, 154, 214, 16, DARK, 3], [742, 136, 155, 18, DEEP, 3], [758, 142, 122, 4, "#8ff3e4", 2], [720, 170, 200, 5, CORAL], [732, 175, 9, 395, DEEP], [815, 175, 9, 395, TEAL, 0, 0.7], [898, 175, 9, 395, DEEP]]} />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((f) => {
            const y = 192 + f * 43;
            return (
              <g key={f}>
                <R d={[[748, y - 2, 58, 30, DARK, 2, 0.22], [750, y, 54, 26, GLASS, 2], [832, y - 2, 58, 30, DARK, 2, 0.22], [834, y, 54, 26, GLASS, 2]]} />
                <path d={`M754 ${y + 24}l14 -22h10l-14 22z M838 ${y + 24}l14 -22h10l-14 22z`} fill={WHITE} opacity="0.24" />
                <R d={[[745, y + 27, 148, 5, DARK], [747, y + 18, 144, 9, "#8ff3e4", 0, 0.28]]} />
                <path d={`M747 ${y + 18}H891`} stroke={TEAL} strokeWidth="1.5" />
              </g>
            );
          })}
          <R d={[0, 1, 2, 3, 4, 5, 6].map((f) => [930, 210 + f * 44, 19, 22, DEEP, 2, 0.65])} />
        </g>

        {/* Tower C */}
        <g transform="translate(1082, 570) scale(0.87) translate(-1082, -570)">
          <R d={[[995, 292, 175, 278, "url(#towerFacade)", 4]]} />
          <polygon points="1170,292 1202,312 1202,570 1170,570" fill="url(#towerSide)" />
          <R d={[[988, 280, 188, 13, DEEP, 3], [1012, 270, 115, 10, TEAL, 2]]} />
          {[0, 1, 2, 3, 4].map((f) => {
            const y = 312 + f * 46;
            return <R key={f} d={[[1012, y, 42, 27, GLASS, 2], [1062, y, 42, 27, GLASS, 2], [1112, y, 42, 27, GLASS, 2], [1008, y + 27, 150, 5, DARK]]} />;
          })}
        </g>

        {/* Clubhouse */}
        <R d={[[1215, 458, 190, 112, WHITE, 5], [1208, 447, 204, 13, DARK, 3], [1215, 460, 190, 4, CORAL], [1232, 478, 72, 72, GLASS, 3], [1316, 478, 72, 72, GLASS, 3]]} />
        <Label x="1310" y="440" size="11" space="2" weight="700" fill={DEEP}>CLUBHOUSE</Label>

        {/* Trees */}
        {[[95, 505, 1.05], [240, 518, 0.9], [420, 514, 0.95], [702, 516, 0.92], [965, 516, 0.88], [1405, 502, 1.05]].map(([x, y, s]) => (
          <g key={x} transform={`translate(${x}, ${y}) scale(${s})`}>
            <ellipse cx="0" cy="82" rx="36" ry="8" fill={SHADOW} />
            <g className="hero-tree-sway">
              <path d="M-6 80 L-4 18 L4 18 L6 80 Z" fill="#5c4033" />
              <path d="M0 32 L-16 14 M0 26 L15 10" stroke="#5c4033" strokeWidth="4" strokeLinecap="round" />
              <circle cx="0" cy="-6" r="36" fill="url(#treeDeep)" />
              <circle cx="-22" cy="8" r="24" fill="url(#treeLight)" />
              <circle cx="22" cy="10" r="23" fill="url(#treeDeep)" />
              <circle cx="2" cy="-22" r="26" fill="url(#treeLight)" />
            </g>
          </g>
        ))}

        {/* Compound wall: left */}
        <R d={[[0, 578, 825, 64, "#eef5f5"], [0, 574, 825, 8, DEEP], [0, 636, 825, 8, "#c5d6d6"]]} />
        {[55, 205, 355, 505, 655, 805].map((x) => (
          <R key={x} d={[[x, 566, 20, 78, "#d9e7e7", 2], [x - 2, 562, 24, 7, DARK, 2], [x + 4, 588, 12, 3, CORAL]]} />
        ))}
        {[95, 245, 395, 545, 695].map((x) => (
          <g key={x}>
            <R d={[[x, 588, 90, 22, DARK, 2, 0.9]]} />
            <path d={`M${x + 15} 588v22 M${x + 35} 588v22 M${x + 55} 588v22 M${x + 75} 588v22`} stroke={TEAL} strokeWidth="2" />
          </g>
        ))}
        <R d={[35, 135, 245, 395, 545, 695].map((x) => [x, 628, 76, 17, "url(#treeDeep)", 8.5])} />

        {/* Compound wall: right */}
        <R d={[[1175, 578, 265, 64, "#eef5f5"], [1175, 574, 265, 8, DEEP], [1175, 636, 265, 8, "#c5d6d6"]]} />
        {[1175, 1300, 1415].map((x) => (
          <R key={x} d={[[x, 566, 20, 78, "#d9e7e7", 2], [x - 2, 562, 24, 7, DARK, 2]]} />
        ))}
        <R d={[[1210, 588, 75, 22, DARK, 2, 0.9], [1335, 588, 68, 22, DARK, 2, 0.9], [1215, 628, 165, 17, "url(#treeDeep)", 8.5]]} />

        {/* Sidewalk, driveway, road */}
        <R d={[[0, 644, 1440, 48, "#dce7e7"], [0, 685, 1440, 8, "#9eb4b6"]]} />
        <path d="M120 644v48 M260 644v48 M400 644v48 M540 644v48 M680 644v48 M1220 644v48 M1360 644v48" stroke="#bfd0d1" strokeWidth="1.5" />
        <polygon points="730,720 825,686 905,586 1150,586 1140,686 1175,720" fill="url(#drivewaySurface)" />
        <path d="M720 692 Q825 692 895 604 L895 612 Q830 695 720 695 Z M1175 692 Q1142 692 1146 604 L1154 604 Q1150 695 1175 695 Z" fill="#9eb4b6" />
        <line x1="928" y1="616" x2="1104" y2="616" stroke={WHITE} strokeWidth="5" strokeLinecap="round" opacity="0.88" />
        <Label x="1016" y="634" size="11" space="3" opacity="0.55">STOP</Label>
        <R d={[[0, 692, 1440, 164, "url(#roadSurface)"]]} />
        <path d="M0 697H738 M1165 697H1440" stroke="#e2ecec" strokeWidth="3" opacity="0.65" />
        <path d="M0 848H1440" stroke="#e2ecec" strokeWidth="3" opacity="0.5" />
        <path d="M0 774H1440" stroke="#fde68a" strokeWidth="4" strokeDasharray="38 28" opacity="0.82" />
        <g opacity="0.52" fill="#8ff3e4">
          <path d="M650 750 L686 750 L686 743 L706 754 L686 765 L686 758 L650 758 Z" />
          <path d="M792 732 L820 714 L815 708 L835 707 L827 725 L823 720 L796 738 Z" />
        </g>
        <R d={[[0, 856, 1440, 44, "#1b6e59"], [0, 856, 1440, 6, DEEP]]} />

        {/* Gate arch */}
        <ellipse cx="902" cy="614" rx="22" ry="6" fill={SHADOW} />
        <ellipse cx="1162" cy="614" rx="22" ry="6" fill={SHADOW} />
        <R d={[[888, 492, 28, 122, DARK, 3], [1148, 492, 28, 122, DARK, 3], [893, 505, 18, 90, DEEP], [1153, 505, 18, 90, DEEP], [874, 466, 316, 36, DARK, 6], [874, 497, 316, 5, TEAL], [886, 462, 292, 5, CORAL, 2]]} />
        <Label x="1032" y="490" size="17" space="3.5">MY SOCIETY</Label>

        {/* Guard cabin */}
        <ellipse cx="1167" cy="608" rx="42" ry="7" fill={SHADOW} />
        <R d={[[1132, 538, 70, 68, WHITE, 4], [1126, 530, 82, 12, DEEP, 3], [1132, 542, 70, 4, CORAL], [1142, 554, 50, 28, DARK, 3], [1145, 557, 44, 22, "#8ff3e4", 2, 0.42]]} />
        <circle cx="1167" cy="566" r="5" fill="#021516" />
        <path d="M1157 579 Q1167 571 1177 579" fill="#021516" />

        {/* Number plate camera */}
        <R d={[[914, 552, 7, 64, DARK, 2], [910, 548, 22, 12, DEEP, 3]]} />
        <circle cx="928" cy="554" r="3.5" fill="#8ff3e4" />
        <polygon ref={scanBeamRef} points="928,558 975,638 1045,618" fill="url(#anprBeam)" opacity="0" />

        {/* Barricade */}
        <ellipse cx="1115" cy="618" rx="18" ry="5" fill={SHADOW} />
        <R d={[[1102, 574, 26, 44, DARK, 4], [1106, 578, 18, 12, TEAL, 2]]} />
        <circle ref={barrierLedRef} cx="1115" cy="570" r="5" fill={CORAL} />
        <g transform="translate(1108, 592)">
          <rect x="-184" y="-5" width="188" height="10" rx="4" fill={WHITE} stroke={DARK} strokeWidth="1.2" />
          <R d={[-170, -130, -90, -50].map((x) => [x, -5, 18, 10, CORAL])} />
          <circle cx="-96" cy="0" r="10" fill={CORAL} stroke={WHITE} strokeWidth="2" />
          <R d={[[-101, -1.5, 10, 3, WHITE]]} />
        </g>

        {/* Street lamps */}
        {[175, 480, 1295].map((x) => (
          <g key={x}>
            <R d={[[x, 536, 5, 156, "#334347"]]} />
            <path d={`M${x + 2} 538 Q${x + 16} 528 ${x + 26} 536`} stroke="#334347" strokeWidth="4" fill="none" />
            <R d={[[x + 20, 534, 12, 5, DEEP, 2]]} />
          </g>
        ))}
      </svg>

      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-[5] h-full w-full" />

      <div className="relative z-10 flex h-full w-full items-start px-5 pt-24 sm:px-10 sm:pt-28 lg:px-14">
        <div className="max-w-lg rounded-3xl border border-white/80 bg-white/75 p-6 shadow-[0_20px_50px_rgba(2,21,22,0.09)] backdrop-blur-md sm:p-7">
          <div className="hero-copy-item inline-flex items-center gap-2 rounded-full border border-[#0b4a4d]/15 bg-[#e6fbf8] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#052a2c]">
            <span className="h-2 w-2 rounded-full bg-[#0fa3a8]" />
            SMART GATE &amp; SOCIETY LIVING
          </div>
          <h1 className="hero-copy-item mt-3.5 text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-[#021516] sm:text-5xl">
            Seamless entry for <span className="text-[#0b4a4d]">every resident</span>.
          </h1>
          <p className="hero-copy-item mt-3 text-sm leading-relaxed text-[#052a2c]/90 sm:text-base">
            From roadside arrival to smart barricade verification—manage visitors, ANPR gates, and daily community life
            in one place.
          </p>
        </div>
      </div>
    </section>
  );
}