import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { useInView } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { CanvasTexture, DoubleSide, MathUtils, SRGBColorSpace, type Group, type Mesh, type Texture } from "three";
import { posters } from "../content/media";
import { media } from "../lib/media";
import { buzz, tiltX, tiltY } from "../lib/sense";

interface RingProps {
    onReady: () => void;
    onOpen: (index: number) => void;
    onFront: (index: number) => void;
    // WebGL 上下文丢失（手机显存吃紧时可能发生）：交给外层退回普通海报条
    onLost: () => void;
}

const radius = 3.6;
const height = 2.6;
const step = (Math.PI * 2) / posters.length;
const ink = "#0d0b10";

// 贴图最高 768 像素：正对的海报在手机上约 600 物理像素高，原图（最高 1800）只会白占显存
const maxTexture = 768;

/**
 * 贴图自己加载，不走 useLoader：一张失败（网络、跨域）只让这张显示成色块，不会抛错卸掉整页。
 * 地址加 ?gl 参数，与页面里 <img> 的非跨域请求分开缓存：TOS 的跨域响应不带 Vary: Origin，
 * Safari 可能拿非跨域的缓存去回应跨域请求，贴图因此读不到。
 */
async function loadPoster(src: string): Promise<Texture | null> {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = `${media(src)}?gl=1`;
    try {
        await image.decode();
    } catch {
        return null;
    }
    const scale = Math.min(1, maxTexture / image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
}

function usePosterTextures(): (Texture | null)[] | null {
    const [textures, setTextures] = useState<(Texture | null)[] | null>(null);
    useEffect(() => {
        let alive = true;
        let loaded: (Texture | null)[] = [];
        void Promise.all(posters.map(poster => loadPoster(poster.image.src))).then(result => {
            loaded = result;
            if (alive) setTextures(result);
            else result.forEach(texture => texture?.dispose());
        });
        return () => {
            alive = false;
            loaded.forEach(texture => texture?.dispose());
        };
    }, []);
    return textures;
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
function Ring({
    textures,
    onOpen,
    onFront,
    host
}: Omit<RingProps, "onReady" | "onLost"> & { textures: (Texture | null)[]; host: RefObject<HTMLDivElement | null> }) {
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

export default function MobileRing({ onReady, onLost, onOpen, onFront }: RingProps) {
    const host = useRef<HTMLDivElement>(null);
    const visible = useInView(host);
    const textures = usePosterTextures();
    // 滚远后卸载时 R3F 会主动释放上下文，同样触发 webglcontextlost，那不算出错
    const disposed = useRef(false);

    useEffect(() => {
        if (textures) onReady();
    }, [textures, onReady]);

    // 用布局副作用：卸载时它比 Canvas 内部释放上下文更早执行，丢失事件到来前标记已经立好
    useLayoutEffect(() => {
        disposed.current = false;
        return () => {
            disposed.current = true;
        };
    }, []);

    return (
        <div ref={host} style={{ width: "100%", height: "100%", touchAction: "pan-y" }}>
            {textures && (
                <Canvas
                    frameloop={visible ? "always" : "demand"}
                    dpr={[1, 1.75]}
                    camera={{ position: [0, 0.5, 9.4], fov: 40 }}
                    gl={{ antialias: true, alpha: true }}
                    onCreated={({ gl }) =>
                        gl.domElement.addEventListener("webglcontextlost", event => {
                            if (disposed.current) return;
                            event.preventDefault();
                            onLost();
                        })
                    }
                >
                    <fog attach="fog" args={[ink, 7, 14]} />
                    <Ring textures={textures} onOpen={onOpen} onFront={onFront} host={host} />
                </Canvas>
            )}
        </div>
    );
}
