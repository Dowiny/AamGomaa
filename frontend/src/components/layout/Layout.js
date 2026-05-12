import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import TopNav from "./TopNav";
import Footer from "./Footer";
export default function Layout({ children }) {
    return (_jsxs("div", { className: "min-h-screen flex flex-col", children: [_jsx(TopNav, {}), _jsx("main", { className: "flex-1", children: children }), _jsx(Footer, {})] }));
}
