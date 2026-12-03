/** localStorage key for the dashboard's light/dark choice. */
export const THEME_KEY = "tessera-dashboard-theme";

/**
 * Runs from the root layout's <head> on a full page load, so a dark preference
 * doesn't flash light. It lives there rather than in the dashboard layout
 * because React never runs a <script> it renders on the client, and warns when
 * a client navigation renders one. Dark mode is dashboard-only: other paths are
 * left alone. The .arc root doesn't exist yet when this runs, so a
 * MutationObserver tags it as soon as the parser inserts it, before first paint.
 * After that, ThemeToggle (theme.tsx) keeps everything in step.
 */
export const THEME_SCRIPT = `try{if(/^\\/dashboard(\\/|$)/.test(location.pathname)&&localStorage.getItem("${THEME_KEY}")==="dark"){var h=document.documentElement;h.classList.add("dark");h.dataset.theme="dark";var t=function(){var a=document.querySelector("[data-arc-root]");if(a){a.dataset.theme="dark";return true}return false};if(!t()){var o=new MutationObserver(function(){if(t())o.disconnect()});o.observe(h,{childList:true,subtree:true});document.addEventListener("DOMContentLoaded",function(){o.disconnect()})}}}catch(e){}`;
