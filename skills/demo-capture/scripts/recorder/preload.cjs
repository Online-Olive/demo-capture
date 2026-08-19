const { contextBridge, ipcRenderer } = require("electron");

// The renderer needs desktopCapturer's source id, but getUserMedia with
// chromeMediaSource must run in a renderer, so the id crosses the bridge and
// the capture happens here.
contextBridge.exposeInMainWorld("recorder", {
  config: () => ipcRenderer.invoke("recorder:config"),
  done: (buf) => ipcRenderer.invoke("recorder:done", buf),
  fail: (msg) => ipcRenderer.invoke("recorder:fail", String(msg)),
});
