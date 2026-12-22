const paths = {
    back: "M15 18l-6-6 6-6",
    up: "M12 19V5M6 11l6-6 6 6",
    down: "M12 5v14M6 13l6 6 6-6",
    copy: "M9 9h11v11H9zM5 15H4V4h11v1",
    remove: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
    add: "M12 5v14M5 12h14",
    undo: "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3",
    redo: "M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3",
    open: "M9 6l6 6-6 6",
    desktop: "M3 5h18v11H3zM8 20h8M12 16v4",
    phone: "M7 3h10v18H7zM11 18h2"
};

export type IconName = keyof typeof paths;

export const Icon = ({ name }: { name: IconName }) => (
    <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d={paths[name]} />
    </svg>
);
