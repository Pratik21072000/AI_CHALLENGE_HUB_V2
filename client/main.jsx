import { createRoot } from "react-dom/client";
import App from "./App";
import "./utils/initMSSQL";
import "./utils/apiTroubleshoot";

const container = document.getElementById("root");
const root = createRoot(container);
root.render(<App />);
