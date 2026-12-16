import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Observer } from "gsap/Observer";
import { drawCar3D } from "./Car3D";

gsap.registerPlugin(Observer);

export default function Hero({ onScrollStateChange }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const scanBeamRef = useRef(null);
  const barrierLedRef = useRef(null);
  const hasStartedRef = useRef(false);
  const onScrollStateChangeRef = useRef(onScrollStateChange);
  onScrollStateChangeRef.current = onScrollStateChange;

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 3D car state in SVG 1440x900 viewBox coordinates
    const carState = {
      x: reduce ? 1016 : -140,
      y: reduce ? 654 : 768,
      yaw: reduce ? Math.PI / 2 : 0, // 0 = side view, PI/2 = straight rear view facing gate
      scale: reduce ? 0.88 : 1,
      wheelSpin: 0,
      brake: reduce ? 1 : 0,
      indicator: 0,
      steer: 0,
      roll: 0,
      opacity: 1,
    };

    const renderCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      // Exact xMidYMax slice mapping matching <svg viewBox="0 0 1440 900">
      const svgScale = Math.max(rect.width / 1440, rect.height / 900);
      const offsetX = (rect.width - 1440 * svgScale) / 2;
      const offsetY = rect.height - 900 * svgScale;

      ctx.save();
      ctx.globalAlpha = carState.opacity ?? 1;
      drawCar3D(ctx, {
        ...carState,
        x: offsetX + carState.x * svgScale,
        y: offsetY + carState.y * svgScale,
        scale: carState.scale * svgScale,
      });
      ctx.restore();
    };

    renderCanvas();
    window.addEventListener("resize", renderCanvas);

    let observer;

    const gCtx = gsap.context(() => {
      // Ambient daytime clouds
      gsap.to(".hero-cloud-1", {
        x: 75,
        duration: 32,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to(".hero-cloud-2", {
        x: -65,
        duration: 38,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // Subtle tree canopy breeze
      gsap.to(".hero-tree-sway", {
        rotation: 1.4,
        transformOrigin: "bottom center",
        duration: 4,
        stagger: 0.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // Hero copy entrance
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

      // Complete entire drive -> turn -> stop -> scan -> verify (barricade stays closed)
      hasStartedRef.current = false;

      const tl = gsap.timeline({
        paused: true,
        onUpdate: renderCanvas,
      });
      tl.timeScale(0.25);
      observer = Observer.create({
        target: window,
        type: "wheel,touch",
        wheelSpeed: -1,
        tolerance: 10,
        preventDefault: true,
        onUp: () => {
          if (!hasStartedRef.current) {
            hasStartedRef.current = true;
            onScrollStateChangeRef.current?.(true);
            tl.play();
          }
        },
        onDown: () => {
          if (hasStartedRef.current) {
            hasStartedRef.current = false;
            onScrollStateChangeRef.current?.(false);
            tl.reverse();
          }
        },
      });

      // 1. Drive in from the left along main road (side profile)
      tl.to(
        carState,
        {
          x: 660,
          y: 768,
          wheelSpin: 13.5,
          duration: 0.45,
          ease: "none",
        },
        0
      );

      // Blink amber turn signal as car approaches & turns into gate
      tl.to(
        carState,
        {
          indicator: 1,
          duration: 0.05,
          repeat: 7,
          yoyo: true,
          ease: "steps(1)",
        },
        0.32
      );

      // 2. Smooth C1-continuous turn into driveway with natural deceleration, front-wheel steering & subtle body roll
      const turnProxy = { t: 0 };
      const applyTurn = () => {
        const t = turnProxy.t;
        const u = 1 - t;
        // Cubic Bezier aligned with road arrows: P0(660,768) -> P1(810,768) -> P2(1016,725) -> P3(1016,654)
        carState.x = u * u * u * 660 + 3 * u * u * t * 810 + 3 * u * t * t * 1016 + t * t * t * 1016;
        carState.y = u * u * u * 768 + 3 * u * u * t * 768 + 3 * u * t * t * 725 + t * t * t * 654;
        const dx = 3 * u * u * (810 - 660) + 6 * u * t * (1016 - 810);
        const dy = 6 * u * t * (725 - 768) + 3 * t * t * (654 - 725);
        carState.yaw = t <= 0 ? 0 : t >= 1 ? Math.PI / 2 : Math.atan2(-dy, dx);
        carState.scale = 1 - 0.12 * t;
        carState.wheelSpin = 13.5 + 11.5 * t;
        // Front wheels steer into the left turn and straighten as the car aligns with the gate
        const turnEnvelope = Math.sin(t * Math.PI);
        carState.steer = 0.34 * turnEnvelope;
        // Subtle body roll leaning outward during cornering, settling to 0 at stop
        carState.roll = -0.032 * turnEnvelope;
      };

      tl.to(
        turnProxy,
        {
          t: 1,
          duration: 0.43,
          ease: "power2.out",
          onUpdate: applyTurn,
        },
        0.45
      );

      // 3. Brake lights engage smoothly as the car decelerates into the STOP line
      tl.to(
        carState,
        {
          brake: 1,
          duration: 0.04,
        },
        0.66
      );

      // 4. ANPR scan beam -> "Verified" (barricade stays closed, car stays stopped at gate)
      tl.to(
        scanBeamRef.current,
        {
          opacity: 0.72,
          scaleY: 1,
          transformOrigin: "top center",
          duration: 0.08,
          ease: "power2.out",
        },
        0.9
      )
        .to(
          barrierLedRef.current,
          {
            fill: "#0fa3a8",
            duration: 0.06,
          },
          1.02
        )
        .to(
          scanBeamRef.current,
          {
            opacity: 0,
            duration: 0.06,
          },
          1.04
        );
    }, rootRef);

    return () => {
      window.removeEventListener("resize", renderCanvas);
      observer?.kill();
      gCtx.revert();
    };
  }, []);


  return (
    <section
      id="scene-gate"
      ref={rootRef}
      className="relative h-screen min-h-[640px] w-full overflow-hidden bg-[#d7f1f4] font-['Bricolage_Grotesque',system-ui,sans-serif]"
    >
      {/* Full-screen Daytime Society & Road Illustration */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full select-none"
        role="img"
        aria-label="Daytime view of My Society residential complex with a 3D car driving on one scroll, turning into the gate, and stopping at the barricade"
      >
        <defs>
          <linearGradient id="daySky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94d5f2" />
            <stop offset="52%" stopColor="#d4f0f4" />
            <stop offset="100%" stopColor="#effaf9" />
          </linearGradient>

          <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fffef5" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#fef3c7" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#fef3c7" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="towerFacade" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#edf4f4" />
            <stop offset="100%" stopColor="#d7e6e7" />
          </linearGradient>

          <linearGradient id="towerSide" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#bfd5d7" />
            <stop offset="100%" stopColor="#9ab9bc" />
          </linearGradient>

          <linearGradient id="tealGlass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9bf5e8" stopOpacity="0.9" />
            <stop offset="42%" stopColor="#149ea3" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#073b3e" stopOpacity="0.98" />
          </linearGradient>

          <radialGradient id="treeLight" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#48b899" />
            <stop offset="60%" stopColor="#1f7d64" />
            <stop offset="100%" stopColor="#114b3c" />
          </radialGradient>

          <radialGradient id="treeDeep" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#359c7f" />
            <stop offset="70%" stopColor="#186551" />
            <stop offset="100%" stopColor="#0d3d30" />
          </radialGradient>

          <linearGradient id="roadSurface" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#364448" />
            <stop offset="30%" stopColor="#2a363a" />
            <stop offset="100%" stopColor="#1b2427" />
          </linearGradient>

          <linearGradient id="drivewaySurface" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0%" stopColor="#425257" />
            <stop offset="100%" stopColor="#2a363a" />
          </linearGradient>

          <radialGradient id="softShadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#021516" stopOpacity="0.48" />
            <stop offset="70%" stopColor="#021516" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#021516" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="anprBeam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8ff3e4" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#0fa3a8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* ================= SKY & ATMOSPHERE ================= */}
        <rect width="1440" height="900" fill="url(#daySky)" />
        <circle cx="1240" cy="140" r="165" fill="url(#sunGlow)" />
        <circle cx="1240" cy="140" r="32" fill="#fffdf2" opacity="0.94" />

        <g className="hero-cloud-1" opacity="0.86">
          <path
            d="M110 148 h160 a26 26 0 0 0 -10 -48 a38 38 0 0 0 -72 -12 a32 32 0 0 0 -62 18 a22 22 0 0 0 -16 42 z"
            fill="#ffffff"
          />
        </g>
        <g className="hero-cloud-2" opacity="0.78">
          <path
            d="M840 112 h170 a28 28 0 0 0 -12 -50 a42 42 0 0 0 -78 -14 a34 34 0 0 0 -62 20 a24 24 0 0 0 -18 44 z"
            fill="#ffffff"
          />
        </g>

        <g opacity="0.32" fill="#9bc2c6">
          <path d="M0 545 Q180 512 360 540 T720 532 T1100 518 T1440 542 L1440 600 L0 600 Z" />
          <rect x="42" y="482" width="44" height="75" rx="2" />
          <rect x="96" y="462" width="38" height="95" rx="2" />
          <rect x="1315" y="458" width="46" height="98" rx="2" />
          <rect x="1370" y="486" width="38" height="70" rx="2" />
        </g>

        {/* ================= SOCIETY LANDSCAPE BASE ================= */}
        <rect x="0" y="542" width="1440" height="148" fill="#d9eee8" />
        <rect x="0" y="554" width="1440" height="120" fill="#59ab85" opacity="0.22" />

        {/* ================= RESIDENTIAL TOWERS ================= */}
        <g id="tower-a" transform="translate(587, 570) scale(0.81) translate(-587, -570)">
          <rect x="505" y="255" width="165" height="315" rx="4" fill="url(#towerFacade)" />
          <polygon points="670,255 702,275 702,570 670,570" fill="url(#towerSide)" />
          <rect x="500" y="244" width="175" height="13" rx="3" fill="#0b4a4d" />
          <rect x="525" y="232" width="108" height="12" rx="2" fill="#052a2c" />
          <rect x="538" y="226" width="36" height="6" fill="#0fa3a8" />
          <rect x="516" y="257" width="8" height="313" fill="#0b4a4d" />
          <rect x="650" y="257" width="8" height="313" fill="#0b4a4d" />
          {[0, 1, 2, 3, 4, 5].map((floor) => {
            const fy = 278 + floor * 44;
            return (
              <g key={floor}>
                <rect x="532" y={fy - 2} width="50" height="31" rx="2" fill="#052a2c" opacity="0.25" />
                <rect x="534" y={fy} width="46" height="27" rx="2" fill="url(#tealGlass)" />
                <line x1="557" y1={fy} x2="557" y2={fy + 27} stroke="#052a2c" strokeWidth="2" />
                <rect x="592" y={fy - 2} width="50" height="31" rx="2" fill="#052a2c" opacity="0.25" />
                <rect x="594" y={fy} width="46" height="27" rx="2" fill="url(#tealGlass)" />
                <line x1="617" y1={fy} x2="617" y2={fy + 27} stroke="#052a2c" strokeWidth="2" />
                <rect x="528" y={fy + 28} width="116" height="5" fill="#052a2c" />
                <rect x="530" y={fy + 18} width="112" height="10" fill="#8ff3e4" opacity="0.3" />
                <line x1="530" y1={fy + 18} x2="642" y2={fy + 18} stroke="#0fa3a8" strokeWidth="1.5" />
              </g>
            );
          })}
        </g>

        <g id="tower-b" transform="translate(820, 570) scale(0.71) translate(-820, -570)">
          <rect x="720" y="168" width="200" height="402" rx="4" fill="url(#towerFacade)" />
          <polygon points="920,168 960,192 960,570 920,570" fill="url(#towerSide)" />
          <rect x="713" y="154" width="214" height="16" rx="3" fill="#052a2c" />
          <rect x="742" y="136" width="155" height="18" rx="3" fill="#0b4a4d" />
          <rect x="758" y="142" width="122" height="4" rx="2" fill="#8ff3e4" />
          <rect x="720" y="170" width="200" height="5" fill="#ff7a59" />
          <rect x="732" y="175" width="9" height="395" fill="#0b4a4d" />
          <rect x="815" y="175" width="9" height="395" fill="#0fa3a8" opacity="0.7" />
          <rect x="898" y="175" width="9" height="395" fill="#0b4a4d" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((floor) => {
            const fy = 192 + floor * 43;
            return (
              <g key={floor}>
                <rect x="748" y={fy - 2} width="58" height="30" rx="2" fill="#052a2c" opacity="0.22" />
                <rect x="750" y={fy} width="54" height="26" rx="2" fill="url(#tealGlass)" />
                <rect x="832" y={fy - 2} width="58" height="30" rx="2" fill="#052a2c" opacity="0.22" />
                <rect x="834" y={fy} width="54" height="26" rx="2" fill="url(#tealGlass)" />
                <polygon
                  points={`${754},${fy + 24} ${768},${fy + 2} ${778},${fy + 2} ${764},${fy + 24}`}
                  fill="#ffffff"
                  opacity="0.24"
                />
                <polygon
                  points={`${838},${fy + 24} ${852},${fy + 2} ${862},${fy + 2} ${848},${fy + 24}`}
                  fill="#ffffff"
                  opacity="0.24"
                />
                <rect x="745" y={fy + 27} width="148" height="5" fill="#052a2c" />
                <rect x="747" y={fy + 18} width="144" height="9" fill="#8ff3e4" opacity="0.28" />
                <line x1="747" y1={fy + 18} x2="891" y2={fy + 18} stroke="#0fa3a8" strokeWidth="1.5" />
              </g>
            );
          })}
          {[0, 1, 2, 3, 4, 5, 6].map((floor) => (
            <rect
              key={floor}
              x="930"
              y={210 + floor * 44}
              width="19"
              height="22"
              rx="2"
              fill="#0b4a4d"
              opacity="0.65"
            />
          ))}
        </g>

        <g id="tower-c" transform="translate(1082, 570) scale(0.87) translate(-1082, -570)">
          <rect x="995" y="292" width="175" height="278" rx="4" fill="url(#towerFacade)" />
          <polygon points="1170,292 1202,312 1202,570 1170,570" fill="url(#towerSide)" />
          <rect x="988" y="280" width="188" height="13" rx="3" fill="#0b4a4d" />
          <rect x="1012" y="270" width="115" height="10" rx="2" fill="#0fa3a8" />
          {[0, 1, 2, 3, 4].map((floor) => {
            const fy = 312 + floor * 46;
            return (
              <g key={floor}>
                <rect x="1012" y={fy} width="42" height="27" rx="2" fill="url(#tealGlass)" />
                <rect x="1062" y={fy} width="42" height="27" rx="2" fill="url(#tealGlass)" />
                <rect x="1112" y={fy} width="42" height="27" rx="2" fill="url(#tealGlass)" />
                <rect x="1008" y={fy + 27} width="150" height="5" fill="#052a2c" />
              </g>
            );
          })}
        </g>

        <g id="clubhouse">
          <rect x="1215" y="458" width="190" height="112" rx="5" fill="#ffffff" />
          <rect x="1208" y="447" width="204" height="13" rx="3" fill="#052a2c" />
          <rect x="1215" y="460" width="190" height="4" fill="#ff7a59" />
          <rect x="1232" y="478" width="72" height="72" rx="3" fill="url(#tealGlass)" />
          <rect x="1316" y="478" width="72" height="72" rx="3" fill="url(#tealGlass)" />
          <text
            x="1310"
            y="440"
            textAnchor="middle"
            fill="#0b4a4d"
            fontSize="11"
            fontWeight="700"
            letterSpacing="2"
          >
            CLUBHOUSE
          </text>
        </g>

        {/* ================= TREES ================= */}
        {[
          { x: 95, y: 505, s: 1.05 },
          { x: 240, y: 518, s: 0.9 },
          { x: 420, y: 514, s: 0.95 },
          { x: 702, y: 516, s: 0.92 },
          { x: 965, y: 516, s: 0.88 },
          { x: 1405, y: 502, s: 1.05 },
        ].map((t, idx) => (
          <g key={idx} transform={`translate(${t.x}, ${t.y}) scale(${t.s})`}>
            <ellipse cx="0" cy="82" rx="36" ry="8" fill="url(#softShadow)" />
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

        {/* ================= COMPOUND WALL ================= */}
        <g id="compound-wall-left">
          <rect x="0" y="578" width="825" height="64" fill="#eef5f5" />
          <rect x="0" y="574" width="825" height="8" fill="#0b4a4d" />
          <rect x="0" y="636" width="825" height="8" fill="#c5d6d6" />
          {[55, 205, 355, 505, 655, 805].map((px) => (
            <g key={px}>
              <rect x={px} y="566" width="20" height="78" rx="2" fill="#d9e7e7" />
              <rect x={px - 2} y="562" width="24" height="7" rx="2" fill="#052a2c" />
              <rect x={px + 4} y="588" width="12" height="3" fill="#ff7a59" />
            </g>
          ))}
          {[95, 245, 395, 545, 695].map((gx) => (
            <g key={gx}>
              <rect x={gx} y="588" width="90" height="22" rx="2" fill="#052a2c" opacity="0.9" />
              <line x1={gx + 15} y1="588" x2={gx + 15} y2="610" stroke="#0fa3a8" strokeWidth="2" />
              <line x1={gx + 35} y1="588" x2={gx + 35} y2="610" stroke="#0fa3a8" strokeWidth="2" />
              <line x1={gx + 55} y1="588" x2={gx + 55} y2="610" stroke="#0fa3a8" strokeWidth="2" />
              <line x1={gx + 75} y1="588" x2={gx + 75} y2="610" stroke="#0fa3a8" strokeWidth="2" />
            </g>
          ))}
          {[35, 135, 245, 395, 545, 695].map((hx) => (
            <rect key={hx} x={hx} y="628" width="76" height="17" rx="8.5" fill="url(#treeDeep)" />
          ))}
        </g>

        <g id="compound-wall-right">
          <rect x="1175" y="578" width="265" height="64" fill="#eef5f5" />
          <rect x="1175" y="574" width="265" height="8" fill="#0b4a4d" />
          <rect x="1175" y="636" width="265" height="8" fill="#c5d6d6" />
          {[1175, 1300, 1415].map((px) => (
            <g key={px}>
              <rect x={px} y="566" width="20" height="78" rx="2" fill="#d9e7e7" />
              <rect x={px - 2} y="562" width="24" height="7" rx="2" fill="#052a2c" />
            </g>
          ))}
          <rect x="1210" y="588" width="75" height="22" rx="2" fill="#052a2c" opacity="0.9" />
          <rect x="1335" y="588" width="68" height="22" rx="2" fill="#052a2c" opacity="0.9" />
          <rect x="1215" y="628" width="165" height="17" rx="8.5" fill="url(#treeDeep)" />
        </g>

        {/* ================= SIDEWALK, DRIVEWAY & MAIN ROAD ================= */}
        <rect x="0" y="644" width="1440" height="48" fill="#dce7e7" />
        <rect x="0" y="685" width="1440" height="8" fill="#9eb4b6" />
        {[120, 260, 400, 540, 680, 1220, 1360].map((jx) => (
          <line key={jx} x1={jx} y1="644" x2={jx} y2="692" stroke="#bfd0d1" strokeWidth="1.5" />
        ))}

        {/* Driveway Apron */}
        <polygon
          points="730,720 825,686 905,586 1150,586 1140,686 1175,720"
          fill="url(#drivewaySurface)"
        />
        <path d="M720 692 Q825 692 895 604 L895 612 Q830 695 720 695 Z" fill="#9eb4b6" />
        <path d="M1175 692 Q1142 692 1146 604 L1154 604 Q1150 695 1175 695 Z" fill="#9eb4b6" />

        {/* STOP Line */}
        <line
          x1="928"
          y1="616"
          x2="1104"
          y2="616"
          stroke="#ffffff"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.88"
        />
        <text
          x="1016"
          y="634"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="11"
          fontWeight="800"
          letterSpacing="3"
          opacity="0.55"
        >
          STOP
        </text>

        {/* Main Road */}
        <rect x="0" y="692" width="1440" height="164" fill="url(#roadSurface)" />
        <line x1="0" y1="697" x2="738" y2="697" stroke="#e2ecec" strokeWidth="3" opacity="0.65" />
        <line x1="1165" y1="697" x2="1440" y2="697" stroke="#e2ecec" strokeWidth="3" opacity="0.65" />
        <line x1="0" y1="848" x2="1440" y2="848" stroke="#e2ecec" strokeWidth="3" opacity="0.5" />
        <line
          x1="0"
          y1="774"
          x2="1440"
          y2="774"
          stroke="#fde68a"
          strokeWidth="4"
          strokeDasharray="38 28"
          opacity="0.82"
        />

        {/* Turn-In Arrows */}
        <g opacity="0.52" fill="#8ff3e4">
          <path d="M650 750 L686 750 L686 743 L706 754 L686 765 L686 758 L650 758 Z" />
          <path d="M792 732 L820 714 L815 708 L835 707 L827 725 L823 720 L796 738 Z" />
        </g>

        <rect x="0" y="856" width="1440" height="44" fill="#1b6e59" />
        <rect x="0" y="856" width="1440" height="6" fill="#0b4a4d" />

        {/* ================= GATE ARCH, GUARD CABIN & ANPR ================= */}
        <g id="society-gate-arch">
          <ellipse cx="902" cy="614" rx="22" ry="6" fill="url(#softShadow)" />
          <ellipse cx="1162" cy="614" rx="22" ry="6" fill="url(#softShadow)" />
          <rect x="888" y="492" width="28" height="122" rx="3" fill="#052a2c" />
          <rect x="1148" y="492" width="28" height="122" rx="3" fill="#052a2c" />
          <rect x="893" y="505" width="18" height="90" fill="#0b4a4d" />
          <rect x="1153" y="505" width="18" height="90" fill="#0b4a4d" />
          <rect x="874" y="466" width="316" height="36" rx="6" fill="#052a2c" />
          <rect x="874" y="497" width="316" height="5" fill="#0fa3a8" />
          <rect x="886" y="462" width="292" height="5" rx="2" fill="#ff7a59" />
          <text
            x="1032"
            y="490"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="17"
            fontWeight="800"
            letterSpacing="3.5"
          >
            MY SOCIETY
          </text>
        </g>

        <g id="guard-cabin">
          <ellipse cx="1167" cy="608" rx="42" ry="7" fill="url(#softShadow)" />
          <rect x="1132" y="538" width="70" height="68" rx="4" fill="#ffffff" />
          <rect x="1126" y="530" width="82" height="12" rx="3" fill="#0b4a4d" />
          <rect x="1132" y="542" width="70" height="4" fill="#ff7a59" />
          <rect x="1142" y="554" width="50" height="28" rx="3" fill="#052a2c" />
          <rect x="1145" y="557" width="44" height="22" rx="2" fill="#8ff3e4" opacity="0.42" />
          <circle cx="1167" cy="566" r="5" fill="#021516" />
          <path d="M1157 579 Q1167 571 1177 579" fill="#021516" />
        </g>

        <g id="anpr-pole">
          <rect x="914" y="552" width="7" height="64" rx="2" fill="#052a2c" />
          <rect x="910" y="548" width="22" height="12" rx="3" fill="#0b4a4d" />
          <circle cx="928" cy="554" r="3.5" fill="#8ff3e4" />
          <polygon
            ref={scanBeamRef}
            points="928,558 975,638 1045,618"
            fill="url(#anprBeam)"
            opacity="0"
          />
        </g>

        {/* ================= SOCIETY BARRICADE ================= */}
        <g id="society-barricade">
          <ellipse cx="1115" cy="618" rx="18" ry="5" fill="url(#softShadow)" />
          <rect x="1102" y="574" width="26" height="44" rx="4" fill="#052a2c" />
          <rect x="1106" y="578" width="18" height="12" rx="2" fill="#0fa3a8" />
          <circle ref={barrierLedRef} cx="1115" cy="570" r="5" fill="#ff7a59" />
          <g transform="translate(1108, 592)">
            <rect
              x="-184"
              y="-5"
              width="188"
              height="10"
              rx="4"
              fill="#ffffff"
              stroke="#052a2c"
              strokeWidth="1.2"
            />
            <rect x="-170" y="-5" width="18" height="10" fill="#ff7a59" />
            <rect x="-130" y="-5" width="18" height="10" fill="#ff7a59" />
            <rect x="-90" y="-5" width="18" height="10" fill="#ff7a59" />
            <rect x="-50" y="-5" width="18" height="10" fill="#ff7a59" />
            <circle cx="-96" cy="0" r="10" fill="#ff7a59" stroke="#ffffff" strokeWidth="2" />
            <rect x="-101" y="-1.5" width="10" height="3" fill="#ffffff" />
          </g>
        </g>

        {[175, 480, 1295].map((lx) => (
          <g key={lx}>
            <rect x={lx} y="536" width="5" height="156" fill="#334347" />
            <path d={`M${lx + 2} 538 Q${lx + 16} 528 ${lx + 26} 536`} stroke="#334347" strokeWidth="4" fill="none" />
            <rect x={lx + 20} y="534" width="12" height="5" rx="2" fill="#0b4a4d" />
          </g>
        ))}
      </svg>

      {/* ================= 3D CAR CANVAS OVERLAY ================= */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
      />

      {/* ================= HERO CONTENT OVERLAY ================= */}
      <div className="relative z-10 flex h-full w-full items-start px-5 pt-24 sm:px-10 sm:pt-28 lg:px-14">
        <div className="max-w-lg rounded-3xl border border-white/80 bg-white/75 p-6 shadow-[0_20px_50px_rgba(2,21,22,0.09)] backdrop-blur-md sm:p-7">
          <div className="hero-copy-item inline-flex items-center gap-2 rounded-full border border-[#0b4a4d]/15 bg-[#e6fbf8] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#052a2c]">
            <span className="h-2 w-2 rounded-full bg-[#0fa3a8]" />
            SMART GATE &amp; SOCIETY LIVING
          </div>

          <h1 className="hero-copy-item mt-3.5 text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-[#021516] sm:text-5xl">
            Seamless entry for{" "}
            <span className="text-[#0b4a4d]">every resident</span>.
          </h1>

          <p className="hero-copy-item mt-3 text-sm leading-relaxed text-[#052a2c]/90 sm:text-base">
            From roadside arrival to smart barricade verification—manage visitors,
            ANPR gates, and daily community life in one place.
          </p>
        </div>
      </div>
    </section>
  );
}
