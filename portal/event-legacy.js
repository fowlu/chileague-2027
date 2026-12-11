// Keep bookmarks from the original Research homepage working at the event URL.
function forwardResearchBookmark() {
  if (location.pathname === '/' && /^#(?:overview|registration|submissions|rules|timeline|about|map|organizer|privacy-notice|revision-policy|rule-[0-9]+)$/.test(location.hash)) {
    location.replace('/research/' + location.search + location.hash);
  }
}
forwardResearchBookmark();
window.addEventListener('hashchange', forwardResearchBookmark);
