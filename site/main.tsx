import "./index.css";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./App";

const root = document.getElementById("app")!;
const app = <App locale={document.documentElement.lang === "es" ? "es" : "en"} />;
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
