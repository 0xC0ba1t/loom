const { contextBridge } = require('electron')

// The renderer is the same Expo web app. It needs no Node access, only a way
// to know it is running inside the desktop shell.
contextBridge.exposeInMainWorld('loomDesktop', {
  platform: process.platform,
  isDesktop: true,
})
