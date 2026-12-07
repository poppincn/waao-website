import { Canvas, useFrame, useLoader, type ThreeEvent } from "@react-three/fiber";
import { useInView, type MotionValue } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, type RefObject } from "react";
import { DoubleSide, MathUtils, SRGBColorSpace, TextureLoader, type Group, type Mesh, type Texture } from "three";
import { posters } from "../content/media";
import { media } from "../lib/media";

interface RingProps {
    progress: MotionValue<number>;
    onReady: () => void;
    onOpen: (index: number) => void;
    cursorLabel: string;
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

// 十二张海报围成一圈：滚动带着转，也可以按住拖动；靠后的海报沉进雾里
// TOS 上的图片跨域，贴图需要 CORS；桶里要放行站点域名
function prepare(loader: TextureLoader) {
    loader.setCrossOrigin("anonymous");
}

function tune(texture: Texture) {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
}

function Ring({
    progress,
    onReady,
    onOpen,
    host,
    onHover,
    consumeDrag
}: Omit<RingProps, "cursorLabel"> & RingInternals) {
    const urls = useMemo(() => posters.map(poster => media(poster.image.src)), []);
    const loaded = useLoader(TextureLoader, urls, prepare);
    const textures = useMemo(() => loaded.map(tune), [loaded]);
    const group = useRef<Group>(null);
    const meshes = useRef<(Mesh | null)[]>([]);
    const hovered = useRef<number | null>(null);
    const spin = useRef({ drag: 0, velocity: 0 });

    useEffect(() => onReady(), [onReady]);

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
                        key={poster.title}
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
                        <meshBasicMaterial map={textures[index]} side={DoubleSide} toneMapped={false} />
                    </mesh>
                );
            })}
        </group>
    );
}

export default function PosterRing({ cursorLabel, ...props }: RingProps) {
    const host = useRef<HTMLDivElement>(null);
    const visible = useInView(host);
    const onHover = useCallback(
        (index: number | null) => {
            const element = host.current;
            if (!element) return;
            if (index === null) delete element.dataset.cursor;
            else element.dataset.cursor = cursorLabel;
            // 悬停在海报上时交给自定义光标（global.css 会隐藏系统光标），其余位置显示抓手
            element.style.cursor = index === null ? "grab" : "";
        },
        [cursorLabel]
    );
    const consumeDrag = useCallback(() => {
        const element = host.current;
        if (!element?.dataset.dragged) return false;
        delete element.dataset.dragged;
        return true;
    }, []);

    return (
        <div
            ref={host}
            style={{ width: "100%", height: "100%", cursor: "grab", touchAction: "pan-y" }}
            onPointerDown={() => {
                if (host.current) delete host.current.dataset.dragged;
            }}
        >
            <Canvas
                frameloop={visible ? "always" : "never"}
                dpr={[1, 2]}
                camera={{ position: [0, 0.9, 12], fov: 32 }}
                gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
                onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
            >
                <fog attach="fog" args={[ink, 9, 17]} />
                <Ring {...props} host={host} onHover={onHover} consumeDrag={consumeDrag} />
            </Canvas>
        </div>
    );
}
