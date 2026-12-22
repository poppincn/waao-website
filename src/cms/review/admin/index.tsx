import Activity from "./Activity";
import Agents from "./Agents";
import EditorPanel from "./EditorPanel";
import EntryActivity from "./EntryActivity";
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
    "/visits": Visits
};

export const widgets = { waiting: Waiting };

const collections = ["pages", "posts"];
export const contentEditorPanels = [
    { id: "review", title: t.review, component: EditorPanel, collections, order: 0 },
    { id: "activity", title: t.activity, component: EntryActivity, collections, order: 1 }
];
