import React from "react";
import ReactDOM from "react-dom/client";
import WebApp from "./WebApp";
import { installSilkTouch } from "@/lib/silkTouch";
import "../styles/globals.css";
import "../styles/glass.css";
import "./web.css";

installSilkTouch();
ReactDOM.createRoot(document.getElementById("root")).render(<WebApp />);
