/** localStorage key for the site's light/dark choice (named before the homepage had dark mode). */
export const THEME_KEY = "tessera-dashboard-theme";

/**
 * Runs from the root layout's <head> on a full page load, so a dark preference
 * doesn't flash light. It lives there rather than in the dashboard layout
 * because React never runs a <script> it renders on the client, and warns when
 * a client navigation renders one. It applies on every page: the dashboard and
 * the homepage share one choice. The .arc roots don't exist yet when this runs,
 * so a MutationObserver tags each one as the parser inserts it, before first paint.
 * After that, ThemeToggle (theme.tsx) keeps everything in step.
 */
export const THEME_SCRIPT = `try{if(localStorage.getItem("${THEME_KEY}")==="dark"){var h=document.documentElement;h.classList.add("dark");h.dataset.theme="dark";var t=function(){document.querySelectorAll("[data-arc-root]").forEach(function(a){a.dataset.theme="dark"})};t();var o=new MutationObserver(t);o.observe(h,{childList:true,subtree:true});document.addEventListener("DOMContentLoaded",function(){t();o.disconnect()})}}catch(e){}`;
