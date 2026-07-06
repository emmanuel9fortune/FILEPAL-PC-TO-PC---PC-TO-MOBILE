const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getLocalIP: () => ipcRenderer.invoke('get-server-ip'),
  ipcRenderer: {
    send: (channel, data) => ipcRenderer.send(channel, data),
    on: (channel, func) => ipcRenderer.on(channel, (event, ...args) => func(...args)),
    invoke: (channel, data) => ipcRenderer.invoke(channel, data),
  },
  getDownloadFiles: () => ipcRenderer.invoke('get-download-files'),
  getDesktopFiles: () => ipcRenderer.invoke('get-desktop-files'),
  getDocumentsFiles: () => ipcRenderer.invoke('get-document-files'),
  getPicturesFiles: () => ipcRenderer.invoke('get-pictures-files'),
  getmusicFiles: () => ipcRenderer.invoke('get-music-files'),
  getVideosFiles: () => ipcRenderer.invoke('get-video-files'),
  getFolderFiles: () => ipcRenderer.invoke('read-folder'),
  resolveBonjourName: (hostname) => ipcRenderer.invoke('resolve-bonjour', hostname),
  selectFiles: () => ipcRenderer.invoke('select-files'),
  getRecentFilePalFiles: () => ipcRenderer.invoke('get-recent-file-pal-files'),
  scanDevices: () => ipcRenderer.invoke("scan-devices"),
  sendFilesToBonjour: (data) => ipcRenderer.invoke('send-files-to-bonjour', data),
  sendFiles: (data) => ipcRenderer.invoke("send-files-tcp", data),
  
  onUploadProgress: (callback) => {
    ipcRenderer.on('upload-progress', (_event, data) => callback(data));
    // Optional: return a function to remove listener later
    return () => ipcRenderer.removeAllListeners('upload-progress');
  },

  onUploadComplete: (callback) => {
    ipcRenderer.on('upload-complete', (_event, data) => callback(data));
    return () => ipcRenderer.removeAllListeners('upload-complete');
  },
  onUploadError: (callback) => ipcRenderer.on('upload-error', callback),
  
  removeAllListeners: () => {
    ipcRenderer.removeAllListeners('upload-progress');
    ipcRenderer.removeAllListeners('upload-complete');
    ipcRenderer.removeAllListeners('upload-error');
  },
  onTcpProgress: (callback) => {
    ipcRenderer.on("tcp-upload-progress", (_, data) => callback(data));
  },

  onTcpComplete: (callback) => {
    ipcRenderer.on("tcp-upload-complete", (_, data) => callback(data));
  },

  onWsProgress: (callback) => {
    ipcRenderer.on("ws-progress", (_, data) => callback(data));
  },

  onWsComplete: (callback) => {
    ipcRenderer.on("ws-complete", (_, data) => callback(data));
  },

  getMessages: () => ipcRenderer.invoke("messages:get"),

  getMessagesByUser: (userId) =>
        ipcRenderer.invoke("messages:getByUser", userId)

});