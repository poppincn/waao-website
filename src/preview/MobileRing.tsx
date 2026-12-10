import { Canvas, useFrame, useLoader, type ThreeEvent } from "@react-three/fiber";
import { useInView } from "motion/react";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { DoubleSide, MathUtils, SRGBColorSpace, TextureLoader, type Group, type Mesh, type Texture } from "three";
import { posters } from "../content/media";
import { posterUrls, prepare } from "../sections/poster-textures";
import { buzz, tiltX, tiltY } from "./sense";

interface RingProps {
    onReady: () => void;
    onOpen: (index: number) => void;
    onFront: (index: number) => void;
}

const radius = 3.6;
const height = 2.6;
const step = (Math.PI * 2) / posters.length;
const ink = "#0d0b10";

function tune(texture: Texture) {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
}

interface Spin {
    angle: number;
    velocity: number;
    target: number | null;
    dragging: boolean;
    moved: boolean;
    lastX: number;
    startX: number;
    idleSince: number;
    front: number;
}

// 手机上的海报环：手指左右拨动，松手后带惯性，停稳时吸附到正对的那张；闲置时每隔几秒自己转一格
function Ring({ onReady, onOpen, onFront, host }: RingProps & { host: RefObject<HTMLDivElement | null> }) {
    const loaded = useLoader(TextureLoader, posterUrls, prepare);
    const textures = useMemo(() => loaded.map(tune), [loaded]);
    const group = useRef<Group>(null);
    const meshes = useRef<(Mesh | null)[]>([]);
    const spin = useRef<Spin>({
        angle: 0,
        velocity: 0,
        target: 0,
        dragging: false,
        moved: false,
        lastX: 0,
        startX: 0,
        idleSince: 0,
        front: 0
    });

    useEffect(() => onReady(), [onReady]);

    useEffect(() => {
        const element = host.current;
        if (!element) return;
        const state = spin.current;
        const down = (event: PointerEvent) => {
            state.dragging = true;
            state.moved = false;
            state.target = null;
            state.lastX = state.startX = event.clientX;
        };
        const move = (event: PointerEvent) => {
            if (!state.dragging) return;
            const delta = event.clientX - state.lastX;
            state.lastX = event.clientX;
            if (Math.abs(event.clientX - state.startX) > 6) state.moved = true;
            const turn = (delta / element.clientWidth) * Math.PI * 0.9;
            state.angle += turn;
            state.velocity = turn;
        };
        const up = () => {
            if (!state.dragging) return;
            state.dragging = false;
            state.idleSince = performance.now();
            // 按松手时的速度往前多转一段，再吸附到最近的一张
            const coast = state.angle + state.velocity * 14;
            state.target = Math.round(coast / step) * step;
            state.velocity = 0;
        };
        element.addEventListener("pointerdown", down);
        window.addEventListener("pointermove", move, { passive: true });
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", up);
        return () => {
            element.removeEventListener("pointerdown", down);
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            window.removeEventListener("pointercancel", up);
        };
    }, [host]);

    useFrame(({ camera }, delta) => {
        const ring = group.current;
        if (!ring) return;
        const state = spin.current;
        const now = performance.now();
        if (!state.dragging) {
            if (state.target === null) state.target = Math.round(state.angle / step) * step;
            if (now - state.idleSince > 3200) {
                state.target -= step;
                state.idleSince = now;
            }
            state.angle = MathUtils.damp(state.angle, state.target, 5, delta);
        }
        ring.rotation.y = state.angle;
        // 倾斜手机：环整体俯仰，镜头左右平移
        ring.rotation.x = MathUtils.damp(ring.rotation.x, 0.08 + tiltY.get() * 0.14, 6, delta);
        camera.position.x = MathUtils.damp(camera.position.x, tiltX.get() * 0.9, 6, delta);
        camera.lookAt(0, 0, 0);

        const front = ((-Math.round(state.angle / step) % posters.length) + posters.length) % posters.length;
        if (front !== state.front) {
            state.front = front;
            onFront(front);
            buzz(6);
        }
        meshes.current.forEach((mesh, index) => {
            if (!mesh) return;
            const scale = index === front ? 1.08 : 0.94;
            mesh.scale.setScalar(MathUtils.damp(mesh.scale.x, scale, 6, delta));
        });
    });

    return (
        <group ref={group}>
            {posters.map((poster, index) => {
                const angle = index * step;
                const width = (height * poster.image.width) / poster.image.height;
                return (
                    <mesh
                        key={poster.title}
                        ref={mesh => {
                            meshes.current[index] = mesh;
                        }}
                        position={[Math.sin(angle) * radius, 0, Math.cos(angle) * radius]}
                        rotation={[0, angle, 0]}
                        onClick={(event: ThreeEvent<MouseEvent>) => {
                            event.stopPropagation();
                            if (!spin.current.moved) onOpen(index);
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

export default function MobileRing(props: RingProps) {
    const host = useRef<HTMLDivElement>(null);
    const visible = useInView(host);
    return (
        <div ref={host} style={{ width: "100%", height: "100%", touchAction: "pan-y" }}>
            <Canvas
                frameloop={visible ? "always" : "demand"}
                dpr={[1, 2]}
                camera={{ position: [0, 0.5, 9.4], fov: 40 }}
                gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
            >
                <fog attach="fog" args={[ink, 7, 14]} />
                <Ring {...props} host={host} />
            </Canvas>
        </div>
    );
}
