import Activity from "./Activity";
import Agents from "./Agents";
import Editor from "./edit/Editor";
import OpenOnPage, { OnPageLink } from "./edit/OpenOnPage";
import EditorPanel from "./EditorPanel";
import EntryActivity from "./EntryActivity";
import Guide from "./Guide";
import Review from "./Review";
import Search from "./Search";
import { t } from "./strings";
import Visits from "./Visits";
import Waiting from "./Waiting";

export const pages = {
    "/submissions": Review,
    "/activity": Activity,
    "/agents": Agents,
    "/search": Search,
    "/visits": Visits,
    "/guide": Guide,
    // 不在菜单里：从页面列表、编辑器右侧或网页上的「编辑此页」进来
    "/edit": Editor
};

export const widgets = { waiting: Waiting };

const collections = ["pages", "posts"];
export const contentEditorPanels = [
    { id: "on-page", title: t.onPage, component: OpenOnPage, collections: ["pages"], order: -1 },
    { id: "review", title: t.review, component: EditorPanel, collections, order: 0 },
    { id: "activity", title: t.activity, component: EntryActivity, collections, order: 1 }
];

export const contentListColumns = [
    { id: "on-page", label: t.onPage, cell: OnPageLink, collections: ["pages"], order: 0 }
];
