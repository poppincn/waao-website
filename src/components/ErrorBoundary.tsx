import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
    fallback: ReactNode | ((error: Error) => ReactNode);
    onError?: (error: Error) => void;
    children: ReactNode;
}

// 局部出错时只换掉这一块（例如 3D 海报环退回普通海报条），不让整页跟着卸载变成黑屏
export default class ErrorBoundary extends Component<Props, { error: Error | null }> {
    state: { error: Error | null } = { error: null };

    static getDerivedStateFromError(error: Error) {
        return { error };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error(error, info.componentStack);
        this.props.onError?.(error);
    }

    render() {
        const { error } = this.state;
        if (!error) return this.props.children;
        const { fallback } = this.props;
        return typeof fallback === "function" ? fallback(error) : fallback;
    }
}
