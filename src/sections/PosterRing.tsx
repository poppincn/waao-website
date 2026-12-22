import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { useInView, type MotionValue } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { DoubleSide, MathUtils, type Group, type Mesh, type Texture } from "three";
import { usePosterTextures, type Poster } from "./poster-textures";

interface RingProps {
    posters: Poster[];
    progress: MotionValue<number>;
    // 贴图就绪（true）与卸载（false）：外层据此淡入画布
    onReady: (ready: boolean) => void;
    onOpen: (index: number) => void;
    // WebGL 上下文丢失（显存吃紧、GPU 进程重启时可能发生）：交给外层退回普通海报网格
    onLost: () => void;
}

interface RingInternals {
    host: RefObject<HTMLDivElement | null>;
    onHover: (index: number | null) => void;
    // 刚拖动过就不算点击
    consumeDrag: () => boolean;
}

const radius = 4.4;
const height = 2.1;
const ink = "#0d0b10";

interface Drag {
    startX: number;
    lastX: number;
    moved: boolean;
}

// 贴图最高 1024 像素：正对、悬停放大的海报约占画布高度的一半，画布最高 1.5 倍像素，1080p 屏上约 840 物理像素
const maxTexture = 1024;

// 全部海报围成一圈：滚动带着转，也可以按住拖动；靠后的海报沉进雾里
function Ring({
    posters,
    progress,
    onOpen,
    host,
    onHover,
    consumeDrag,
    textures
}: Pick<RingProps, "posters" | "progress" | "onOpen"> & RingInternals & { textures: (Texture | null)[] }) {
    const group = useRef<Group>(null);
    const meshes = useRef<(Mesh | null)[]>([]);
    const hovered = useRef<number | null>(null);
    const spin = useRef({ drag: 0, velocity: 0 });

    // 拖动：在宿主元素上监听，松手后带一点惯性
    useEffect(() => {
        const element = host.current;
        if (!element) return;
        let drag: Drag | null = null;
        const down = (event: PointerEvent) => {
            drag = { startX: event.clientX, lastX: event.clientX, moved: false };
        };
        const move = (event: PointerEvent) => {
            if (!drag) return;
            const delta = event.clientX - drag.lastX;
            drag.lastX = event.clientX;
            if (Math.abs(event.clientX - drag.startX) > 6) drag.moved = true;
            spin.current.drag += delta * 0.006;
            spin.current.velocity = delta * 0.006;
        };
        const up = () => {
            if (drag?.moved) element.dataset.dragged = "true";
            drag = null;
        };
        element.addEventListener("pointerdown", down);
        window.addEventListener("pointermove", move, { passive: true });
        window.addEventListener("pointerup", up);
        return () => {
            element.removeEventListener("pointerdown", down);
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
        };
    }, [host]);

    useFrame((_, delta) => {
        const ring = group.current;
        if (!ring) return;
        spin.current.velocity *= 0.92;
        spin.current.drag += spin.current.velocity;
        const target = -progress.get() * Math.PI * 1.6 + spin.current.drag;
        ring.rotation.y = MathUtils.damp(ring.rotation.y, target, 4, delta);
        meshes.current.forEach((mesh, index) => {
            if (!mesh) return;
            const scale = hovered.current === index ? 1.08 : 1;
            mesh.scale.setScalar(MathUtils.damp(mesh.scale.x, scale, 8, delta));
        });
    });

    const setHover = (index: number | null) => {
        hovered.current = index;
        onHover(index);
    };

    return (
        <group ref={group} rotation={[0.06, 0, 0]}>
            {posters.map((poster, index) => {
                const angle = (index / posters.length) * Math.PI * 2;
                const width = (height * poster.image.width) / poster.image.height;
                return (
                    <mesh
                        key={index}
                        ref={mesh => {
                            meshes.current[index] = mesh;
                        }}
                        position={[Math.sin(angle) * radius, 0, Math.cos(angle) * radius]}
                        rotation={[0, angle, 0]}
                        onPointerOver={(event: ThreeEvent<PointerEvent>) => {
                            event.stopPropagation();
                            setHover(index);
                        }}
                        onPointerOut={() => setHover(null)}
                        onClick={(event: ThreeEvent<MouseEvent>) => {
                            event.stopPropagation();
                            if (!consumeDrag()) onOpen(index);
                        }}
                    >
                        <planeGeometry args={[width, height]} />
                        {textures[index] ? (
                            <meshBasicMaterial map={textures[index]} side={DoubleSide} toneMapped={false} />
                        ) : (
                            <meshBasicMaterial color="#17131f" side={DoubleSide} />
                        )}
                    </mesh>
                );
            })}
        </group>
    );
}

// 电脑屏常见 2 倍、1.5 倍像素：画布按满像素渲染再叠多重采样，单这一块就要几百 MB 显存。
// 最高按 1.5 倍渲染；1.5 倍及以上的屏像素已够细，不再开多重采样
const pixelRatio = typeof window === "undefined" ? 1 : window.devicePixelRatio;
const maxDpr = 1.5;
const antialias = pixelRatio < maxDpr;

export default function PosterRing({ posters, progress, onReady, onOpen, onLost }: RingProps) {
    const host = useRef<HTMLDivElement>(null);
    const visible = useInView(host);
    const textures = usePosterTextures(posters, maxTexture);
    // 滚远后卸载时 R3F 会主动释放上下文，同样触发 webglcontextlost，那不算出错
    const disposed = useRef(false);
    const onHover = useCallback((index: number | null) => {
        const element = host.current;
        if (!element) return;
        // 悬停在海报上显示播放图标（点开看大图），其余位置是普通光标
        if (index === null) delete element.dataset.cursor;
        else element.dataset.cursor = "play";
    }, []);
    const consumeDrag = useCallback(() => {
        const element = host.current;
        if (!element?.dataset.dragged) return false;
        delete element.dataset.dragged;
        return true;
    }, []);

    useEffect(() => {
        if (!textures) return;
        onReady(true);
        return () => onReady(false);
    }, [textures, onReady]);

    // 用布局副作用：卸载时它比 Canvas 内部释放上下文更早执行，丢失事件到来前标记已经立好
    useLayoutEffect(() => {
        disposed.current = false;
        return () => {
            disposed.current = true;
        };
    }, []);

    return (
        <div
            ref={host}
            style={{ width: "100%", height: "100%", touchAction: "pan-y" }}
            onPointerDown={() => {
                if (host.current) delete host.current.dataset.dragged;
            }}
        >
            {/* 不在视口里时按需渲染：挂载时先画一帧（编译着色器、上传贴图），滚进视口直接就是画好的 */}
            {textures && (
                <Canvas
                    frameloop={visible ? "always" : "demand"}
                    dpr={[1, maxDpr]}
                    camera={{ position: [0, 0.9, 12], fov: 32 }}
                    // 不要求独立显卡：双显卡的笔记本切换显卡时整屏会闪黑一下，集成显卡画这个环也足够
                    gl={{ antialias, alpha: true }}
                    onCreated={({ camera, gl }) => {
                        camera.lookAt(0, 0, 0);
                        gl.domElement.addEventListener("webglcontextlost", event => {
                            if (disposed.current) return;
                            event.preventDefault();
                            onLost();
                        });
                    }}
                >
                    <fog attach="fog" args={[ink, 9, 17]} />
                    <Ring
                        posters={posters}
                        progress={progress}
                        onOpen={onOpen}
                        textures={textures}
                        host={host}
                        onHover={onHover}
                        consumeDrag={consumeDrag}
                    />
                </Canvas>
            )}
        </div>
    );
}
