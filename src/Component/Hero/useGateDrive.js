import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Observer } from "gsap/Observer";
import { drawCar3D, loadCar3D, projectCarPlate } from "../3DModels/Car3D";
import { drawBike3D } from "../3DModels/Bike3D";
import { drawCarDriver3D } from "../3DModels/CarDriver3D";
import { drawDeliveryDriver3D } from "../3DModels/DeliveryDriver3D";
import { createWalk } from "../3DModels/driverGait";
import { drawGuard3D } from "../3DModels/Guard3D";
import { drawSociety3D, drawSocietyGateForeground3D } from "../3DModels/Society3D";
import { driveState, enterSocietyState, driveBikeState, enterSocietyBikeState, exitServiceBikeState } from "./driveMotion";

gsap.registerPlugin(Observer);

const CAMERA_DETECTION_FOCUS = { x: 1075, y: 572 };

export function useGateDrive({
    rootRef,
    sceneRef,
    copyRef,
    canvasRef,
    previewRef,
    previewCanvasRef,
    logCardRef,
    computerRef,
    mobileRef,
    mobileCanvasRef,
    residentHomeRef,
    onScrollStateChange,
    onFirstDriveComplete,
    onChapterEnd,
    onChapterPrev,
    selectedRole = "resident",
    introDone = true,
    navUnlockTrigger = 0,
    customizationJumpTrigger = 0,
    restartTrigger = 0,
}) {
    const onChangeRef = useRef(onScrollStateChange);
    onChangeRef.current = onScrollStateChange;
    const onFirstDriveCompleteRef = useRef(onFirstDriveComplete);
    onFirstDriveCompleteRef.current = onFirstDriveComplete;
    const onChapterEndRef = useRef(onChapterEnd);
    onChapterEndRef.current = onChapterEnd;
    const onChapterPrevRef = useRef(onChapterPrev);
    onChapterPrevRef.current = onChapterPrev;
    const roleRef = useRef(selectedRole);
    roleRef.current = selectedRole;
    const introDoneRef = useRef(introDone);
    introDoneRef.current = introDone;
    const restartRef = useRef(null);
    const fastCompleteRef = useRef(null);

    const getTotalStages = (role) => (role === "resident" ? 3 : 4);
    const [atGate, setAtGate] = useState(false);
    const [atComputer, setAtComputer] = useState(false);
    const [logAdded, setLogAdded] = useState(false);
    const [previewState, setPreviewState] = useState({
        active: false,
        phase: "idle",
        scanProgress: 0,
    });
    const [mobileState, setMobileState] = useState({
        active: false,
        step: "home",
        scanProgress: 0,
    });
    const [residentNotified, setResidentNotified] = useState(false);
    const [homeScrollReady, setHomeScrollReady] = useState(false);
    const [heroStage, setHeroStage] = useState(0);
    const [heroComplete, setHeroComplete] = useState(false);
    const [scrollProgress, setScrollProgress] = useState(0);
    const [scrolledPastHero, setScrolledPastHero] = useState(false);

    // Keep page scroll locked while in Hero until all animations for the selected role complete.
    // Runs only after introDone so it never fights LandingPage's own scroll lock.
    useEffect(() => {
        if (!introDone || heroComplete || scrolledPastHero) return;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce) return;

        const prevHtmlOverflow = document.documentElement.style.overflow;
        const prevBodyOverflow = document.body.style.overflow;
        const prevBodyOverscroll = document.body.style.overscrollBehavior;
        document.documentElement.style.overflow = "hidden";
        document.body.style.overflow = "hidden";
        document.body.style.overscrollBehavior = "none";

        return () => {
            document.documentElement.style.overflow = prevHtmlOverflow;
            document.body.style.overflow = prevBodyOverflow;
            document.body.style.overscrollBehavior = prevBodyOverscroll;
        };
    }, [introDone, heroComplete, scrolledPastHero]);

    // Allow explicit top-navbar jumps (e.g. clicking "Community") to temporarily release Hero scroll lock
    useEffect(() => {
        if (navUnlockTrigger > 0) {
            setScrolledPastHero(true);
        }
    }, [navUnlockTrigger]);

    // Fast-complete Hero animations when jumping directly to Customization
    useEffect(() => {
        if (customizationJumpTrigger > 0) {
            fastCompleteRef.current?.();
        }
    }, [customizationJumpTrigger]);

    // Restart Hero animation from the beginning when clicking the logo or "Smart Gate"
    useEffect(() => {
        if (restartTrigger > 0) {
            restartRef.current?.("resident");
        }
    }, [restartTrigger]);

    useEffect(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!ctx) return;

        const getDriveState = (u) =>
            roleRef.current === "service-partner" ? driveBikeState(u) : driveState(u);
        const getEnterSocietyState = (p) =>
            roleRef.current === "service-partner" ? enterSocietyBikeState(p) : enterSocietyState(p);

        // Vehicle, delivery/visitor driver, 3D guard & 3D society state in the 1440x900 coordinates
        const carState = { ...getDriveState(reduce ? 1 : 0), indicator: 0, driver: true, doorOpen: 0, bagOpen: 0, parcelInBag: false };
        const driverState = {
            x: 995,
            y: 664,
            yaw: Math.PI * 0.5,
            scale: 0.88,
            walkPhase: 0,
            walkBlend: 0,
            opacity: 0,
            reachBag: 0,
            carryParcel: 0,
            giveParcel: 0,
            crouch: 0,
            closeDoor: 0,
            greet: 0,
        };
        const guardState = {
            x: 1136,
            y: 612,
            yaw: Math.PI,
            scale: 0.92,
            walkPhase: 0,
            walkBlend: 1,
            opacity: 0,
            photo: 0,
            phoneFlash: true,
            carryParcel: 0,
            receiveParcel: 0,
        };
        const societyState = {
            guardInsideOpacity: 1,
            guardInsideX: 0,
            guardInsideParcel: false,
            scanOpacity: 0,
            scanScale: 0.35,
            barrierVerified: false,
            barrierOpen: 0,
        };
        const previewAnim = { t: 0 };
        const mobileAnim = { t: 0 };

        let cachedMetrics = { vw: 1440, vh: 900, s: 1, worldW: 1440, worldH: 900 };
        let cachedZoomLevels = { carZoom: 1.26, cameraZoom: 2.15, isMobile: false, isTablet: false };
        let cachedCanvasCssW = 0;
        let cachedCanvasCssH = 0;
        let cachedCanvasDpr = 1;

        const computeWorldMetrics = () => {
            const root = rootRef.current;
            const vw = root?.clientWidth || window.innerWidth;
            const vh = root?.clientHeight || window.innerHeight;
            const s = Math.max(vw / 1440, vh / 900);
            const worldW = Math.ceil(1440 * s);
            const worldH = Math.ceil(900 * s);
            return { vw, vh, s, worldW, worldH };
        };

        const computeZoomLevels = (vw) => {
            const isMobile = vw < 640;
            const isTablet = vw >= 640 && vw < 1024;
            return {
                carZoom: isMobile ? 1.32 : isTablet ? 1.25 : 1.26,
                cameraZoom: isMobile ? 1.75 : isTablet ? 1.85 : 2.15,
                isMobile,
                isTablet,
            };
        };

        const getEffectiveCanvasDpr = (wCss, hCss) => {
            const baseDpr = Math.min(window.devicePixelRatio || 1, 2);
            const { cameraZoom } = cachedZoomLevels;
            // Match the backing store to CSS zoom so the car and plate stay razor sharp when zoomed in
            const desiredDpr = Math.min(baseDpr * cameraZoom, 3);
            const maxDim = 4096;
            const dimCapDpr = Math.min(maxDim / wCss, maxDim / hCss);
            return Math.max(1, Math.min(desiredDpr, dimCapDpr));
        };

        const syncSceneSize = () => {
            const scene = sceneRef.current;
            cachedMetrics = computeWorldMetrics();
            cachedZoomLevels = computeZoomLevels(cachedMetrics.vw);
            if (scene) {
                scene.style.width = `${cachedMetrics.worldW}px`;
                scene.style.height = `${cachedMetrics.worldH}px`;
            }
            const wCss = canvas.clientWidth || cachedMetrics.worldW;
            const hCss = canvas.clientHeight || cachedMetrics.worldH;
            if (wCss && hCss) {
                const dpr = getEffectiveCanvasDpr(wCss, hCss);
                const w = Math.round(wCss * dpr);
                const h = Math.round(hCss * dpr);
                cachedCanvasCssW = wCss;
                cachedCanvasCssH = hCss;
                cachedCanvasDpr = dpr;
                if (canvas.width !== w || canvas.height !== h) {
                    canvas.width = w;
                    canvas.height = h;
                }
            }
        };

        const getWorldMetrics = () => cachedMetrics;
        const getZoomLevels = () => cachedZoomLevels;

        const drawVehicle3D = (targetCtx, state) =>
            roleRef.current === "service-partner"
                ? drawBike3D(targetCtx, { plateNumber: "MH 12 AZ 2048", ...state })
                : drawCar3D(targetCtx, state);

        const renderCanvas = () => {
            const wCss = cachedCanvasCssW;
            const hCss = cachedCanvasCssH;
            if (!wCss || !hCss) return;
            const dpr = cachedCanvasDpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, wCss, hCss);

            const drawGuardInWorld = (targetCtx) => {
                if (guardState.opacity <= 0.01) return;
                drawGuard3D(targetCtx, {
                    ...guardState,
                    scanTarget:
                        roleRef.current === "service-partner"
                            ? null
                            : { x: carState.x, y: carState.y - 32 },
                });
            };

            const carPastGate = carState.y < 620;
            drawSociety3D(
                ctx,
                wCss,
                hCss,
                societyState,
                carPastGate ? null : drawGuardInWorld
            );

            // Same xMidYMax slice mapping as the SVG
            const s = Math.max(wCss / 1440, hCss / 900);
            const cx = (wCss - 1440 * s) / 2 + carState.x * s;
            const cy = hCss - 900 * s + carState.y * s;

            const drawCar = () => {
                const alpha = carState.opacity ?? 1;
                if (alpha <= 0.01) return;
                ctx.save();
                ctx.globalAlpha = alpha;
                // nose dips under braking (strongest in side view)
                ctx.translate(cx, cy);
                ctx.rotate((carState.dive || 0) * Math.cos(carState.yaw));
                ctx.translate(-cx, -cy);
                drawVehicle3D(ctx, { ...carState, x: cx, y: cy, scale: carState.scale * s });
                ctx.restore();
            };

            const drawGuard = () => {
                if (guardState.opacity <= 0.01) return;
                const gx = (wCss - 1440 * s) / 2 + guardState.x * s;
                const gy = hCss - 900 * s + guardState.y * s;
                // Car front number plate in canvas coordinates
                const plateX = (wCss - 1440 * s) / 2 + carState.x * s;
                const plateY = hCss - 900 * s + (carState.y - 32) * s;
                drawGuard3D(ctx, {
                    ...guardState,
                    x: gx,
                    y: gy,
                    scale: guardState.scale * s,
                    scanTarget:
                        roleRef.current === "service-partner"
                            ? null
                            : { x: plateX, y: plateY },
                });
            };

            const drawDriver = () => {
                if (driverState.opacity <= 0.01) return;
                const dx = (wCss - 1440 * s) / 2 + driverState.x * s;
                const dy = hCss - 900 * s + driverState.y * s;
                const drawFn = roleRef.current === "visitor" ? drawCarDriver3D : drawDeliveryDriver3D;
                drawFn(ctx, {
                    ...driverState,
                    x: dx,
                    y: dy,
                    scale: driverState.scale * s,
                });
            };

            if (!carPastGate) {
                if (driverState.opacity > 0.01 && driverState.y < carState.y) {
                    drawDriver();
                    drawCar();
                } else {
                    drawCar();
                    drawDriver();
                }
            } else {
                const actors = [
                    { y: carState.y, draw: drawCar },
                    { y: guardState.y, draw: drawGuard },
                    { y: driverState.y, draw: drawDriver },
                ].sort((a, b) => a.y - b.y);
                actors.forEach((a) => a.draw());
                drawSocietyGateForeground3D(ctx, wCss, hCss, societyState);
            }
        };

        const renderPreviewCanvas = () => {
            const pCanvas = previewCanvasRef.current;
            const pCtx = pCanvas?.getContext("2d");
            if (!pCanvas || !pCtx) return;
            const rect = pCanvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;

            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = Math.round(rect.width * dpr);
            const h = Math.round(rect.height * dpr);
            if (pCanvas.width !== w || pCanvas.height !== h) {
                pCanvas.width = w;
                pCanvas.height = h;
            }
            pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const t = previewAnim.t;
            const smooth = (a, b, v) => {
                const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
                return k * k * (3 - 2 * k);
            };

            const isBike = roleRef.current === "service-partner";

            // Phase 1 (0..0.42): show full vehicle (front view facing gate camera); Phase 2 (0.42..0.85): zoom onto front plate
            const plateZoom = smooth(0.42, 0.78, t);
            const carApproach = smooth(0, 0.36, t);
            const baseScale = isBike
                ? (rect.width / 360) * (1.55 + 0.2 * carApproach + 3.15 * plateZoom)
                : (rect.width / 360) * (1.28 + 0.16 * carApproach + 2.38 * plateZoom);
            const carX = rect.width * 0.5;
            const bikeTargetY = rect.height * 0.58 + 0.287 * 96 * baseScale;
            const carY = isBike
                ? rect.height * 0.65 + (bikeTargetY - rect.height * 0.65) * plateZoom
                : rect.height * (0.63 - 0.19 * plateZoom);
            const yaw = -Math.PI / 2;

            // Draw gate road, STOP line, curbs, and nearby surroundings scaled with the camera zoom
            const envScale = 1 + 1.45 * plateZoom;
            pCtx.save();
            pCtx.translate(carX, carY);
            pCtx.scale(envScale, envScale);
            pCtx.translate(-carX, -rect.height * 0.63);

            // Sky / distant backdrop
            const skyGrad = pCtx.createLinearGradient(0, 0, 0, rect.height * 0.42);
            skyGrad.addColorStop(0, "#07282c");
            skyGrad.addColorStop(1, "#0f4247");
            pCtx.fillStyle = skyGrad;
            pCtx.fillRect(-rect.width, -rect.height, rect.width * 3, rect.height * 1.42);

            // Compound wall & distant greenery behind gate
            pCtx.fillStyle = "#123b3c";
            pCtx.fillRect(-rect.width, rect.height * 0.3, rect.width * 3, rect.height * 0.14);
            pCtx.fillStyle = "#195e4c";
            for (const [tx, ty, tr] of [
                [rect.width * 0.1, rect.height * 0.27, 26],
                [rect.width * 0.17, rect.height * 0.29, 20],
                [rect.width * 0.84, rect.height * 0.28, 24],
                [rect.width * 0.91, rect.height * 0.26, 28],
            ]) {
                pCtx.beginPath();
                pCtx.arc(tx, ty, tr, 0, Math.PI * 2);
                pCtx.fill();
            }

            // Grass / sidewalk verge on left & right
            pCtx.fillStyle = "#16443d";
            pCtx.fillRect(-rect.width, rect.height * 0.42, rect.width * 3, rect.height * 0.65);

            // Main asphalt driveway + foreground road
            const roadGrad = pCtx.createLinearGradient(0, rect.height * 0.4, 0, rect.height);
            roadGrad.addColorStop(0, "#38474b");
            roadGrad.addColorStop(0.45, "#263236");
            roadGrad.addColorStop(1, "#182124");
            pCtx.fillStyle = roadGrad;
            pCtx.beginPath();
            pCtx.moveTo(rect.width * 0.22, rect.height * 0.41);
            pCtx.lineTo(rect.width * 0.78, rect.height * 0.41);
            pCtx.lineTo(rect.width * 1.15, rect.height * 1.15);
            pCtx.lineTo(-rect.width * 0.15, rect.height * 1.15);
            pCtx.closePath();
            pCtx.fill();

            // Sidewalk curbs flanking driveway
            pCtx.strokeStyle = "#8aa5a8";
            pCtx.lineWidth = 4;
            pCtx.beginPath();
            pCtx.moveTo(rect.width * 0.22, rect.height * 0.41);
            pCtx.lineTo(-rect.width * 0.08, rect.height * 1.05);
            pCtx.moveTo(rect.width * 0.78, rect.height * 0.41);
            pCtx.lineTo(rect.width * 1.08, rect.height * 1.05);
            pCtx.stroke();

            // Foreground road markings (dashed yellow center line + white edge)
            pCtx.strokeStyle = "rgba(253, 230, 138, 0.55)";
            pCtx.lineWidth = 3;
            pCtx.setLineDash([18, 14]);
            pCtx.beginPath();
            pCtx.moveTo(rect.width * 0.02, rect.height * 0.9);
            pCtx.lineTo(rect.width * 0.98, rect.height * 0.9);
            pCtx.stroke();
            pCtx.setLineDash([]);

            // White STOP line across driveway in front of the car
            pCtx.strokeStyle = "rgba(255, 255, 255, 0.82)";
            pCtx.lineWidth = 4;
            pCtx.beginPath();
            pCtx.moveTo(rect.width * 0.18, rect.height * 0.77);
            pCtx.lineTo(rect.width * 0.82, rect.height * 0.77);
            pCtx.stroke();

            pCtx.fillStyle = "rgba(255, 255, 255, 0.45)";
            pCtx.font = "700 11px 'Bricolage Grotesque', sans-serif";
            pCtx.textAlign = "center";
            pCtx.fillText("STOP", rect.width * 0.5, rect.height * 0.84);

            // Left & right gate pillars framing the driveway
            for (const px of [rect.width * 0.13, rect.width * 0.83]) {
                pCtx.fillStyle = "#052a2c";
                pCtx.fillRect(px, rect.height * 0.18, rect.width * 0.045, rect.height * 0.34);
                pCtx.fillStyle = "#0fa3a8";
                pCtx.fillRect(px, rect.height * 0.24, rect.width * 0.045, 3);
            }

            pCtx.restore();

            drawVehicle3D(pCtx, {
                x: carX,
                y: carY,
                yaw,
                scale: baseScale,
                wheelSpin: 0,
                brake: 0,
                headlights: 1,
                driver: true,
                indicator: 0,
                steer: 0,
                roll: 0,
            });

            // Vehicle detection box during car phase
            if (t > 0.08 && t < 0.52) {
                const boxAlpha = Math.min(1, (t - 0.08) * 6) * (1 - smooth(0.4, 0.52, t));
                pCtx.save();
                pCtx.strokeStyle = `rgba(143, 243, 228, ${0.75 * boxAlpha})`;
                pCtx.lineWidth = 1.5;
                pCtx.setLineDash([6, 4]);
                if (isBike) {
                    pCtx.strokeRect(rect.width * 0.34, rect.height * 0.2, rect.width * 0.32, rect.height * 0.58);
                } else {
                    pCtx.strokeRect(rect.width * 0.22, rect.height * 0.2, rect.width * 0.56, rect.height * 0.62);
                }
                pCtx.restore();
            }

            // Helper to project a 3D vehicle-local point to screen coordinates (matching Car3D/Bike3D PITCH=0.24)
            const projectVehiclePlate = (lx, ly, lz, vx, vy, vYaw, vScale) => {
                const PITCH = 0.24;
                const cosP = Math.cos(PITCH);
                const sinP = Math.sin(PITCH);
                const cosY = Math.cos(vYaw);
                const sinY = Math.sin(vYaw);
                const rx = lx * cosY + lz * sinY;
                const rz = -lx * sinY + lz * cosY;
                const persp = 5.2 / (5.2 - rz * 0.55);
                const size = 96 * vScale;
                return {
                    sx: vx + rx * size * persp,
                    sy: vy - (ly * cosP - rz * sinP) * size * persp,
                };
            };

            // Plate recognition target reticle once zoomed onto front plate
            if (t >= 0.55) {
                const lockAlpha = smooth(0.55, 0.68, t);
                const verified = t >= 0.85;
                let px, py, pw, ph;
                if (isBike) {
                    const plateSpec = { lx: 0.36, ly: 0.3725, hw: 0.065, hh: 0.0225 };
                    const tl = projectVehiclePlate(plateSpec.lx, plateSpec.ly + plateSpec.hh, plateSpec.hw, carX, carY, yaw, baseScale);
                    const br = projectVehiclePlate(plateSpec.lx, plateSpec.ly - plateSpec.hh, -plateSpec.hw, carX, carY, yaw, baseScale);
                    const padX = 14;
                    const padY = 10;
                    pw = Math.abs(br.sx - tl.sx) + padX * 2;
                    ph = Math.abs(br.sy - tl.sy) + padY * 2;
                    px = (tl.sx + br.sx) * 0.5 - pw * 0.5;
                    py = (tl.sy + br.sy) * 0.5 - ph * 0.5;
                } else {
                    const pr = projectCarPlate({ x: carX, y: carY, yaw, scale: baseScale, roll: 0 });
                    if (pr) {
                        const padX = 8;
                        const padY = 6;
                        px = pr.x - padX;
                        py = pr.y - padY;
                        pw = pr.w + padX * 2;
                        ph = pr.h + padY * 2;
                    }
                }
                if (pw !== undefined) {
                    pCtx.save();
                    pCtx.strokeStyle = verified
                        ? `rgba(15, 163, 168, ${lockAlpha})`
                        : `rgba(143, 243, 228, ${0.9 * lockAlpha})`;
                    pCtx.lineWidth = 2;
                    pCtx.strokeRect(px, py, pw, ph);
                    pCtx.restore();
                }
            }
        };

        const renderMobileCanvas = () => {
            const mCanvas = mobileCanvasRef?.current;
            const mCtx = mCanvas?.getContext("2d");
            if (!mCanvas || !mCtx) return;
            const rect = mCanvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;

            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = Math.round(rect.width * dpr);
            const h = Math.round(rect.height * dpr);
            if (mCanvas.width !== w || mCanvas.height !== h) {
                mCanvas.width = w;
                mCanvas.height = h;
            }
            mCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const t = mobileAnim.t;
            const smooth = (a, b, v) => {
                const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
                return k * k * (3 - 2 * k);
            };
            const isBike = roleRef.current === "service-partner";
            const isVisitor = roleRef.current === "visitor";
            const drawMobileBackdrop = (roadTopRatio = 0.18) => {
                const sky = mCtx.createLinearGradient(0, 0, 0, rect.height * 0.48);
                sky.addColorStop(0, "#07282c");
                sky.addColorStop(1, "#0f4247");
                mCtx.fillStyle = sky;
                mCtx.fillRect(0, 0, rect.width, rect.height * 0.48);

                mCtx.fillStyle = "#16443d";
                mCtx.fillRect(0, rect.height * 0.46, rect.width, rect.height * 0.54);

                const road = mCtx.createLinearGradient(0, rect.height * 0.45, 0, rect.height);
                road.addColorStop(0, "#38474b");
                road.addColorStop(1, "#182124");
                mCtx.fillStyle = road;
                mCtx.beginPath();
                mCtx.moveTo(rect.width * roadTopRatio, rect.height * 0.46);
                mCtx.lineTo(rect.width * (1 - roadTopRatio), rect.height * 0.46);
                mCtx.lineTo(rect.width * 1.12, rect.height);
                mCtx.lineTo(-rect.width * 0.12, rect.height);
                mCtx.closePath();
                mCtx.fill();
            };

            if (isVisitor && t < 0.5) {
                // Face recognition viewfinder: center and zoom onto the 3D visitor's face
                const faceZoom = smooth(0.15, 0.27, t);
                const driverScale = (rect.width / 260) * (2.35 + 1.45 * faceZoom);
                const driverX = rect.width * 0.5;
                const headTargetY = rect.height * 0.44;
                const driverY = headTargetY + 0.58 * Math.cos(0.24) * 96 * driverScale;

                drawMobileBackdrop(0.14);
                drawCarDriver3D(mCtx, {
                    x: driverX,
                    y: driverY,
                    yaw: -Math.PI * 0.42,
                    scale: driverScale,
                    walkPhase: 0,
                    walkBlend: 0,
                    opacity: 1,
                });

                if (t >= 0.14) {
                    const alpha = smooth(0.14, 0.2, t);
                    const matched = t >= 0.25;
                    const fw = rect.width * (0.34 + 0.06 * faceZoom);
                    const fh = fw;
                    const fx = driverX - fw * 0.5;
                    const fy = headTargetY - fh * 0.5;
                    mCtx.save();
                    mCtx.strokeStyle = matched
                        ? `rgba(16, 185, 129, ${alpha})`
                        : `rgba(143, 243, 228, ${0.9 * alpha})`;
                    mCtx.lineWidth = 2;
                    mCtx.strokeRect(fx, fy, fw, fh);
                    mCtx.restore();
                }
                return;
            }

            if (isBike) {
                // Parcel photo viewfinder: show the 3D delivery person holding the parcel at the gate
                const zoom = smooth(0.22, 0.56, t);
                const driverScale = (rect.width / 260) * (1.85 + 0.55 * zoom);
                const driverX = rect.width * 0.5;
                const driverY = rect.height * (0.86 + 0.04 * zoom);

                drawMobileBackdrop(0.14);

                drawDeliveryDriver3D(mCtx, {
                    x: driverX,
                    y: driverY,
                    yaw: -Math.PI * 0.36,
                    scale: driverScale,
                    walkPhase: 0,
                    walkBlend: 0,
                    opacity: 1,
                    reachBag: 0,
                    carryParcel: 1,
                });

                // Subtle focus frame around the delivery person & parcel
                if (t >= 0.25) {
                    const alpha = smooth(0.25, 0.38, t);
                    const locked = t >= 0.58;
                    const fw = rect.width * (0.58 - 0.06 * zoom);
                    const fh = rect.height * (0.68 - 0.06 * zoom);
                    const fx = (rect.width - fw) * 0.5;
                    const fy = rect.height * 0.18;
                    mCtx.save();
                    mCtx.strokeStyle = locked
                        ? `rgba(16, 185, 129, ${alpha})`
                        : `rgba(143, 243, 228, ${0.85 * alpha})`;
                    mCtx.lineWidth = 2;
                    mCtx.strokeRect(fx, fy, fw, fh);
                    mCtx.restore();
                }
                return;
            }
            // Scan portion: 0.59..0.71 for visitor plate scan, 0.32..0.64 for resident
            const zoom = isVisitor ? smooth(0.59, 0.71, t) : smooth(0.32, 0.64, t);
            const carScale = isBike
                ? (rect.width / 260) * (1.45 + 2.25 * zoom)
                : (rect.width / 260) * (1.15 + 1.55 * zoom);
            const carX = rect.width * 0.5;
            const bikeTargetY = rect.height * 0.55 + 0.287 * 96 * carScale;
            const carY = isBike
                ? rect.height * 0.64 + (bikeTargetY - rect.height * 0.64) * zoom
                : rect.height * (0.62 - 0.16 * zoom);

            // Sky & gate driveway backdrop
            drawMobileBackdrop(0.18);

            drawVehicle3D(mCtx, {
                x: carX,
                y: carY,
                yaw: -Math.PI * (0.42 + 0.08 * zoom),
                scale: carScale,
                wheelSpin: 0,
                brake: 0,
                headlights: 1,
                driver: !isVisitor,
                indicator: 0,
                steer: 0,
                roll: 0,
            });

            // Plate target reticle (locked to exact 3D front plate projection)
            const reticleStart = isVisitor ? 0.6 : 0.4;
            const reticleLocked = isVisitor ? 0.71 : 0.68;
            if (t >= reticleStart) {
                const alpha = smooth(reticleStart, reticleStart + 0.08, t);
                const locked = t >= reticleLocked;
                const mYaw = -Math.PI * (0.42 + 0.08 * zoom);
                let px, py, pw, ph;
                if (isBike) {
                    const PITCH = 0.24;
                    const cosP = Math.cos(PITCH);
                    const sinP = Math.sin(PITCH);
                    const cosY = Math.cos(mYaw);
                    const sinY = Math.sin(mYaw);
                    const plateSpec = { lx: 0.36, ly: 0.3725, hw: 0.065, hh: 0.0225 };
                    const projM = (lx, ly, lz) => {
                        const rx = lx * cosY + lz * sinY;
                        const rz = -lx * sinY + lz * cosY;
                        const persp = 5.2 / (5.2 - rz * 0.55);
                        const sz = 96 * carScale;
                        return { sx: carX + rx * sz * persp, sy: carY - (ly * cosP - rz * sinP) * sz * persp };
                    };
                    const tl = projM(plateSpec.lx, plateSpec.ly + plateSpec.hh, plateSpec.hw);
                    const br = projM(plateSpec.lx, plateSpec.ly - plateSpec.hh, -plateSpec.hw);
                    const padX = 12;
                    const padY = 9;
                    pw = Math.abs(br.sx - tl.sx) + padX * 2;
                    ph = Math.abs(br.sy - tl.sy) + padY * 2;
                    px = (tl.sx + br.sx) * 0.5 - pw * 0.5;
                    py = (tl.sy + br.sy) * 0.5 - ph * 0.5;
                } else {
                    const pr = projectCarPlate({ x: carX, y: carY, yaw: mYaw, scale: carScale, roll: 0 });
                    if (pr) {
                        const padX = 6;
                        const padY = 5;
                        px = pr.x - padX;
                        py = pr.y - padY;
                        pw = pr.w + padX * 2;
                        ph = pr.h + padY * 2;
                    }
                }
                if (pw !== undefined) {
                    mCtx.save();
                    mCtx.strokeStyle = locked
                        ? `rgba(16, 185, 129, ${alpha})`
                        : `rgba(143, 243, 228, ${0.9 * alpha})`;
                    mCtx.lineWidth = 2;
                    mCtx.strokeRect(px, py, pw, ph);
                    mCtx.restore();
                }
            }
        };

        const getFocusTransform = (worldX, worldY, zoom, targetXRatio, targetYRatio) => {
            const { vw, vh, s, worldW, worldH } = getWorldMetrics();
            const rawX = vw * targetXRatio - worldX * s * zoom;
            const rawY = vh * targetYRatio - worldY * s * zoom;
            const x = Math.min(0, Math.max(vw - worldW * zoom, rawX));
            const y = Math.min(0, Math.max(vh - worldH * zoom, rawY));
            return { scale: zoom, x, y };
        };

        const getCarFocusTransform = (car) => {
            const { carZoom: zoom, isMobile, isTablet } = getZoomLevels();
            const targetXRatio = isMobile ? 0.5 : isTablet ? 0.52 : 0.56;
            const targetYRatio = isMobile ? 0.72 : isTablet ? 0.7 : 0.68;
            return getFocusTransform(Math.max(220, car.x), car.y - 20, zoom, targetXRatio, targetYRatio);
        };

        const getCameraZoomTransform = () => {
            const { cameraZoom: zoom, isMobile, isTablet } = getZoomLevels();
            const targetXRatio = 0.5;
            const targetYRatio = isMobile ? 0.43 : isTablet ? 0.36 : 0.52;
            return getFocusTransform(
                CAMERA_DETECTION_FOCUS.x,
                CAMERA_DETECTION_FOCUS.y,
                zoom,
                targetXRatio,
                targetYRatio
            );
        };

        let activeStage = 0;
        const syncAll = () => {
            syncSceneSize();
            renderCanvas();
            if (sceneRef.current) {
                gsap.set(
                    sceneRef.current,
                    activeStage === 2 ? getCameraZoomTransform() : getCarFocusTransform(carState)
                );
            }
            if (previewAnim.t > 0) renderPreviewCanvas();
            if (mobileAnim.t >= 0.13) renderMobileCanvas();
        };

        let disposed = false;
        syncSceneSize();
        loadCar3D("/models/mercedes-benz_sls_amg_coupe_black_series.glb")
            .then(() => {
                if (disposed) return;
                // Pre-warm all car shader/material states (blinkers, brake, headlights, door clipping)
                // during the intro while off-screen so the first scroll never stutters
                ctx.setTransform(cachedCanvasDpr, 0, 0, cachedCanvasDpr, 0, 0);
                drawCar3D(ctx, {
                    x: -2000,
                    y: -2000,
                    yaw: 0,
                    scale: 0.9,
                    wheelSpin: 0,
                    brake: 1,
                    indicator: 1,
                    steer: 0.1,
                    roll: 0.01,
                    headlights: 1,
                    driver: true,
                    doorOpen: 0.05,
                });
                renderCanvas();
                if (previewAnim.t > 0) renderPreviewCanvas();
                if (mobileAnim.t >= 0.13) renderMobileCanvas();
            })
            .catch(() => { });
        renderCanvas();
        window.addEventListener("resize", syncAll);
        const rootResizeObserver =
            typeof ResizeObserver !== "undefined" && rootRef.current
                ? new ResizeObserver(() => syncAll())
                : null;
        if (rootResizeObserver && rootRef.current) {
            rootResizeObserver.observe(rootRef.current);
        }
        let observer;
        let handleHeroKeyDown = null;
        let mobileRafId = 0;
        let leavingHeroUntil = 0;
        let leavingHeroTimer = null;
        let wasScrolledPastHero = window.scrollY > 8;
        let scrollUpCooldownUntil = 0;

        const clearLeavingHero = () => {
            leavingHeroUntil = 0;
            if (leavingHeroTimer) {
                clearTimeout(leavingHeroTimer);
                leavingHeroTimer = null;
            }
        };

        const handleWindowScroll = () => {
            if (!observer) return;
            if (window.scrollY > 8) {
                clearLeavingHero();
                wasScrolledPastHero = true;
                setScrolledPastHero(true);
                if (observer.isEnabled) observer.disable();
            } else if (performance.now() >= leavingHeroUntil) {
                clearLeavingHero();
                setScrolledPastHero(false);
                if (wasScrolledPastHero) {
                    wasScrolledPastHero = false;
                    scrollUpCooldownUntil = performance.now() + 650;
                }
                if (!observer.isEnabled) observer.enable();
            }
        };
        window.addEventListener("scroll", handleWindowScroll, { passive: true });
        let homeScrollUnlockAt = 0;
        let homeScrollTimer = null;

        const clearHomeScrollGate = () => {
            homeScrollUnlockAt = 0;
            if (homeScrollTimer) {
                clearTimeout(homeScrollTimer);
                homeScrollTimer = null;
            }
            setHomeScrollReady(false);
        };

        const gCtx = gsap.context(() => {
            const loop = { repeat: -1, yoyo: true, ease: "sine.inOut", force3D: true };
            gsap.to(".hero-cloud-1", { x: 75, duration: 32, ...loop });
            gsap.to(".hero-cloud-2", { x: -65, duration: 38, ...loop });
            gsap.to(".hero-cloud-3", { x: 52, duration: 44, ...loop });
            gsap.to(".hero-sun-halo", { scale: 1.09, opacity: 0.92, duration: 6.5, ...loop });
            gsap.from(".hero-copy-item", {
                y: 16,
                opacity: 0,
                duration: 0.65,
                stagger: 0.08,
                delay: reduce ? 0 : 2.8,
                ease: "power3.out",
                force3D: true,
            });

            gsap.set(sceneRef.current, {
                transformOrigin: "0 0",
                force3D: true,
                willChange: "transform",
                ...getCarFocusTransform(carState),
            });
            if (reduce) {
                setHeroComplete(true);
                setScrollProgress(1);
                return;
            }

            gsap.set(previewRef.current, { opacity: 0, y: 20, scale: 0.94, force3D: true, willChange: "transform, opacity" });
            gsap.set(logCardRef.current, { opacity: 0, x: -24, scale: 0.96, force3D: true, willChange: "transform, opacity" });
            gsap.set(computerRef.current, { opacity: 0, y: 24, scale: 0.94, force3D: true, willChange: "transform, opacity" });
            if (mobileRef?.current) {
                gsap.set(mobileRef.current, { opacity: 0, y: 20, scale: 0.94, force3D: true, willChange: "transform, opacity" });
            }
            if (residentHomeRef?.current) {
                gsap.set(residentHomeRef.current, { opacity: 0, willChange: "opacity" });
            }

            let stage = 0; // 0 = initial, 1 = driving/at gate, 2 = camera zoom + ANPR preview
            let carReachedGate = false;
            let lastPhase = "idle";
            let lastLogAdded = false;
            let lastMobileStep = "home";
            let lastReportedProgress = 0;
            let isHeroDone = false;

            const reportProgress = (s, tlProgress) => {
                const total = getTotalStages(roleRef.current);
                const raw = s <= 0 ? 0 : Math.min(1, Math.max(0, (s - 1 + tlProgress) / total));
                if (Math.abs(raw - lastReportedProgress) > 0.03 || raw === 0 || raw === 1) {
                    lastReportedProgress = raw;
                    setScrollProgress(raw);
                }
            };

            const markHeroComplete = (complete) => {
                if (complete !== isHeroDone) {
                    isHeroDone = complete;
                    setHeroComplete(complete);
                    if (complete) reportProgress(getTotalStages(roleRef.current), 1);
                }
            };

            const armHomeScrollGate = (delayMs = 2000) => {
                if (homeScrollTimer) clearTimeout(homeScrollTimer);
                homeScrollUnlockAt = performance.now() + delayMs;
                setHomeScrollReady(false);
                homeScrollTimer = setTimeout(() => {
                    homeScrollTimer = null;
                    if (stage === 3 && (roleRef.current === "service-partner" || roleRef.current === "visitor")) {
                        setHomeScrollReady(true);
                    }
                }, delayMs);
            };

            const syncMobileUI = (t) => {
                if (roleRef.current === "visitor") {
                    const stages = [
                        [0.06, "app"],
                        [0.13, "visitor-form-empty"],
                        [0.3, "visitor-face-scan"],
                        [0.36, "visitor-prefilled"],
                        [0.52, "visitor-flat-typing"],
                        [0.58, "visitor-flat-filled"],
                        [0.74, "visitor-plate-scan"],
                        [0.815, "visitor-ready"],
                        [0.875, "visitor-asking"],
                        [Infinity, "visitor-countdown"],
                    ];
                    const step = stages.find(([end]) => t < end)[1];
                    const progressMap = {
                        "visitor-form-empty": (t - 0.06) / 0.07,
                        "visitor-face-scan": (t - 0.13) / 0.17,
                        "visitor-flat-typing": (t - 0.36) / 0.16,
                        "visitor-flat-filled": (t - 0.52) / 0.06,
                        "visitor-plate-scan": (t - 0.58) / 0.16,
                        "visitor-ready": (t - 0.74) / 0.075,
                        "visitor-countdown": (t - 0.875) / 0.125,
                    };
                    const scanProgress = Math.min(1, Math.max(0, progressMap[step] ?? 0));
                    const continuous = step in progressMap;
                    if (step !== lastMobileStep || continuous) {
                        const enteredCam =
                            step !== lastMobileStep &&
                            (step === "visitor-face-scan" || step === "visitor-plate-scan");
                        lastMobileStep = step;
                        setMobileState({ active: t > 0.01, step, scanProgress });
                        if (enteredCam) {
                            if (mobileRafId) cancelAnimationFrame(mobileRafId);
                            mobileRafId = requestAnimationFrame(() => {
                                mobileRafId = 0;
                                renderMobileCanvas();
                            });
                        }
                    }
                    return;
                }
                if (roleRef.current === "service-partner") {
                    const stages = [
                        [0.08, "app"],
                        [0.14, "parcel-list"],
                        [0.46, "parcel-form"],
                        [0.56, "parcel-camera"],
                        [0.6, "parcel-shot"],
                        [0.8, "parcel-photo"],
                        [Infinity, "parcel-saved"],
                    ];

                    const step = stages.find(([end]) => t < end)[1];
                    const scanProgress =
                        step === "parcel-form"
                            ? (t - 0.14) / 0.32
                            : step === "parcel-photo"
                                ? (t - 0.6) / 0.2
                                : 0;
                    if (step !== lastMobileStep || step === "parcel-form" || step === "parcel-photo") {
                        lastMobileStep = step;
                        setMobileState({ active: t > 0.01, step, scanProgress });
                    }
                    return;
                }
                const step =
                    t < 0.12
                        ? "home"
                        : t < 0.28
                            ? "app"
                            : t < 0.68
                                ? "scan"
                                : t < 0.85
                                    ? "detected"
                                    : "logged";
                const scanProgress =
                    step === "scan" ? Math.min(1, (t - 0.28) / 0.4) : step === "detected" || step === "logged" ? 1 : 0;
                if (step !== lastMobileStep || step === "scan") {
                    const enteredScanner = step !== lastMobileStep && step === "scan";
                    lastMobileStep = step;
                    setMobileState({ active: t > 0.01, step, scanProgress });
                    if (enteredScanner) {
                        if (mobileRafId) cancelAnimationFrame(mobileRafId);
                        mobileRafId = requestAnimationFrame(() => {
                            mobileRafId = 0;
                            renderMobileCanvas();
                        });
                    }
                }
            };

            const syncPreviewUI = (t) => {
                const phase = t < 0.02 ? "idle" : t < 0.45 ? "car" : t < 0.85 ? "plate" : "verified";
                const scanProgress = phase === "plate" ? Math.min(1, (t - 0.45) / 0.4) : phase === "verified" ? 1 : 0;
                if (phase !== lastPhase || phase === "plate") {
                    lastPhase = phase;
                    setPreviewState({ active: t > 0.02, phase, scanProgress });
                }
            };

            // Stage 1: Drive to gate and stop
            const drive = { u: 0 };
            const driveTl = gsap.timeline({
                paused: true,
                onUpdate: () => {
                    Object.assign(carState, getDriveState(drive.u));
                    gsap.set(sceneRef.current, getCarFocusTransform(carState));
                    renderCanvas();
                    reportProgress(1, drive.u);
                    const reached = drive.u >= 0.999;
                    if (reached !== carReachedGate) {
                        carReachedGate = reached;
                        setAtGate(reached);
                    }
                },
                onComplete: () => {
                    carReachedGate = true;
                    setAtGate(true);
                    reportProgress(1, 1);
                    onFirstDriveCompleteRef.current?.();
                },
                onReverseComplete: () => {
                    reportProgress(0, 0);
                },
            });
            driveTl.to(drive, { u: 1, duration: 4.6, ease: "none" });
            const applyDriveSpeed = () => {
                driveTl.timeScale(roleRef.current === "service-partner" ? 0.78 : 1);
            };

            // Stage 2: Zoom on camera, show preview (car -> plate recognition), verify, then show computer screen with log added
            const computerLogAnim = { t: 0 };
            const zoomTl = gsap.timeline({
                paused: true,
                onUpdate: () => {
                    reportProgress(2, zoomTl.progress());
                },
                onComplete: () => {
                    if (stage === 2) {
                        setAtComputer(true);
                        reportProgress(2, 1);
                    }
                },
                onReverseComplete: () => {
                    previewAnim.t = 0;
                    computerLogAnim.t = 0;
                    mobileAnim.t = 0;
                    guardState.photo = 0;
                    societyState.barrierVerified = false;
                    lastPhase = "idle";
                    lastLogAdded = false;
                    lastMobileStep = "home";
                    setAtComputer(false);
                    setLogAdded(false);
                    setMobileState({ active: false, step: "home", scanProgress: 0 });
                    scrollUpCooldownUntil = performance.now() + 350;
                    setPreviewState({ active: false, phase: "idle", scanProgress: 0 });
                    renderCanvas();
                    if (carReachedGate) setAtGate(true);
                },
            });

            zoomTl
                .to(
                    sceneRef.current,
                    {
                        scale: () => getCameraZoomTransform().scale,
                        x: () => getCameraZoomTransform().x,
                        y: () => getCameraZoomTransform().y,
                        duration: 1.0,
                        ease: "power2.inOut",
                    },
                    0
                )
                .to(copyRef.current, { opacity: 0, y: -18, duration: 0.5, ease: "power2.out" }, 0)
                .to(
                    societyState,
                    { scanOpacity: 0.72, scanScale: 1, duration: 0.45, ease: "power2.out", onUpdate: renderCanvas },
                    0.35
                )
                .to(
                    previewRef.current,
                    { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "power3.out" },
                    0.4
                )
                .to(
                    logCardRef.current,
                    { opacity: 1, x: 0, scale: 1, duration: 0.55, ease: "power3.out" },
                    0.45
                )
                .to(
                    previewAnim,
                    {
                        t: 1,
                        duration: 2.8,
                        ease: "none",
                        onUpdate: () => {
                            renderPreviewCanvas();
                            syncPreviewUI(previewAnim.t);
                        },
                    },
                    0.55
                )
                .to(
                    societyState,
                    { guardInsideX: -12, guardInsideOpacity: 0, duration: 0.35, ease: "power2.in", onUpdate: renderCanvas },
                    0.9
                )
                .to(
                    guardState,
                    { opacity: 1, duration: 0.25, ease: "power2.out", onUpdate: renderCanvas },
                    1.05
                )
                .to(
                    guardState,
                    {
                        x: 1084,
                        y: 616,
                        yaw: Math.PI * 0.86,
                        walkPhase: Math.PI * 4,
                        duration: 2.2,
                        ease: "power1.inOut",
                        onUpdate: renderCanvas,
                    },
                    1.1
                )
                .to(
                    guardState,
                    { walkBlend: 0, duration: 0.32, ease: "power2.out", onUpdate: renderCanvas },
                    2.98
                )
                .call(
                    () => {
                        societyState.barrierVerified = zoomTl.reversed() ? false : true;
                        renderCanvas();
                    },
                    null,
                    2.95
                )
                .to(societyState, { scanOpacity: 0, duration: 0.3, onUpdate: renderCanvas }, 3.05)
                .to(
                    [previewRef.current, logCardRef.current],
                    { opacity: 0, scale: 0.94, duration: 0.45, ease: "power2.in" },
                    3.5
                )
                .to(
                    computerRef.current,
                    { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out" },
                    3.75
                )
                .to(
                    computerLogAnim,
                    {
                        t: 1,
                        duration: 0.6,
                        ease: "none",
                        onUpdate: () => {
                            const added = computerLogAnim.t >= 0.35;
                            if (added !== lastLogAdded) {
                                lastLogAdded = added;
                                setLogAdded(added);
                            }
                        },
                    },
                    4.1
                );

            // Stage 3 (resident/visitor): Hide computer screen, guard turns toward car side, takes out mobile and scans car,
            // then barricade opens and car drives into the society
            const carEnter = { p: 0 };
            const guardScanTl = gsap.timeline({
                paused: true,
                onUpdate: () => {
                    if (roleRef.current === "resident") reportProgress(3, guardScanTl.progress());
                },
                onComplete: () => {
                    if (roleRef.current === "resident" && stage === 3) {
                        markHeroComplete(true);
                    }
                },
                onReverseComplete: () => {
                    markHeroComplete(false);
                    mobileAnim.t = 0;
                    carEnter.p = 0;
                    lastMobileStep = "home";
                    guardState.photo = 0;
                    guardState.x = 1084;
                    guardState.y = 616;
                    guardState.yaw = Math.PI * 0.86;
                    guardState.walkPhase = 0;
                    guardState.walkBlend = 0;
                    guardState.opacity = 1;
                    societyState.barrierOpen = 0;
                    societyState.guardInsideOpacity = 0;
                    societyState.guardInsideX = -12;
                    Object.assign(carState, getDriveState(1));
                    scrollUpCooldownUntil = performance.now() + 500;
                    setMobileState({ active: false, step: "home", scanProgress: 0 });
                    setAtComputer(true);
                    renderCanvas();
                },
            });

            guardScanTl
                .fromTo(
                    computerRef.current,
                    { opacity: 1, y: 0, scale: 1 },
                    { opacity: 0, y: 16, scale: 0.94, duration: 0.6, ease: "power2.in", immediateRender: false },
                    0
                )
                .fromTo(
                    guardState,
                    { yaw: Math.PI * 0.86 },
                    { yaw: Math.PI * 1.16, duration: 0.7, ease: "power2.inOut", immediateRender: false, onUpdate: renderCanvas },
                    0.45
                )
                .fromTo(
                    guardState,
                    { photo: 0 },
                    { photo: 0.42, duration: 0.8, ease: "none", immediateRender: false, onUpdate: renderCanvas },
                    1.15
                )
                .fromTo(
                    mobileRef.current,
                    { opacity: 0, y: 20, scale: 0.92 },
                    { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out", immediateRender: false },
                    1.45
                )
                .fromTo(
                    mobileAnim,
                    { t: 0 },
                    {
                        t: 1,
                        duration: 7.6,
                        ease: "none",
                        immediateRender: false,
                        onUpdate: () => {
                            syncMobileUI(mobileAnim.t);
                            if (mobileAnim.t >= 0.28) renderMobileCanvas();
                        },
                    },
                    1.75
                )
                .to(
                    guardState,
                    { photo: 0.68, duration: 3.2, ease: "none", onUpdate: renderCanvas },
                    3.85
                )
                .to(
                    mobileRef.current,
                    { opacity: 0, y: 16, scale: 0.94, duration: 0.6, ease: "power2.in" },
                    9.35
                )
                .to(
                    guardState,
                    { photo: 1, duration: 0.8, ease: "none", onUpdate: renderCanvas },
                    9.35
                )
                .to(
                    guardState,
                    { yaw: Math.PI * 0.88, duration: 0.6, ease: "power2.inOut", onUpdate: renderCanvas },
                    9.55
                )
                .fromTo(
                    societyState,
                    { barrierOpen: 0 },
                    { barrierOpen: 1, duration: 0.85, ease: "power2.out", immediateRender: false, onUpdate: renderCanvas },
                    9.55
                )
                .fromTo(
                    carEnter,
                    { p: 0 },
                    {
                        p: 1,
                        duration: 2.8,
                        ease: "none",
                        immediateRender: false,
                        onUpdate: () => {
                            Object.assign(carState, getEnterSocietyState(carEnter.p));
                            renderCanvas();
                        },
                    },
                    10.1
                )
                .to(
                    societyState,
                    { barrierOpen: 0, duration: 0.75, ease: "power2.inOut", onUpdate: renderCanvas },
                    12.1
                )
                .to(
                    guardState,
                    { yaw: Math.PI * 2, duration: 0.5, ease: "power2.inOut", onUpdate: renderCanvas },
                    12.2
                )
                .fromTo(
                    guardState,
                    { walkBlend: 0 },
                    { walkBlend: 1, duration: 0.25, ease: "power1.out", immediateRender: false, onUpdate: renderCanvas },
                    12.45
                )
                .fromTo(
                    guardState,
                    { x: 1084, y: 616, walkPhase: 0 },
                    { x: 1138, y: 611, walkPhase: Math.PI * 4, duration: 1.8, ease: "power1.inOut", immediateRender: false, onUpdate: renderCanvas },
                    12.45
                )
                .fromTo(
                    guardState,
                    { opacity: 1 },
                    { opacity: 0, duration: 0.3, ease: "power2.in", immediateRender: false, onUpdate: renderCanvas },
                    14.0
                )
                .fromTo(
                    societyState,
                    { guardInsideX: -12, guardInsideOpacity: 0 },
                    { guardInsideX: 0, guardInsideOpacity: 1, duration: 0.4, ease: "power2.out", immediateRender: false, onUpdate: renderCanvas },
                    14.05
                );

            // Stage 3 (visitor): Hide computer screen, car driver-side door swings open,
            // driver steps out of the car, closes the door, and walks to the guard
            const visitorPath = { t: 0 };
            const visitorWaypoints = [
                { x: 1066, y: 656 },
                { x: 1072, y: 645 },
                { x: 1069, y: 632 },
                { x: 1062, y: 623 },
            ];
            const evalVisitorSpline = (t) => {
                const clamped = Math.min(1, Math.max(0, t));
                const segs = visitorWaypoints.length - 1;
                const scaled = clamped * segs;
                const i = Math.min(segs - 1, Math.floor(scaled));
                const u = scaled - i;
                const p0 = visitorWaypoints[Math.max(0, i - 1)];
                const p1 = visitorWaypoints[i];
                const p2 = visitorWaypoints[i + 1];
                const p3 = visitorWaypoints[Math.min(segs, i + 2)];
                const u2 = u * u;
                const u3 = u2 * u;
                const catmull = (a, b, c, d) =>
                    0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
                return {
                    x: catmull(p0.x, p1.x, p2.x, p3.x),
                    y: catmull(p0.y, p1.y, p2.y, p3.y),
                };
            };
            const visitorWalk = createWalk(evalVisitorSpline, { startYaw: 1.35, endYaw: 0.93 });
            const VISITOR_WALK_START = 2.05;
            const VISITOR_END = VISITOR_WALK_START + visitorWalk.duration;

            const visitorEntryTl = gsap.timeline({
                paused: true,
                onUpdate: () => {
                    if (roleRef.current === "visitor") reportProgress(3, visitorEntryTl.progress());
                },
                onReverseComplete: () => {
                    markHeroComplete(false);
                    visitorPath.t = 0;
                    mobileAnim.t = 0;
                    lastMobileStep = "home";
                    Object.assign(carState, getDriveState(1), {
                        driver: true,
                        doorOpen: 0,
                    });
                    Object.assign(driverState, {
                        opacity: 0,
                        crouch: 0,
                        closeDoor: 0,
                        greet: 0,
                        walkBlend: 0,
                        walkPhase: 0,
                    });
                    guardState.photo = 0;
                    guardState.yaw = Math.PI * 0.86;
                    scrollUpCooldownUntil = performance.now() + 500;
                    if (mobileRef?.current) {
                        gsap.set(mobileRef.current, { opacity: 0, y: 20, scale: 0.92 });
                    }
                    if (residentHomeRef?.current) {
                        gsap.set(residentHomeRef.current, { opacity: 0 });
                    }
                    clearHomeScrollGate();
                    setResidentNotified(false);
                    setMobileState({ active: false, step: "home", scanProgress: 0 });
                    setAtComputer(true);
                    renderCanvas();
                },
            });

            visitorEntryTl
                .fromTo(
                    computerRef.current,
                    { opacity: 1, y: 0, scale: 1 },
                    { opacity: 0, y: 16, scale: 0.94, duration: 0.45, ease: "power2.in", immediateRender: false },
                    0
                )
                .fromTo(
                    carState,
                    { doorOpen: 0 },
                    { doorOpen: 1, duration: 0.65, ease: "power2.out", immediateRender: false, onUpdate: renderCanvas },
                    0.3
                )
                .call(
                    () => {
                        const forward = !visitorEntryTl.reversed();
                        carState.driver = !forward;
                        driverState.opacity = forward ? 1 : 0;
                        renderCanvas();
                    },
                    null,
                    0.75
                )
                .fromTo(
                    driverState,
                    {
                        x: 1040,
                        y: 653,
                        yaw: 0.15,
                        scale: 0.88,
                        walkPhase: 0,
                        walkBlend: 0.35,
                        crouch: 1,
                        closeDoor: 0,
                        greet: 0,
                    },
                    {
                        x: 1066,
                        y: 656,
                        yaw: 0.35,
                        walkPhase: Math.PI * 0.8,
                        crouch: 0,
                        duration: 0.7,
                        ease: "power2.out",
                        immediateRender: false,
                        onUpdate: renderCanvas,
                    },
                    0.75
                )
                .to(driverState, { walkBlend: 0, duration: 0.2, onUpdate: renderCanvas }, 1.25)
                .to(driverState, { yaw: 1.35, closeDoor: 1, duration: 0.32, ease: "power2.inOut", onUpdate: renderCanvas }, 1.35)
                .to(carState, { doorOpen: 0, duration: 0.5, ease: "power2.inOut", onUpdate: renderCanvas }, 1.55)
                .to(driverState, { closeDoor: 0, duration: 0.3, ease: "power2.out", onUpdate: renderCanvas }, 1.75)
                .fromTo(
                    visitorPath,
                    { t: 0 },
                    {
                        t: 1,
                        duration: visitorWalk.duration,
                        ease: "none",
                        immediateRender: false,
                        onUpdate: () => {
                            const pose = visitorWalk.sample(visitorPath.t);
                            const scale = 0.88 - 0.04 * Math.min(1, Math.max(0, (656 - pose.y) / 33));
                            Object.assign(driverState, pose, { scale });
                            renderCanvas();
                        },
                    },
                    VISITOR_WALK_START
                )
                .fromTo(
                    guardState,
                    { yaw: Math.PI * 0.86 },
                    { yaw: Math.PI * 1.18, duration: 0.55, ease: "power2.inOut", immediateRender: false, onUpdate: renderCanvas },
                    VISITOR_END - 0.55
                )
                .fromTo(
                    driverState,
                    { greet: 0 },
                    { greet: 1, duration: 0.45, ease: "power2.out", immediateRender: false, onUpdate: renderCanvas },
                    VISITOR_END + 0.05
                )
                .to(
                    driverState,
                    { greet: 0.25, duration: 0.55, ease: "power1.inOut", onUpdate: renderCanvas },
                    VISITOR_END + 0.65
                )
                .fromTo(
                    guardState,
                    { photo: 0 },
                    { photo: 0.44, duration: 0.8, ease: "none", immediateRender: false, onUpdate: renderCanvas },
                    VISITOR_END + 0.85
                )
                .fromTo(
                    mobileRef.current,
                    { opacity: 0, y: 20, scale: 0.92 },
                    { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out", immediateRender: false },
                    VISITOR_END + 1.15
                )
                .fromTo(
                    mobileAnim,
                    { t: 0 },
                    {
                        t: 1,
                        duration: 13.5,
                        ease: "none",
                        immediateRender: false,
                        onUpdate: () => {
                            syncMobileUI(mobileAnim.t);
                            if (
                                (mobileAnim.t >= 0.13 && mobileAnim.t < 0.3) ||
                                (mobileAnim.t >= 0.58 && mobileAnim.t < 0.74)
                            ) {
                                renderMobileCanvas();
                            }
                        },
                    },
                    VISITOR_END + 1.45
                )
                .to(
                    guardState,
                    { photo: 0.68, duration: 5.5, ease: "none", onUpdate: renderCanvas },
                    VISITOR_END + 3.2
                )
                .to(
                    mobileRef.current,
                    { opacity: 0, y: 16, scale: 0.94, duration: 0.6, ease: "power2.in" },
                    VISITOR_END + 15.1
                )
                .to(
                    guardState,
                    { photo: 1, duration: 0.8, ease: "none", onUpdate: renderCanvas },
                    VISITOR_END + 15.1
                )
                .to(
                    guardState,
                    { yaw: Math.PI * 0.88, duration: 0.6, ease: "power2.inOut", onUpdate: renderCanvas },
                    VISITOR_END + 15.3
                )
                .fromTo(
                    residentHomeRef.current,
                    { opacity: 0 },
                    { opacity: 1, duration: 0.7, ease: "power2.inOut", immediateRender: false },
                    VISITOR_END + 15.65
                )
                .call(
                    () => {
                        const forward = !visitorEntryTl.reversed();
                        setResidentNotified(forward);
                        if (forward) {
                            armHomeScrollGate(2800);
                        } else {
                            clearHomeScrollGate();
                        }
                    },
                    null,
                    VISITOR_END + 16.3
                );

            // Stage 4 (visitor): Return to gate, show "Approved by Aarav Patel. Let them in." on guard mobile,
            // visitor walks back to car, barricade opens, visitor gets in car and drives to the basement
            const visitorReturnPath = { t: 0 };
            const visitorReturnWaypoints = [...visitorWaypoints].reverse();
            const evalVisitorReturnSpline = (t) => {
                const clamped = Math.min(1, Math.max(0, t));
                const segs = visitorReturnWaypoints.length - 1;
                const scaled = clamped * segs;
                const i = Math.min(segs - 1, Math.floor(scaled));
                const u = scaled - i;
                const p0 = visitorReturnWaypoints[Math.max(0, i - 1)];
                const p1 = visitorReturnWaypoints[i];
                const p2 = visitorReturnWaypoints[i + 1];
                const p3 = visitorReturnWaypoints[Math.min(segs, i + 2)];
                const u2 = u * u;
                const u3 = u2 * u;
                const catmull = (a, b, c, d) =>
                    0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
                return {
                    x: catmull(p0.x, p1.x, p2.x, p3.x),
                    y: catmull(p0.y, p1.y, p2.y, p3.y),
                };
            };
            const visitorReturnWalk = createWalk(evalVisitorReturnSpline, { startYaw: 0.93, endYaw: 1.35 });
            const V_RET_START = 3.2;
            const V_RET_END = V_RET_START + visitorReturnWalk.duration;

            const visitorApprovedTl = gsap.timeline({
                paused: true,
                onUpdate: () => {
                    if (roleRef.current === "visitor") reportProgress(4, visitorApprovedTl.progress());
                },
                onComplete: () => {
                    if (roleRef.current === "visitor" && stage === 4) {
                        markHeroComplete(true);
                    }
                },
                onReverseComplete: () => {
                    markHeroComplete(false);
                    visitorReturnPath.t = 0;
                    carEnter.p = 0;
                    Object.assign(carState, getDriveState(1), {
                        driver: false,
                        doorOpen: 0,
                    });
                    Object.assign(driverState, {
                        x: 1062,
                        y: 623,
                        yaw: 0.93,
                        scale: 0.84,
                        walkPhase: 0,
                        walkBlend: 0,
                        opacity: 1,
                        crouch: 0,
                        closeDoor: 0,
                        greet: 0.25,
                    });
                    guardState.photo = 0;
                    guardState.phoneFlash = true;
                    guardState.x = 1084;
                    guardState.y = 616;
                    guardState.yaw = Math.PI * 1.18;
                    guardState.walkPhase = 0;
                    guardState.walkBlend = 0;
                    guardState.opacity = 1;
                    societyState.barrierOpen = 0;
                    societyState.guardInsideOpacity = 0;
                    societyState.guardInsideX = -12;
                    scrollUpCooldownUntil = performance.now() + 500;
                    if (mobileRef?.current) {
                        gsap.set(mobileRef.current, { opacity: 0, y: 20, scale: 0.92 });
                    }
                    if (residentHomeRef?.current) {
                        gsap.set(residentHomeRef.current, { opacity: 1 });
                    }
                    setMobileState({ active: false, step: "home", scanProgress: 0 });
                    setResidentNotified(true);
                    armHomeScrollGate(2800);
                    renderCanvas();
                },
            });

            visitorApprovedTl
                .call(
                    () => {
                        const forward = !visitorApprovedTl.reversed();
                        guardState.phoneFlash = !forward;
                        setResidentNotified(!forward);
                        if (forward) {
                            setMobileState({ active: true, step: "visitor-approved", scanProgress: 0 });
                        } else {
                            setMobileState({ active: false, step: "home", scanProgress: 0 });
                        }
                    },
                    null,
                    0.05
                )
                .to(
                    residentHomeRef.current,
                    { opacity: 0, duration: 0.55, ease: "power2.out", overwrite: "auto" },
                    0
                )
                .fromTo(
                    guardState,
                    { photo: 0 },
                    { photo: 0.48, duration: 0.65, ease: "none", immediateRender: false, onUpdate: renderCanvas },
                    0.25
                )
                .fromTo(
                    mobileRef.current,
                    { opacity: 0, y: 20, scale: 0.92 },
                    { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "power3.out", immediateRender: false },
                    0.55
                )
                .to(
                    guardState,
                    { photo: 0.68, duration: 1.7, ease: "none", onUpdate: renderCanvas },
                    1.05
                )
                .to(
                    mobileRef.current,
                    { opacity: 0, y: 16, scale: 0.94, duration: 0.5, ease: "power2.in" },
                    2.75
                )
                .to(
                    guardState,
                    { photo: 1, duration: 0.7, ease: "none", onUpdate: renderCanvas },
                    2.75
                )
                .to(
                    guardState,
                    { yaw: Math.PI * 0.88, duration: 0.5, ease: "power2.inOut", onUpdate: renderCanvas },
                    3.15
                )
                .fromTo(
                    societyState,
                    { barrierOpen: 0 },
                    { barrierOpen: 1, duration: 0.85, ease: "power2.out", immediateRender: false, onUpdate: renderCanvas },
                    3.15
                )
                .fromTo(
                    visitorReturnPath,
                    { t: 0 },
                    {
                        t: 1,
                        duration: visitorReturnWalk.duration,
                        ease: "none",
                        immediateRender: false,
                        onUpdate: () => {
                            const pose = visitorReturnWalk.sample(visitorReturnPath.t);
                            const scale = 0.88 - 0.04 * Math.min(1, Math.max(0, (656 - pose.y) / 33));
                            Object.assign(driverState, pose, { scale });
                            renderCanvas();
                        },
                    },
                    V_RET_START
                )
                .fromTo(
                    carState,
                    { doorOpen: 0 },
                    { doorOpen: 1, duration: 0.55, ease: "power2.out", immediateRender: false, onUpdate: renderCanvas },
                    V_RET_END
                )
                .to(
                    driverState,
                    {
                        x: 1040,
                        y: 653,
                        yaw: 0.15,
                        crouch: 1,
                        walkBlend: 0.3,
                        walkPhase: Math.PI * 0.7,
                        duration: 0.65,
                        ease: "power2.inOut",
                        onUpdate: renderCanvas,
                    },
                    V_RET_END + 0.3
                )
                .call(
                    () => {
                        const forward = !visitorApprovedTl.reversed();
                        carState.driver = forward;
                        driverState.opacity = forward ? 0 : 1;
                        renderCanvas();
                    },
                    null,
                    V_RET_END + 0.95
                )
                .to(
                    carState,
                    { doorOpen: 0, duration: 0.5, ease: "power2.inOut", onUpdate: renderCanvas },
                    V_RET_END + 1.0
                )
                .fromTo(
                    carEnter,
                    { p: 0 },
                    {
                        p: 1,
                        duration: 2.8,
                        ease: "none",
                        immediateRender: false,
                        onUpdate: () => {
                            Object.assign(carState, getEnterSocietyState(carEnter.p));
                            renderCanvas();
                        },
                    },
                    V_RET_END + 1.55
                )
                .to(
                    societyState,
                    { barrierOpen: 0, duration: 0.75, ease: "power2.inOut", onUpdate: renderCanvas },
                    V_RET_END + 3.55
                )
                .to(
                    guardState,
                    { yaw: Math.PI * 2, duration: 0.5, ease: "power2.inOut", onUpdate: renderCanvas },
                    V_RET_END + 3.65
                )
                .fromTo(
                    guardState,
                    { walkBlend: 0 },
                    { walkBlend: 1, duration: 0.25, ease: "power1.out", immediateRender: false, onUpdate: renderCanvas },
                    V_RET_END + 3.9
                )
                .fromTo(
                    guardState,
                    { x: 1084, y: 616, walkPhase: 0 },
                    { x: 1138, y: 611, walkPhase: Math.PI * 4, duration: 1.8, ease: "power1.inOut", immediateRender: false, onUpdate: renderCanvas },
                    V_RET_END + 3.9
                )
                .fromTo(
                    guardState,
                    { opacity: 1 },
                    { opacity: 0, duration: 0.3, ease: "power2.in", immediateRender: false, onUpdate: renderCanvas },
                    V_RET_END + 5.45
                )
                .fromTo(
                    societyState,
                    { guardInsideX: -12, guardInsideOpacity: 0 },
                    { guardInsideX: 0, guardInsideOpacity: 1, duration: 0.4, ease: "power2.out", immediateRender: false, onUpdate: renderCanvas },
                    V_RET_END + 5.5
                );

            // Stage 3 (service-partner): No guard mobile scan and barricade stays closed; on scroll after CCTV scan,
            // driver gets off bike, takes parcel from bag, walks around rear of bike to guard, and stops there
            const servicePath = { t: 0 };
            const serviceWaypoints = [
                { x: 992, y: 673 },
                { x: 1016, y: 680 },
                { x: 1042, y: 670 },
                { x: 1060, y: 628 },
            ];
            const evalServiceSpline = (t) => {
                const clamped = Math.min(1, Math.max(0, t));
                const segs = serviceWaypoints.length - 1;
                const scaled = clamped * segs;
                const i = Math.min(segs - 1, Math.floor(scaled));
                const u = scaled - i;
                const p0 = serviceWaypoints[Math.max(0, i - 1)];
                const p1 = serviceWaypoints[i];
                const p2 = serviceWaypoints[i + 1];
                const p3 = serviceWaypoints[Math.min(segs, i + 2)];
                const u2 = u * u;
                const u3 = u2 * u;
                const catmull = (a, b, c, d) =>
                    0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
                return {
                    x: catmull(p0.x, p1.x, p2.x, p3.x),
                    y: catmull(p0.y, p1.y, p2.y, p3.y),
                };
            };
            // Foot-planted walk: eases in, holds a steady pace, eases out, ends facing the guard
            const walk = createWalk(evalServiceSpline, { startYaw: 0.45, endYaw: 0.95, speedScale: 2 });
            const WALK_START = 2.4;
            const END = WALK_START + walk.duration;

            const serviceEntryTl = gsap.timeline({
                paused: true,
                onUpdate: () => {
                    if (roleRef.current === "service-partner") reportProgress(3, serviceEntryTl.progress());
                },
                onReverseComplete: () => {
                    markHeroComplete(false);
                    servicePath.t = 0;
                    mobileAnim.t = 0;
                    lastMobileStep = "home";
                    Object.assign(carState, getDriveState(1), {
                        driver: true,
                        bagOpen: 0,
                        parcelInBag: false,
                    });
                    driverState.opacity = 0;
                    driverState.reachBag = 0;
                    driverState.carryParcel = 0;
                    driverState.giveParcel = 0;
                    guardState.photo = 0;
                    guardState.yaw = Math.PI * 0.86;
                    guardState.carryParcel = 0;
                    guardState.receiveParcel = 0;
                    societyState.barrierOpen = 0;
                    societyState.guardInsideParcel = false;
                    scrollUpCooldownUntil = performance.now() + 500;
                    if (mobileRef?.current) {
                        gsap.set(mobileRef.current, { opacity: 0, y: 20, scale: 0.92 });
                    }
                    if (residentHomeRef?.current) {
                        gsap.set(residentHomeRef.current, { opacity: 0 });
                    }
                    clearHomeScrollGate();
                    setResidentNotified(false);
                    setMobileState({ active: false, step: "home", scanProgress: 0 });
                    setAtComputer(true);
                    renderCanvas();
                },
            });

            serviceEntryTl
                .fromTo(
                    computerRef.current,
                    { opacity: 1, y: 0, scale: 1 },
                    { opacity: 0, y: 16, scale: 0.94, duration: 0.45, ease: "power2.in", immediateRender: false },
                    0
                )
                .call(
                    () => {
                        const forward = !serviceEntryTl.reversed();
                        carState.driver = !forward;
                        carState.parcelInBag = forward;
                        driverState.opacity = forward ? 1 : 0;
                        renderCanvas();
                    },
                    null,
                    0.35
                )
                .fromTo(
                    driverState,
                    {
                        x: 996,
                        y: 670,
                        yaw: Math.PI * 0.5,
                        scale: 0.88,
                        walkPhase: 0,
                        walkBlend: 0.5,
                        reachBag: 0,
                        carryParcel: 0,
                    },
                    {
                        x: 992,
                        y: 673,
                        yaw: 0.45,
                        walkPhase: Math.PI * 0.7,
                        duration: 0.9,
                        ease: "power1.inOut",
                        immediateRender: false,
                        onUpdate: renderCanvas,
                    },
                    0.35
                )
                .to(driverState, { walkBlend: 0, duration: 0.22, onUpdate: renderCanvas }, 1.03)
                .to(carState, { bagOpen: 1, duration: 0.5, ease: "power2.out", onUpdate: renderCanvas }, 0.75)
                .to(driverState, { reachBag: 1, duration: 0.55, ease: "power2.inOut", onUpdate: renderCanvas }, 1.25)
                .call(
                    () => {
                        const forward = !serviceEntryTl.reversed();
                        carState.parcelInBag = !forward;
                        driverState.carryParcel = forward ? 1 : 0;
                        renderCanvas();
                    },
                    null,
                    1.82
                )
                .to(driverState, { reachBag: 0, duration: 0.5, ease: "power2.out", onUpdate: renderCanvas }, 1.85)
                .to(carState, { bagOpen: 0, duration: 0.45, ease: "power2.in", onUpdate: renderCanvas }, 1.9)
                .fromTo(
                    servicePath,
                    { t: 0 },
                    {
                        t: 1,
                        duration: walk.duration,
                        ease: "none",
                        immediateRender: false,
                        onUpdate: () => {
                            const pose = walk.sample(servicePath.t);
                            const scale = 0.88 - 0.045 * Math.min(1, Math.max(0, (673 - pose.y) / 45));
                            Object.assign(driverState, pose, { scale });
                            renderCanvas();
                        },
                    },
                    WALK_START
                )
                .fromTo(
                    guardState,
                    { yaw: Math.PI * 0.86 },
                    { yaw: Math.PI * 1.18, duration: 0.5, ease: "power2.inOut", immediateRender: false, onUpdate: renderCanvas },
                    END - 0.55
                )
                .fromTo(
                    guardState,
                    { photo: 0 },
                    { photo: 0.44, duration: 0.8, ease: "none", immediateRender: false, onUpdate: renderCanvas },
                    END + 0.05
                )
                .fromTo(
                    mobileRef.current,
                    { opacity: 0, y: 20, scale: 0.92 },
                    { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out", immediateRender: false },
                    END + 0.35
                )
                .fromTo(
                    mobileAnim,
                    { t: 0 },
                    {
                        t: 1,
                        duration: 7.0,
                        ease: "none",
                        immediateRender: false,
                        onUpdate: () => {
                            syncMobileUI(mobileAnim.t);
                            if (mobileAnim.t >= 0.2) renderMobileCanvas();
                        },
                    },
                    END + 0.65
                )
                .to(
                    guardState,
                    { photo: 0.68, duration: 2.9, ease: "none", onUpdate: renderCanvas },
                    END + 2.1
                )
                .to(
                    mobileRef.current,
                    { opacity: 0, y: 16, scale: 0.94, duration: 0.6, ease: "power2.in" },
                    END + 7.85
                )
                .to(
                    guardState,
                    { photo: 1, duration: 0.8, ease: "none", onUpdate: renderCanvas },
                    END + 7.85
                )
                .to(
                    guardState,
                    { yaw: Math.PI * 0.88, duration: 0.6, ease: "power2.inOut", onUpdate: renderCanvas },
                    END + 8.05
                )
                .fromTo(
                    residentHomeRef.current,
                    { opacity: 0 },
                    { opacity: 1, duration: 0.7, ease: "power2.inOut", immediateRender: false },
                    END + 8.35
                )
                .call(
                    () => {
                        const forward = !serviceEntryTl.reversed();
                        setResidentNotified(forward);
                        if (forward) {
                            armHomeScrollGate();
                        } else {
                            clearHomeScrollGate();
                        }
                    },
                    null,
                    END + 9.0
                );

            // Stage 4 (service-partner): Hide resident notification, driver hands parcel to guard,
            // guard takes parcel and walks back inside the guard office,
            // while driver walks back to bike, takes a U-turn and turns left
            const returnPath = { t: 0 };
            const bikeExit = { p: 0 };
            const returnWaypoints = [...serviceWaypoints].reverse();
            const evalReturnSpline = (t) => {
                const clamped = Math.min(1, Math.max(0, t));
                const segs = returnWaypoints.length - 1;
                const scaled = clamped * segs;
                const i = Math.min(segs - 1, Math.floor(scaled));
                const u = scaled - i;
                const p0 = returnWaypoints[Math.max(0, i - 1)];
                const p1 = returnWaypoints[i];
                const p2 = returnWaypoints[i + 1];
                const p3 = returnWaypoints[Math.min(segs, i + 2)];
                const u2 = u * u;
                const u3 = u2 * u;
                const catmull = (a, b, c, d) =>
                    0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
                return {
                    x: catmull(p0.x, p1.x, p2.x, p3.x),
                    y: catmull(p0.y, p1.y, p2.y, p3.y),
                };
            };
            const returnWalk = createWalk(evalReturnSpline, { startYaw: 0.95, endYaw: Math.PI * 0.5, speedScale: 2 });
            const RETURN_START = 1.85;
            const RETURN_END = RETURN_START + returnWalk.duration;

            const serviceHandoverTl = gsap.timeline({
                paused: true,
                onUpdate: () => {
                    if (roleRef.current === "service-partner") reportProgress(4, serviceHandoverTl.progress());
                },
                onComplete: () => {
                    if (roleRef.current === "service-partner" && stage === 4) {
                        markHeroComplete(true);
                    }
                },
                onReverseComplete: () => {
                    markHeroComplete(false);
                    returnPath.t = 0;
                    bikeExit.p = 0;
                    Object.assign(carState, getDriveState(1), {
                        driver: false,
                        bagOpen: 0,
                        parcelInBag: false,
                    });
                    driverState.x = 1060;
                    driverState.y = 628;
                    driverState.yaw = 0.95;
                    driverState.scale = 0.835;
                    driverState.walkPhase = 0;
                    driverState.walkBlend = 0;
                    driverState.opacity = 1;
                    driverState.carryParcel = 1;
                    driverState.giveParcel = 0;
                    guardState.carryParcel = 0;
                    guardState.receiveParcel = 0;
                    guardState.x = 1084;
                    guardState.y = 616;
                    guardState.yaw = Math.PI * 0.88;
                    guardState.walkPhase = 0;
                    guardState.walkBlend = 0;
                    guardState.opacity = 1;
                    societyState.guardInsideOpacity = 0;
                    societyState.guardInsideX = -12;
                    societyState.guardInsideParcel = false;
                    scrollUpCooldownUntil = performance.now() + 500;
                    if (sceneRef.current) {
                        gsap.set(sceneRef.current, getCameraZoomTransform());
                    }
                    if (residentHomeRef?.current) {
                        gsap.set(residentHomeRef.current, { opacity: 1 });
                    }
                    setResidentNotified(true);
                    armHomeScrollGate();
                    renderCanvas();
                },
            });

            serviceHandoverTl
                .call(
                    () => {
                        setResidentNotified(serviceHandoverTl.reversed());
                    },
                    null,
                    0.05
                )
                .to(
                    residentHomeRef.current,
                    { opacity: 0, duration: 0.55, ease: "power2.out", overwrite: "auto" },
                    0
                )
                .fromTo(
                    guardState,
                    { yaw: Math.PI * 0.88 },
                    { yaw: Math.PI * 1.18, duration: 0.45, ease: "power2.inOut", immediateRender: false, onUpdate: renderCanvas },
                    0.25
                )
                .fromTo(
                    driverState,
                    { giveParcel: 0 },
                    { giveParcel: 1, duration: 0.65, ease: "power2.inOut", immediateRender: false, onUpdate: renderCanvas },
                    0.55
                )
                .fromTo(
                    guardState,
                    { receiveParcel: 0 },
                    { receiveParcel: 1, duration: 0.65, ease: "power2.inOut", immediateRender: false, onUpdate: renderCanvas },
                    0.55
                )
                .call(
                    () => {
                        const forward = !serviceHandoverTl.reversed();
                        driverState.carryParcel = forward ? 0 : 1;
                        guardState.carryParcel = forward ? 1 : 0;
                        renderCanvas();
                    },
                    null,
                    1.22
                )
                .to(driverState, { giveParcel: 0, duration: 0.55, ease: "power2.out", onUpdate: renderCanvas }, 1.25)
                .to(guardState, { receiveParcel: 0, duration: 0.55, ease: "power2.out", onUpdate: renderCanvas }, 1.25)
                .to(
                    guardState,
                    { yaw: Math.PI * 2, duration: 0.5, ease: "power2.inOut", onUpdate: renderCanvas },
                    1.75
                )
                .fromTo(
                    guardState,
                    { walkBlend: 0 },
                    { walkBlend: 1, duration: 0.25, ease: "power1.out", immediateRender: false, onUpdate: renderCanvas },
                    2.1
                )
                .fromTo(
                    guardState,
                    { x: 1084, y: 616, walkPhase: 0 },
                    { x: 1138, y: 611, walkPhase: Math.PI * 4, duration: 1.8, ease: "power1.inOut", immediateRender: false, onUpdate: renderCanvas },
                    2.1
                )
                .fromTo(
                    guardState,
                    { opacity: 1 },
                    { opacity: 0, duration: 0.3, ease: "power2.in", immediateRender: false, onUpdate: renderCanvas },
                    3.65
                )
                .call(
                    () => {
                        societyState.guardInsideParcel = !serviceHandoverTl.reversed();
                        renderCanvas();
                    },
                    null,
                    3.7
                )
                .fromTo(
                    societyState,
                    { guardInsideX: -12, guardInsideOpacity: 0 },
                    { guardInsideX: 0, guardInsideOpacity: 1, duration: 0.4, ease: "power2.out", immediateRender: false, onUpdate: renderCanvas },
                    3.7
                )
                .fromTo(
                    returnPath,
                    { t: 0 },
                    {
                        t: 1,
                        duration: returnWalk.duration,
                        ease: "none",
                        immediateRender: false,
                        onUpdate: () => {
                            const pose = returnWalk.sample(returnPath.t);
                            const scale = 0.88 - 0.045 * Math.min(1, Math.max(0, (673 - pose.y) / 45));
                            Object.assign(driverState, pose, { scale });
                            renderCanvas();
                        },
                    },
                    RETURN_START
                )
                .to(
                    driverState,
                    {
                        x: 996,
                        y: 670,
                        yaw: Math.PI * 0.5,
                        scale: 0.88,
                        walkBlend: 0,
                        duration: 0.55,
                        ease: "power1.inOut",
                        onUpdate: renderCanvas,
                    },
                    RETURN_END
                )
                .call(
                    () => {
                        const forward = !serviceHandoverTl.reversed();
                        carState.driver = forward;
                        driverState.opacity = forward ? 0 : 1;
                        renderCanvas();
                    },
                    null,
                    RETURN_END + 0.55
                )
                .to(
                    sceneRef.current,
                    {
                        scale: () => getCarFocusTransform(getDriveState(1)).scale,
                        x: () => getCarFocusTransform(getDriveState(1)).x,
                        y: () => getCarFocusTransform(getDriveState(1)).y,
                        duration: 1.0,
                        ease: "power2.inOut",
                    },
                    RETURN_END - 0.1
                )
                .fromTo(
                    bikeExit,
                    { p: 0 },
                    {
                        p: 1,
                        duration: 3.6,
                        ease: "none",
                        immediateRender: false,
                        onUpdate: () => {
                            Object.assign(carState, exitServiceBikeState(bikeExit.p));
                            if (sceneRef.current) {
                                gsap.set(sceneRef.current, getCarFocusTransform(carState));
                            }
                            renderCanvas();
                        },
                    },
                    RETURN_END + 0.85
                );

            const handleScrollDown = () => {
                if (!introDoneRef.current) return;
                if (stage === 0) {
                    stage = 1;
                    activeStage = 1;
                    setHeroStage(1);
                    onChangeRef.current?.(true);
                    applyDriveSpeed();
                    driveTl.play();
                } else if (stage === 1 && carReachedGate && !zoomTl.isActive()) {
                    stage = 2;
                    activeStage = 2;
                    setHeroStage(2);
                    setAtGate(false);
                    zoomTl.timeScale(1).invalidate().play();
                } else if (stage === 2 && !zoomTl.isActive() && !guardScanTl.isActive() && !serviceEntryTl.isActive() && !visitorEntryTl.isActive()) {
                    stage = 3;
                    activeStage = 2;
                    setHeroStage(3);
                    setAtComputer(false);
                    if (roleRef.current === "service-partner") {
                        serviceEntryTl.timeScale(1).play(0);
                    } else if (roleRef.current === "visitor") {
                        visitorEntryTl.timeScale(1).play(0);
                    } else {
                        guardScanTl.timeScale(1).play(0);
                    }
                } else if (
                    stage === 3 &&
                    (roleRef.current === "service-partner" || roleRef.current === "visitor") &&
                    !serviceEntryTl.isActive() &&
                    !serviceHandoverTl.isActive() &&
                    !visitorEntryTl.isActive() &&
                    !visitorApprovedTl.isActive() &&
                    performance.now() >= homeScrollUnlockAt
                ) {
                    stage = 4;
                    activeStage = roleRef.current === "visitor" ? 2 : 1;
                    setHeroStage(4);
                    clearHomeScrollGate();
                    setResidentNotified(false);
                    if (roleRef.current === "visitor") {
                        visitorEntryTl.progress(1).pause();
                        visitorApprovedTl.timeScale(1).play(0);
                    } else {
                        serviceEntryTl.progress(1).pause();
                        serviceHandoverTl.timeScale(1).play(0);
                    }
                } else if (
                    (roleRef.current === "resident" && stage === 3 && !guardScanTl.isActive() && guardScanTl.progress() >= 1) ||
                    (roleRef.current === "service-partner" && stage === 4 && !serviceHandoverTl.isActive() && serviceHandoverTl.progress() >= 1) ||
                    (roleRef.current === "visitor" && stage === 4 && !visitorApprovedTl.isActive() && visitorApprovedTl.progress() >= 1)
                ) {
                    if (onChapterEndRef.current?.(roleRef.current)) {
                        return;
                    }
                    markHeroComplete(true);
                    leavingHeroUntil = performance.now() + 1400;
                    if (leavingHeroTimer) clearTimeout(leavingHeroTimer);
                    leavingHeroTimer = setTimeout(() => {
                        leavingHeroTimer = null;
                        if (window.scrollY <= 8 && observer && !observer.isEnabled) {
                            leavingHeroUntil = 0;
                            observer.enable();
                        }
                    }, 1450);
                    observer?.disable();
                    const communityEl = document.getElementById("community");
                    if (communityEl) {
                        communityEl.scrollIntoView({ behavior: "smooth", block: "start" });
                    } else {
                        window.scrollTo({ top: rootRef.current?.offsetHeight || window.innerHeight, behavior: "smooth" });
                    }
                }
            };

            const handleScrollUp = () => {
                if (!introDoneRef.current) return;
                if (performance.now() < scrollUpCooldownUntil) return;
                if (stage === 4) {
                    stage = 3;
                    activeStage = 2;
                    setHeroStage(3);
                    markHeroComplete(false);
                    scrollUpCooldownUntil = performance.now() + 500;
                    if (roleRef.current === "visitor") {
                        visitorApprovedTl.timeScale(1.8).reverse();
                    } else {
                        serviceHandoverTl.timeScale(1.8).reverse();
                    }
                } else if (stage === 3) {
                    if (serviceHandoverTl.isActive() || visitorApprovedTl.isActive() || performance.now() < scrollUpCooldownUntil) return;
                    stage = 2;
                    activeStage = 2;
                    setHeroStage(2);
                    markHeroComplete(false);
                    scrollUpCooldownUntil = performance.now() + 500;
                    if (roleRef.current === "service-partner") {
                        serviceEntryTl.timeScale(1.8).reverse();
                    } else if (roleRef.current === "visitor") {
                        visitorEntryTl.timeScale(1.8).reverse();
                    } else {
                        guardScanTl.timeScale(1.8).reverse();
                    }
                } else if (stage === 2) {
                    if (guardScanTl.isActive() || serviceEntryTl.isActive() || visitorEntryTl.isActive() || performance.now() < scrollUpCooldownUntil) return;
                    stage = 1;
                    activeStage = 1;
                    setHeroStage(1);
                    setAtComputer(false);
                    scrollUpCooldownUntil = performance.now() + 500;
                    zoomTl.timeScale(1.8).reverse();
                } else if (stage === 1) {
                    // Do not reverse the car while camera zoom is still closing or within inertia cooldown
                    if (zoomTl.isActive() || guardScanTl.isActive() || serviceEntryTl.isActive() || visitorEntryTl.isActive() || performance.now() < scrollUpCooldownUntil) return;
                    stage = 0;
                    activeStage = 0;
                    setHeroStage(0);
                    carReachedGate = false;
                    setAtGate(false);
                    onChangeRef.current?.(false);
                    applyDriveSpeed();
                    driveTl.reverse();
                } else if (stage === 0) {
                    if (driveTl.isActive() || performance.now() < scrollUpCooldownUntil) return;
                    if (onChapterPrevRef.current?.(roleRef.current)) {
                        return;
                    }
                }
            };

            handleHeroKeyDown = (e) => {
                if (!introDoneRef.current) return;
                if (window.scrollY > 8) return;
                const tag = e.target?.tagName?.toLowerCase();
                if (tag === "input" || tag === "textarea" || tag === "select" || e.target?.isContentEditable) {
                    if (tag === "input" && e.target?.type === "radio") {
                        if (e.key === "ArrowLeft" || e.key === "ArrowRight") return;
                    } else {
                        return;
                    }
                }
                if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " " || e.key === "End") {
                    e.preventDefault();
                    handleScrollDown();
                } else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "Home") {
                    e.preventDefault();
                    handleScrollUp();
                }
            };
            window.addEventListener("keydown", handleHeroKeyDown, { passive: false });
            observer = Observer.create({
                target: window,
                type: "wheel,touch",
                wheelSpeed: -1,
                tolerance: 10,
                preventDefault: true,
                ignoreCheck: (event) => {
                    let el = event?.target;
                    while (el && el !== document.body && el !== document.documentElement) {
                        if (el instanceof HTMLElement) {
                            const overflowY = window.getComputedStyle(el).overflowY;
                            if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight + 1) {
                                return true;
                            }
                        }
                        el = el.parentElement;
                    }
                    return false;
                },
                onUp: handleScrollDown,
                onDown: handleScrollUp,
            });
            handleWindowScroll();

            restartRef.current = (nextRole) => {
                clearLeavingHero();
                wasScrolledPastHero = false;
                setScrolledPastHero(false);
                markHeroComplete(false);
                reportProgress(0, 0);
                if (window.scrollY > 0) {
                    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                }
                observer?.enable();
                if (typeof nextRole === "string") {
                    roleRef.current = nextRole;
                }
                guardScanTl.pause(0);
                serviceEntryTl.pause(0);
                serviceHandoverTl.pause(0);
                visitorEntryTl.pause(0);
                visitorApprovedTl.pause(0);
                zoomTl.pause(0);
                driveTl.pause(0);

                drive.u = 0;
                carEnter.p = 0;
                servicePath.t = 0;
                visitorPath.t = 0;
                visitorReturnPath.t = 0;
                returnPath.t = 0;
                bikeExit.p = 0;
                previewAnim.t = 0;
                computerLogAnim.t = 0;
                mobileAnim.t = 0;

                Object.assign(carState, getDriveState(0), { indicator: 0, driver: true, doorOpen: 0, bagOpen: 0, parcelInBag: false });
                Object.assign(driverState, {
                    x: 995,
                    y: 664,
                    yaw: Math.PI * 0.5,
                    scale: 0.88,
                    walkPhase: 0,
                    walkBlend: 0,
                    opacity: 0,
                    reachBag: 0,
                    carryParcel: 0,
                    giveParcel: 0,
                    crouch: 0,
                    closeDoor: 0,
                    greet: 0,
                });
                Object.assign(guardState, {
                    x: 1136,
                    y: 612,
                    yaw: Math.PI,
                    scale: 0.92,
                    walkPhase: 0,
                    walkBlend: 1,
                    opacity: 0,
                    photo: 0,
                    phoneFlash: true,
                    carryParcel: 0,
                    receiveParcel: 0,
                });
                Object.assign(societyState, {
                    guardInsideOpacity: 1,
                    guardInsideX: 0,
                    guardInsideParcel: false,
                    scanOpacity: 0,
                    scanScale: 0.35,
                    barrierVerified: false,
                    barrierOpen: 0,
                });

                carReachedGate = false;
                lastPhase = "idle";
                lastLogAdded = false;
                lastMobileStep = "home";
                scrollUpCooldownUntil = 0;

                gsap.set(copyRef.current, { opacity: 1, y: 0 });
                gsap.set(previewRef.current, { opacity: 0, y: 20, scale: 0.94 });
                gsap.set(logCardRef.current, { opacity: 0, x: -24, scale: 0.96 });
                gsap.set(computerRef.current, { opacity: 0, y: 24, scale: 0.92 });
                if (mobileRef?.current) {
                    gsap.set(mobileRef.current, { opacity: 0, y: 20, scale: 0.92 });
                }
                if (residentHomeRef?.current) {
                    gsap.set(residentHomeRef.current, { opacity: 0 });
                }
                gsap.set(sceneRef.current, { transformOrigin: "0 0", ...getCarFocusTransform(carState) });

                setAtGate(false);
                setAtComputer(false);
                setLogAdded(false);
                clearHomeScrollGate();
                setResidentNotified(false);
                setPreviewState({ active: false, phase: "idle", scanProgress: 0 });
                setMobileState({ active: false, step: "home", scanProgress: 0 });
                renderCanvas();

                stage = 1;
                activeStage = 1;
                setHeroStage(1);
                onChangeRef.current?.(true);
                applyDriveSpeed();
                driveTl.play(0);
            };

            fastCompleteRef.current = () => {
                clearLeavingHero();
                clearHomeScrollGate();
                scrollUpCooldownUntil = 0;
                wasScrolledPastHero = true;
                setScrolledPastHero(true);
                observer?.disable();

                const role = roleRef.current;
                const finalStage = getTotalStages(role);

                // Speed up any currently running timeline so it finishes swiftly, or jump completed state cleanly
                const allTimelines = [
                    driveTl,
                    zoomTl,
                    guardScanTl,
                    serviceEntryTl,
                    serviceHandoverTl,
                    visitorEntryTl,
                    visitorApprovedTl,
                ];
                allTimelines.forEach((tl) => {
                    if (tl.isActive()) {
                        tl.timeScale(10);
                    }
                    tl.pause(tl.duration(), true);
                });

                // Place world actors cleanly in their completed end-of-hero state
                drive.u = 1;
                carEnter.p = 1;
                previewAnim.t = 1;
                computerLogAnim.t = 1;
                mobileAnim.t = 1;
                carReachedGate = true;

                if (role === "service-partner") {
                    Object.assign(carState, exitServiceBikeState(1), {
                        driver: true,
                        bagOpen: 0,
                        parcelInBag: false,
                    });
                    driverState.opacity = 0;
                    societyState.barrierOpen = 0;
                    societyState.guardInsideParcel = true;
                } else {
                    Object.assign(carState, getEnterSocietyState(1), {
                        driver: true,
                        doorOpen: 0,
                    });
                    driverState.opacity = 0;
                    societyState.barrierOpen = 0;
                }

                guardState.opacity = 0;
                guardState.photo = 0;
                guardState.carryParcel = 0;
                guardState.receiveParcel = 0;
                societyState.guardInsideOpacity = 1;
                societyState.guardInsideX = 0;
                societyState.scanOpacity = 0;
                societyState.barrierVerified = true;

                gsap.set(copyRef.current, { opacity: 0, y: -18 });
                gsap.set(previewRef.current, { opacity: 0 });
                gsap.set(logCardRef.current, { opacity: 0 });
                gsap.set(computerRef.current, { opacity: 0 });
                if (mobileRef?.current) {
                    gsap.set(mobileRef.current, { opacity: 0 });
                }
                if (residentHomeRef?.current) {
                    gsap.set(residentHomeRef.current, { opacity: 0 });
                }
                gsap.set(sceneRef.current, { transformOrigin: "0 0", ...getCarFocusTransform(carState) });
                renderCanvas();

                stage = finalStage;
                activeStage = 1;
                setHeroStage(finalStage);
                setAtGate(false);
                setAtComputer(false);
                setLogAdded(false);
                setResidentNotified(false);
                setPreviewState({ active: false, phase: "idle", scanProgress: 0 });
                setMobileState({ active: false, step: "home", scanProgress: 0 });
                onChangeRef.current?.(true);
                markHeroComplete(true);
                setScrollProgress(1);
            };
        }, rootRef);

        return () => {
            disposed = true;
            restartRef.current = null;
            fastCompleteRef.current = null;
            if (mobileRafId) {
                cancelAnimationFrame(mobileRafId);
                mobileRafId = 0;
            }
            clearLeavingHero();
            clearHomeScrollGate();
            window.removeEventListener("resize", syncAll);
            window.removeEventListener("scroll", handleWindowScroll);
            rootResizeObserver?.disconnect();
            if (handleHeroKeyDown) window.removeEventListener("keydown", handleHeroKeyDown);
            observer?.kill();
            gCtx.revert();
        };
    }, [rootRef, sceneRef, copyRef, canvasRef, previewRef, previewCanvasRef, logCardRef, computerRef, mobileRef, mobileCanvasRef, residentHomeRef]);

    return {
        atGate,
        atComputer,
        previewState,
        logAdded,
        mobileState,
        residentNotified,
        homeScrollReady,
        heroStage,
        totalStages: getTotalStages(selectedRole),
        heroComplete,
        scrollProgress,
        restartFromStart: (nextRole) => restartRef.current?.(nextRole),
    };
}
