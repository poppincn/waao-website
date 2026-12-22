// 手机体感：陀螺仪倾斜（全站共用一份监听）与震动反馈。
// 倾斜量归一到 -1…1，以拿起手机时的角度为零点，并缓慢回正，换个姿势拿着也不会一直偏在一边。
// 电脑上没有陀螺仪，用鼠标位置模拟，方便在电脑上预览。
import { motionValue, type MotionValue } from "motion/react";
import {
    useRef,
    useSyncExternalStore,
    type MouseEvent as ReactMouseEvent,
    type PointerEvent as ReactPointerEvent
} from "react";

export const tiltX: MotionValue<number> = motionValue(0);
export const tiltY: MotionValue<number> = motionValue(0);

type PermissionRequest = () => Promise<"granted" | "denied">;
type OrientationWithPermission = typeof DeviceOrientationEvent & { requestPermission?: PermissionRequest };

type State = "idle" | "needs-permission" | "on" | "unsupported";

let state: State = "idle";
const listeners = new Set<() => void>();
const setState = (next: State) => {
    state = next;
    listeners.forEach(listener => listener());
};

const clamp = (value: number) => Math.max(-1, Math.min(1, value));
const range = 22; // 倾斜 22° 即到头

let base: { beta: number; gamma: number } | null = null;

function onOrientation(event: DeviceOrientationEvent) {
    if (event.beta === null || event.gamma === null) return;
    if (!base) base = { beta: event.beta, gamma: event.gamma };
    // 零点慢慢跟上当前姿势（约 3 秒回正一半）
    base.beta += (event.beta - base.beta) * 0.004;
    base.gamma += (event.gamma - base.gamma) * 0.004;
    tiltX.set(clamp((event.gamma - base.gamma) / range));
    tiltY.set(clamp((event.beta - base.beta) / range));
}

function onPointer(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    tiltX.set(clamp((event.clientX / window.innerWidth) * 2 - 1));
    tiltY.set(clamp((event.clientY / window.innerHeight) * 2 - 1));
}

function start() {
    if (state !== "idle" || typeof window === "undefined") return;
    // 系统开启「减少动态效果」时画面不跟着手机倾斜，也不显示「开启体感」
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setState("unsupported");
    window.addEventListener("pointermove", onPointer, { passive: true });
    const orientation = window.DeviceOrientationEvent as OrientationWithPermission | undefined;
    if (!orientation) return setState("unsupported");
    // 先直接监听：安卓（含微信）马上就有数据。iOS 13 起要在点按里请求授权（微信内置浏览器同样），
    // 有授权接口、又迟迟收不到数据时，才显示「开启体感」按钮
    window.addEventListener("deviceorientation", onOrientation);
    window.setTimeout(() => {
        if (base) setState("on");
        else if (typeof orientation.requestPermission === "function" && matchMedia("(pointer: coarse)").matches)
            setState("needs-permission");
        else setState("unsupported");
    }, 800);
}

/** 必须在点按事件里调用 */
export async function enableTilt(): Promise<void> {
    const orientation = window.DeviceOrientationEvent as OrientationWithPermission | undefined;
    try {
        const answer = await orientation?.requestPermission?.();
        setState(answer === "granted" ? "on" : "unsupported");
    } catch {
        setState("unsupported");
    }
}

export function useTiltState(): State {
    return useSyncExternalStore(
        listener => {
            start();
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        () => state,
        () => "idle"
    );
}

/** 轻震一下：只有安卓支持，iOS 上静默无效。浏览器要求先点过页面，没点过就震会报错 */
export function buzz(pattern: number | number[] = 8) {
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(pattern);
}

/**
 * 点按：按下与抬起几乎在同一处、时间够短才算。拖动、滑动之后抬手不会误触发（motion 的 onTap 在拖动后仍会触发）。
 * 键盘的 Enter/空格走 onClick（detail 为 0），指针的点击交给 pointerup，两者不会重复。
 */
export function useTap(onTap: () => void) {
    const start = useRef<{ x: number; y: number; time: number } | null>(null);
    return {
        onPointerDown: (event: ReactPointerEvent) => {
            start.current = { x: event.clientX, y: event.clientY, time: event.timeStamp };
        },
        onPointerUp: (event: ReactPointerEvent) => {
            const begin = start.current;
            start.current = null;
            if (!begin) return;
            const moved = Math.hypot(event.clientX - begin.x, event.clientY - begin.y);
            if (moved < 10 && event.timeStamp - begin.time < 500) onTap();
        },
        onPointerCancel: () => {
            start.current = null;
        },
        onClick: (event: ReactMouseEvent) => {
            if (event.detail === 0) onTap();
        }
    };
}
