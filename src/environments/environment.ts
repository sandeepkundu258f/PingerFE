export const environment = {
  production: false,
  // Points at whatever host the page is served from, so the app works from
  // localhost, a LAN IP (e.g. a phone on the same network), etc.
  apiUrl: `${window.location.protocol}//${window.location.hostname}:5181/api`,
  hubUrl: `${window.location.protocol}//${window.location.hostname}:5181/device-hub`,
};