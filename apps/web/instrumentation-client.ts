import { connect } from "@ripplo/testing/browser";

if (process.env.NEXT_PUBLIC_ENABLE_RIPPLO_TESTING === "true") {
  void connect().then((connection) => {
    signalWhenLoaded(connection.ready);
  });
}

function signalWhenLoaded(ready: () => void): void {
  if (document.readyState === "complete") {
    ready();
    return;
  }

  window.addEventListener("load", ready, { once: true });
}
