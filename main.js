process.on('uncaughtException', (error) => {
  if (
    error?.code === 'EADDRNOTAVAIL' &&
    error?.message?.includes('setMulticastInterface')
  ) {
    console.log('Ignored Bonjour network interface error:', error.message);
    return;
  }

  // Keep other unexpected errors visible
  throw error;
});

const { app, BrowserWindow, Notification, Menu, screen, ipcMain, dialog, Tray } = require('electron');
const path = require('path');
const bonjour = require('bonjour')();
const express = require('express');
const Store = require('electron-store');
const store = new Store();
const fs = require('fs');
const os = require('os');
const axios = require('axios');
const fetch = require('node-fetch');
const multer = require('multer');

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
    app.quit();
} else {
    app.on("second-instance", () => {
        showMainWindow();
    });
}

let currentBonjourService = null;
let bonjourServiceName = store.get('bonjourName') || null;

async function resolveBonjourName(name) {
  
    bonjour.find({name: name, type:'http', port:7700})

    return new Promise((resolve, reject) => {
      const browser = bonjour.find({ type: 'http' });

      browser.on('up', (service) => {
        if (service.name === name) {
          const ip = service.referer.address;
          browser.stop();
          resolve(ip);
        }
      });

      setTimeout(() => {
        browser.stop();
        reject(new Error('Bonjour name not found'));
      }, 3000);
    });
}

const messagesFile = path.join(
  app.getPath("userData"),
    "messages.json"
);


///////////////////////////////////////////////////////
// Create Express Server
function createServer() {
  const serverApp = express();

  serverApp.use(require('cors')({ origin: '*', methods: ['GET', 'POST'] }));
  serverApp.use(express.json({ limit: '200gb' }));
  serverApp.use(express.urlencoded({ extended: true, limit: '200gb' }));
  serverApp.use(require('cookie-parser')());
  serverApp.use(express.static(path.join(__dirname, 'share', 'build', 'index.html')));

  const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      const targetPath = path.join(os.homedir(), 'Downloads', 'file_pal');
      fs.mkdirSync(targetPath, { recursive: true });
      cb(null, targetPath);
    },
    filename: function (req, file, cb) {
      // Preserve folder structure
      const fullPath = path.join(os.homedir(), 'Downloads', 'file_pal', file.originalname);
      const dirname = path.dirname(fullPath);
      fs.mkdirSync(dirname, { recursive: true });
      cb(null, path.basename(file.originalname));
    }
  });

  const upload = multer({ storage });

  serverApp.post('/upload', upload.any(), (req, res) => {
    const notification = new Notification({ title: 'NOTIFICATION', body: `Received ${req.files.length}` });
    notification.show();
    console.log(`Received ${req.files.length} files from ${req.body.from}`);
    const files = req.files || [];

    const receivedInfo = files.map(file => ({
      originalName: file.originalname,
      path: file.path,
      size: file.size,
      time: new Date(),
      from: req.body.from
    }));

    // Optional: Save to log file
    const logPath = path.join(FILE_PAL_DIR, "received_log.json");

    let logs = [];

    // load existing logs
    if (fs.existsSync(logPath)) {
      const data = fs.readFileSync(logPath, "utf-8");
      try {
        logs = JSON.parse(data || "[]");
      } catch (e) {
        logs = [];
      }
    }

    // append new logs
    logs.push(...receivedInfo);

    // save back properly
    fs.writeFileSync(logPath, JSON.stringify(logs, null, 2));
    fs.appendFileSync(logPath, JSON.stringify(receivedInfo, null, 2) + ',\n');
    res.send({ success: true, count: req.files.length });
  });

  


  // Ensure the file exists
  if (!fs.existsSync(messagesFile)) {
      fs.writeFileSync(messagesFile, JSON.stringify({}, null, 2));
  }

  function saveMessage(message) {
    let data = {};

    try {
        data = JSON.parse(fs.readFileSync(messagesFile, "utf8"));
    } catch {
        data = {};
    }

    // Create the user's message array if it doesn't exist
    if (!data[message.user_name]) {
        data[message.user_name] = [];
    }

    // Add the new message
    data[message.user_name].push({
        id: message.id,
        senderId: message.senderId,
        receiverId: message.receiverId,
        text: message.text,
        timestamp: message.timestamp || Date.now(),
        type: message.type || "text"
    });

    fs.writeFileSync(
        messagesFile,
        JSON.stringify(data, null, 2)
    );
  }

  

  serverApp.post('/messages', (req, res) => {
      try {
        const message = req.body;

        if (!message.user_name || !message.text) {
            return res.status(400).json({
                success: false,
                message: "Missing userId or text."
            });
        }

        saveMessage(message);

        res.json({
            status: true,
            message: "Message saved successfully."
        });
    } catch (err) {
        console.error(err);

        res.status(500).json({
            status: false,
            message: "Internal server error."
        });
    }
  });



  serverApp.post('/check-device', async (req, res) => {
    const name = req.body.name;

    try {
      const ip = await resolveBonjourName(name);
      if (ip) {
        const notification = new Notification({ title: 'NOTIFICATION', body: 'DEVICE CONNECTED' });
        notification.show();
        return res.json({ success: true, ip, message: 'connected' });
      } else {
        return res.json({ success: false,ip, message: 'not connected' });
      }
    } catch (err) {
      return res.json({ success: false, message: 'not connected', error: err.message });
    }
  });

  serverApp.post('/ping', (req, res) => {
      const notification = new Notification({ title: 'NOTIFICATION', body: 'DEVICE CONNECTED' });
      notification.show();
      res.send('pong')
  });

  serverApp.get('/info', (req, res) => {
      res.json({
          name: bonjourServiceName,
          bonjour: 'ofm_Med_Server',
          port: 1177,
          platform: 'electron-desktop'
      });
  });

  serverApp.use((req, res) => {
    res.status(404).send(`Route not found: ${req.method} ${req.originalUrl}`);
  });

  serverApp.listen(1177, '0.0.0.0', () => console.log('Server running on http://localhost:1177'));
}








const FILE_PAL_DIR = path.join(os.homedir(), 'Downloads', 'file_pal');
// GET RECENT FILES FROM FILE_PAL DIRECTORY
ipcMain.handle('get-recent-file-pal-files', async () => {
  try {
    if (!fs.existsSync(FILE_PAL_DIR)) return [];

    const files = fs.readdirSync(FILE_PAL_DIR)
      .map(file => {
        const fullPath = path.join(FILE_PAL_DIR, file);
        const stats = fs.statSync(fullPath);

        if (stats.isFile()) {
          return {
            name: file,
            path: fullPath,
            size: stats.size,
            modified: stats.mtime,
          };
        }
        return null;
      })
      .filter(Boolean) // Remove nulls
      .sort((a, b) => b.modified - a.modified); // Sort by most recent

    return files.slice(0, 10); // Return latest 10 files
  } catch (err) {
    console.error('Error reading file_pal:', err);
    return [];
  }
});

let mainWindow;

function showMainWindow() {
  if (!mainWindow) {
    createWindow();
    return;
  }

  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }

  mainWindow.show();
  mainWindow.focus();
}

///////////////////////////////////////////////////////
// Create Electron Window
function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width,
    height,
    titleBarOverlay: {
      color: '#181818',
      symbolColor: '#ffffff',
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    icon: path.join(__dirname, 'logo.png'),
  });

  // Menu.setApplicationMenu(null);
  // mainWindow.loadURL('http://localhost:3000');

  const buildPath = path.join(__dirname, 'share', 'build', 'index.html');
  mainWindow.loadFile(buildPath)

  app.isQuiting = false;

  mainWindow.on("close", (event) => {
    if (!app.isQuiting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}
// GET USER MESSAGES
ipcMain.handle("messages:getByUser", async (event, userId) => {
    try {
        if (!fs.existsSync(messagesFile)) {
            return [];
        }

        const data = JSON.parse(
            fs.readFileSync(messagesFile, "utf8")
        );        

        return data[userId] || [];

    } catch (err) {
        console.error(err);
        return [];
    }
});
// GET ALL MESSAGES
ipcMain.handle("messages:get", async () => {

    try {
        // Check if file exists
        const exists = fs.existsSync(messagesFile);

        if (!exists) {
            console.log("❌ messages.json does not exist.");
            return {};
        }

        // Read file
        const raw = fs.readFileSync(messagesFile, "utf8");

        // Check if empty
        if (!raw.trim()) {
            console.log("⚠️ File is empty.");
            return {};
        }

        // Parse JSON
        const data = JSON.parse(raw);

        return data;

    } catch (err) {
        console.error("❌ Error reading messages.json");
        console.error(err);

        return {};
    } finally {
        console.log("==================================");
    }
});



// READING DOWNLOAD FILES
ipcMain.handle('get-download-files', async () => {
  const downloadsPath = path.join(os.homedir(), 'Downloads');

  try {
    const files = fs.readdirSync(downloadsPath).map(file => {
      const fullPath = path.join(downloadsPath, file);
      const stats = fs.statSync(fullPath);

      // Skip directories
      if (stats.isDirectory()) {
        return {
          name: file,
          path: fullPath,
          type: 'folder',
          size: stats.size,
          modified: stats.mtime,
          isDirectory: true,
          content: null
        };
      }

      const ext = path.extname(fullPath).toLowerCase();
      const mediaTypes = ['.jpg', '.jpeg', '.png', '.gif', '.mp3', '.wav'];

      let content = null;
      if (mediaTypes.includes(ext)) {
        try {
          const raw = fs.readFileSync(fullPath);
          const base64 = raw.toString('base64');
          const mime = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.mp3': 'audio/mpeg',
            '.wav': 'audio/wav',
          }[ext];

          content = `data:${mime};base64,${base64}`;
        } catch (err) {
          console.error(`Failed to read file: ${file}`, err);
        }
      }

      return {
        name: file,
        path: fullPath,
        type: ext,
        size: stats.size,
        modified: stats.mtime,
        isDirectory: false,
        content
      };
    });

    // Filter out null results (e.g., unreadable files)
    return files.filter(Boolean);
  } catch (error) {
    console.error('Error reading Downloads:', error);
    return [];
  }
});
// READING DESKTOP FILES
ipcMain.handle('get-desktop-files', async () => {
  const desktopPath = path.join(os.homedir(), 'Desktop');

  try {
    const files = fs.readdirSync(desktopPath).map(file => {
      const fullPath = path.join(desktopPath, file);
      const stats = fs.statSync(fullPath);

      // Check if it's a directory
      if (stats.isDirectory()) {
        return {
          name: file,
          path: fullPath,
          type: 'folder',
          size: stats.size,
          modified: stats.mtime,
          isDirectory: true,
          content: null,
        };
      }

      // Handle files
      const ext = path.extname(file).toLowerCase();
      const supportedTypes = ['.jpg', '.jpeg', '.png', '.gif', '.mp3', '.wav', '.mp4'];

      let content = null;

      // Only read content for supported media types
      if (supportedTypes.includes(ext)) {
        try {
          const raw = fs.readFileSync(fullPath);
          const base64 = raw.toString('base64');

          const mimeTypes = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.mp3': 'audio/mpeg',
            '.wav': 'audio/wav',
            '.mp4': 'video/mp4',
          };

          const mime = mimeTypes[ext];
          content = `data:${mime};base64,${base64}`;
        } catch (err) {
          console.error(`Failed to read file: ${file}`, err);
        }
      }

      return {
        name: file,
        path: fullPath,
        type: ext || 'file',
        size: stats.size,
        modified: stats.mtime,
        isDirectory: false,
        content,
      };
    });

    return files.filter(Boolean);
  } catch (error) {
    console.error('Error reading Desktop:', error);
    return [];
  }
});
// READING DOCUMENT FILES
ipcMain.handle('get-document-files', async () => {
  const downloadsPath = path.join(os.homedir(), 'Documents');

  try {
    const files = fs.readdirSync(downloadsPath).map(file => {
      const fullPath = path.join(downloadsPath, file);
      const stats = fs.statSync(fullPath);

      // Skip directories
      if (stats.isDirectory()) {
        return {
          name: file,
          path: fullPath,
          type: 'folder',
          size: stats.size,
          modified: stats.mtime,
          isDirectory: true,
          content: null
        };
      }

      const ext = path.extname(fullPath).toLowerCase();
      const mediaTypes = ['.jpg', '.jpeg', '.png', '.gif', '.mp3', '.wav'];

      let content = null;
      if (mediaTypes.includes(ext)) {
        try {
          const raw = fs.readFileSync(fullPath);
          const base64 = raw.toString('base64');
          const mime = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.mp3': 'audio/mpeg',
            '.wav': 'audio/wav',
          }[ext];

          content = `data:${mime};base64,${base64}`;
        } catch (err) {
          console.error(`Failed to read file: ${file}`, err);
        }
      }

      return {
        name: file,
        path: fullPath,
        type: ext,
        size: stats.size,
        modified: stats.mtime,
        isDirectory: false,
        content
      };
    });

    // Filter out null results (e.g., unreadable files)
    return files.filter(Boolean);
  } catch (error) {
    console.error('Error reading Downloads:', error);
    return [];
  }
});
// READING PICTURE FILES
ipcMain.handle('get-pictures-files', async () => {
  const downloadsPath = path.join(os.homedir(), 'Pictures');

  try {
    const files = fs.readdirSync(downloadsPath).map(file => {
      const fullPath = path.join(downloadsPath, file);
      const stats = fs.statSync(fullPath);

      // Skip directories
      if (stats.isDirectory()) {
        return {
          name: file,
          path: fullPath,
          type: 'folder',
          size: stats.size,
          modified: stats.mtime,
          isDirectory: true,
          content: null
        };
      }

      const ext = path.extname(fullPath).toLowerCase();
      const mediaTypes = ['.jpg', '.jpeg', '.png', '.gif', '.mp3', '.wav'];

      let content = null;
      if (mediaTypes.includes(ext)) {
        try {
          const raw = fs.readFileSync(fullPath);
          const base64 = raw.toString('base64');
          const mime = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.mp3': 'audio/mpeg',
            '.wav': 'audio/wav',
          }[ext];

          content = `data:${mime};base64,${base64}`;
        } catch (err) {
          console.error(`Failed to read file: ${file}`, err);
        }
      }

      return {
        name: file,
        path: fullPath,
        type: ext,
        size: stats.size,
        modified: stats.mtime,
        isDirectory: false,
        content
      };
    });

    // Filter out null results (e.g., unreadable files)
    return files.filter(Boolean);
  } catch (error) {
    console.error('Error reading Downloads:', error);
    return [];
  }
});
// READING MUSIC FILES
ipcMain.handle('get-music-files', async () => {
  const downloadsPath = path.join(os.homedir(), 'Music');

  try {
    const files = fs.readdirSync(downloadsPath).map(file => {
      const fullPath = path.join(downloadsPath, file);
      const stats = fs.statSync(fullPath);

      // Skip directories
      if (stats.isDirectory()) {
        return {
          name: file,
          path: fullPath,
          type: 'folder',
          size: stats.size,
          modified: stats.mtime,
          isDirectory: true,
          content: null
        };
      }

      const ext = path.extname(fullPath).toLowerCase();
      const mediaTypes = ['.jpg', '.jpeg', '.png', '.gif', '.mp3', '.wav'];

      let content = null;
      if (mediaTypes.includes(ext)) {
        try {
          const raw = fs.readFileSync(fullPath);
          const base64 = raw.toString('base64');
          const mime = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.mp3': 'audio/mpeg',
            '.wav': 'audio/wav',
          }[ext];

          content = `data:${mime};base64,${base64}`;
        } catch (err) {
          console.error(`Failed to read file: ${file}`, err);
        }
      }

      return {
        name: file,
        path: fullPath,
        type: ext,
        size: stats.size,
        modified: stats.mtime,
        isDirectory: false,
        content
      };
    });

    // Filter out null results (e.g., unreadable files)
    return files.filter(Boolean);
  } catch (error) {
    console.error('Error reading Downloads:', error);
    return [];
  }
});
// READING VIDEO FILES
ipcMain.handle('get-video-files', async () => {
  const downloadsPath = path.join(os.homedir(), 'Videos');

  try {
    const files = fs.readdirSync(downloadsPath).map(file => {
      const fullPath = path.join(downloadsPath, file);
      const stats = fs.statSync(fullPath);

      // Skip directories
      if (stats.isDirectory()) {
        return {
          name: file,
          path: fullPath,
          type: 'folder',
          size: stats.size,
          modified: stats.mtime,
          isDirectory: true,
          content: null
        };
      }

      const ext = path.extname(fullPath).toLowerCase();
      const mediaTypes = ['.jpg', '.jpeg', '.png', '.gif', '.mp3', '.wav'];

      let content = null;
      if (mediaTypes.includes(ext)) {
        try {
          const raw = fs.readFileSync(fullPath);
          const base64 = raw.toString('base64');
          const mime = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.gif': 'image/gif',
            '.mp3': 'audio/mpeg',
            '.wav': 'audio/wav',
          }[ext];

          content = `data:${mime};base64,${base64}`;
        } catch (err) {
          console.error(`Failed to read file: ${file}`, err);
        }
      }

      return {
        name: file,
        path: fullPath,
        type: ext,
        size: stats.size,
        modified: stats.mtime,
        isDirectory: false,
        content
      };
    });

    // Filter out null results (e.g., unreadable files)
    return files.filter(Boolean);
  } catch (error) {
    console.error('Error reading Downloads:', error);
    return [];
  }
});
// READING FOLDER CONTENTS AND RETURNING FILES AND FOLDERS WITH METADATA
ipcMain.handle('read-folder', async (event, folderPath) => {
  try {
    const items = fs.readdirSync(folderPath).map(file => {
      const fullPath = path.join(folderPath, file);
      const stats = fs.statSync(fullPath);
      const isDirectory = stats.isDirectory();
      const ext = path.extname(fullPath).toLowerCase();

      return {
        name: file,
        path: fullPath,
        type: isDirectory ? 'folder' : ext,
        isDirectory,
        size: stats.size,
        modified: stats.mtime,
        content: null // You can load content if needed
      };
    });

    return items;
  } catch (error) {
    console.error(`Error reading folder ${folderPath}:`, error);
    return [];
  }
});


///////////////////////////////////////////////////////
// COLLECT FILE PATHS RECURSIVELY FROM A DIRECTORY (ALL SELECTED FILES AND FOLDERS)
function collectFilePathsRecursively(folderPath) {
  const result = [];

  const walk = (currentPath) => {
    const entries = fs.readdirSync(currentPath);
    entries.forEach(entry => {
      const fullPath = path.join(currentPath, entry);
      const stats = fs.statSync(fullPath);
      if (stats.isDirectory()) {
        walk(fullPath);
      } else {
        result.push({
          fullPath,
          relativePath: path.relative(folderPath, fullPath)
        });
      }
    });
  };

  walk(folderPath);
  return result;
}

const { PassThrough } = require('stream');
// Electron IPC handler
const FormData = require('form-data');
// CREATE A PROGRESS STREAM FOR FILE UPLOADS
function createProgressStream(filePath, onChunk) {
  const readStream = fs.createReadStream(filePath);
  const progressStream = new PassThrough();

  readStream.on('data', (chunk) => {
    if (typeof onChunk === 'function') {
      onChunk(chunk.length);
    }
  });

  readStream.pipe(progressStream);
  return progressStream;
}
// GET ALL FILES RECURSIVELY FROM A DIRECTORY (ALL SELECTED FILES AND FOLDERS)
function getAllFilesRecursive(dirPath) {
  let results = [];
  const list = fs.readdirSync(dirPath);

  list.forEach((file) => {
    const filePath = path.join(dirPath, file);
    const stat = fs.statSync(filePath);

    if (stat && stat.isDirectory()) {
      results = results.concat(getAllFilesRecursive(filePath));
    } else {
      results.push(filePath);
    }
  });

  return results;
}
// SEND FILES OVER HTTP TO ELECTRON APP
ipcMain.handle('send-files-http', async (event, { filePaths, targetIP }) => {
  if (!filePaths?.length) return { success: false, error: 'No files provided' };
  if (!targetIP) return { success: false, error: 'No target IP provided' };

  const targetUrl = `http://${targetIP}:1177/upload`; // ← Change port if your Express server uses different one
  let successCount = 0;
  const errors = [];

  for (let i = 0; i < filePaths.length; i++) {
    const filePath = filePaths[i];
    const fileName = path.basename(filePath);

    if (!fs.existsSync(filePath)) {
      console.warn('⚠️ Skipping missing file:', filePath);
      continue;
    }

    const fileSize = fs.statSync(filePath).size;
    console.log(`📤 Uploading: ${fileName} (${(fileSize / 1024 / 1024).toFixed(2)} MB)`);

    try {
      const form = new FormData();

      form.append('files', fs.createReadStream(filePath), fileName); // 'files' matches multer .any()
      form.append('from', 'Desktop-App'); // optional metadata

      // Progress tracking
      const totalBytes = fileSize;
      let uploadedBytes = 0;

      const response = await axios.post(targetUrl, form, {
        headers: {
          ...form.getHeaders(),
        },
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
        onUploadProgress: (progressEvent) => {
          uploadedBytes = progressEvent.loaded;
          const percent = Math.floor((uploadedBytes / totalBytes) * 100);

          event.sender.send('upload-progress', {
            fileName,
            percent,
            bytesSent: uploadedBytes,
            fileSize: totalBytes,
            currentFile: i + 1,
            totalFiles: filePaths.length,
          });
        },
      });

      successCount++;
      console.log(`✅ Uploaded: ${fileName}`);

    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message;
      console.error(`❌ Failed to upload ${fileName}:`, errorMsg);
      errors.push({ file: fileName, error: errorMsg });
    }
  }

  const payload = {
    success: successCount > 0,
    count: successCount,
    totalAttempted: filePaths.length,
    errors: errors.length ? errors : undefined
  };

  event.sender.send('upload-complete', payload);
  return payload;
});


// const net = require("net");

// ipcMain.handle("send-files-tcp", async (event, { filePaths, targetIP }) => {
//   const net = require("net");
//   const fs = require("fs");
//   const path = require("path");

//   // Safety checks
//   if (!filePaths || !Array.isArray(filePaths) || filePaths.length === 0) {
//     console.error("❌ No valid filePaths received");
//     return { success: false, error: "No files provided" };
//   }

//   if (!targetIP) {
//     console.error("❌ No targetIP provided");
//     return { success: false, error: "No target device IP" };
//   }

//   return new Promise((resolve, reject) => {
//     const client = new net.Socket();
//     let currentIndex = 0;
//     let isDone = false;

//     const sendNextFile = () => {
//       if (currentIndex >= filePaths.length) {
//         console.log("🎉 All files sent successfully");
//         if (!isDone) {
//           isDone = true;
//           client.end();
//           event.sender.send("tcp-complete", { success: true, count: filePaths.length });
//           resolve({ success: true, count: filePaths.length });
//         }
//         return;
//       }

//       const filePath = filePaths[currentIndex];
//       const fileName = path.basename(filePath);

//       try {
//         if (!fs.existsSync(filePath)) {
//           console.warn("⚠️ File not found, skipping:", filePath);
//           currentIndex++;
//           sendNextFile();
//           return;
//         }

//         const fileSize = fs.statSync(filePath).size;
//         console.log(`📤 Sending ${fileName} (${(fileSize / (1024 * 1024)).toFixed(2)} MB)`);

//         // Send Metadata
//         const meta = { name: fileName, size: fileSize };
//         const metaBuffer = Buffer.from(JSON.stringify(meta));
//         const lengthPrefix = Buffer.alloc(4);
//         lengthPrefix.writeUInt32BE(metaBuffer.length);

//         client.write(lengthPrefix);
//         client.write(metaBuffer);

//         // Stream file with progress
//         let bytesSent = 0;
//         const stream = fs.createReadStream(filePath, { highWaterMark: 512 * 1024 });

//         stream.on("data", (chunk) => {
//           if (!client.destroyed) {
//             client.write(chunk);
//             bytesSent += chunk.length;

//             const progress = Math.floor((bytesSent / fileSize) * 100);

//             // Send progress for current file
//             event.sender.send("tcp-progress", {
//               fileName,
//               percent: progress,
//               currentFile: currentIndex + 1,
//               totalFiles: filePaths.length,
//               bytesSent,
//               fileSize
//             });
//           }
//         });

//         stream.on("end", () => {
//           console.log(`✅ Finished sending ${fileName}`);
          
//           // Send 100% for this file
//           event.sender.send("tcp-progress", {
//             fileName,
//             percent: 100,
//             currentFile: currentIndex + 1,
//             totalFiles: filePaths.length
//           });

//           currentIndex++;
//           sendNextFile();
//         });

//         stream.on("error", (err) => {
//           console.error("Stream error:", err);
//           if (!isDone) {
//             isDone = true;
//             client.destroy();
//             event.sender.send("tcp-complete", { success: false, error: err.message });
//             reject(err);
//           }
//         });
//       } catch (err) {
//         console.error("Error preparing file:", filePath, err);
//         currentIndex++;
//         sendNextFile();
//       }
//     };

//     client.connect(1177, targetIP, () => {
//       console.log(`📡 TCP Connected to ${targetIP}`);
//       sendNextFile();
//     });

//     client.on("error", (err) => {
//       console.error("Client error:", err);
//       if (!isDone) {
//         isDone = true;
//         event.sender.send("tcp-complete", { success: false, error: err.message });
//         reject(err);
//       }
//     });

//     client.on("close", () => {
//       console.log("🔌 TCP Connection closed");
//     });
//   });
// });

const WebSocket = require('ws');
const { log } = require('console');
 
// ─────────────────────────────────────────────────────────────────
// IPC handler — call from renderer via:
//   ipcRenderer.invoke('send-files-ws', { filePaths: [...], targetIP: '192.168.x.x' })
// ─────────────────────────────────────────────────────────────────
// ipcMain.handle('send-files-tcp', async (event, { filePaths, targetIP }) => {
//   if (!filePaths?.length)  return { success: false, error: 'No files provided' };
//   if (!targetIP)           return { success: false, error: 'No target IP provided' };
 
//   return new Promise((resolve, reject) => {
//     const ws = new WebSocketClient(`ws://${targetIP}:1177`);
 
//     let isDone       = false;
//     let currentIndex = 0;
 
//     // per-file streaming state
//     // { fd, fileSize, totalChunks, chunkIndex, inFlight, bytesSent }
//     const fileState  = new Map();
 
//     // ── Helpers ───────────────────────────────────────────────────
//     function finish(success, error) {
//       if (isDone) return;
//       isDone = true;
//       try { ws.close(); } catch (_) {}
//       const payload = success
//         ? { success: true,  count: filePaths.length }
//         : { success: false, error };
//       event.sender.send('ws-complete', payload);
//       success ? resolve(payload) : reject(new Error(error));
//     }
 
//     function sendJson(obj) {
//       if (ws.readyState === WebSocket.OPEN) {
//         ws.send(JSON.stringify(obj));
//       }
//     }
 
//     // ── Build binary frame: [2B headerLen][headerJSON][chunk bytes] ──
//     function buildFrame(header, chunkBuf) {
//       const headerBytes = Buffer.from(JSON.stringify(header));
//       const lenBuf      = Buffer.allocUnsafe(2);
//       lenBuf.writeUInt16BE(headerBytes.length, 0);
//       return Buffer.concat([lenBuf, headerBytes, chunkBuf]);
//     }
 
//     // ── Step 1: announce file, wait for 'ready' ACK ───────────────
//     function announceFile() {
//       if (currentIndex >= filePaths.length) {
//         finish(true);
//         return;
//       }
 
//       const filePath = filePaths[currentIndex];
 
//       if (!fs.existsSync(filePath)) {
//         console.warn('⚠️  Skipping missing file:', filePath);
//         currentIndex++;
//         announceFile();
//         return;
//       }
 
//       const fileName   = path.basename(filePath);
//       const fileSize   = fs.statSync(filePath).size;
//       const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);
 
//       console.log(`📤 Announcing: ${fileName} (${(fileSize / 1024 / 1024).toFixed(2)} MB, ${totalChunks} chunks)`);
 
//       sendJson({
//         type: 'file_start',
//         name: fileName,
//         size: fileSize,
//         totalChunks,
//         chunkSize: CHUNK_SIZE,
//       });
//       // receiver responds with { type: 'ready', name } → then we stream
//     }
 
//     // ── Step 2: stream chunks with a sliding window ───────────────
//     function startStreaming(fileName) {
//       const filePath   = filePaths[currentIndex];
//       const fileSize   = fs.statSync(filePath).size;
//       const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);
//       const fd         = fs.openSync(filePath, 'r');
 
//       fileState.set(fileName, {
//         fd,
//         filePath,
//         fileSize,
//         totalChunks,
//         chunkIndex: 0,
//         inFlight:   0,
//         bytesSent:  0,
//       });
 
//       pumpChunks(fileName);
//     }
 
//     // fill the in-flight window
//     function pumpChunks(fileName) {
//       const state = fileState.get(fileName);
//       if (!state) return;
 
//       while (
//         state.inFlight < MAX_INFLIGHT &&
//         state.chunkIndex < state.totalChunks &&
//         ws.readyState === WebSocket.OPEN
//       ) {
//         sendChunk(fileName, state);
//       }
//     }
 
//     function sendChunk(fileName, state) {
//       const offset = state.chunkIndex * CHUNK_SIZE;
//       const length = Math.min(CHUNK_SIZE, state.fileSize - offset);
//       const buf    = Buffer.allocUnsafe(length);
 
//       fs.readSync(state.fd, buf, 0, length, offset);
 
//       const isLast = state.chunkIndex === state.totalChunks - 1;
//       const index  = state.chunkIndex;
 
//       const frame = buildFrame(
//         { name: fileName, index, total: state.totalChunks, size: length, isLast },
//         buf,
//       );
 
//       ws.send(frame);
 
//       state.chunkIndex++;
//       state.inFlight++;
//       state.bytesSent += length;
 
//       const percent = Math.floor((state.bytesSent / state.fileSize) * 100);
//       event.sender.send('ws-progress', {
//         fileName,
//         percent,
//         bytesSent:   state.bytesSent,
//         fileSize:    state.fileSize,
//         currentFile: currentIndex + 1,
//         totalFiles:  filePaths.length,
//       });
 
//       console.log(`📊 ${fileName} — chunk ${index + 1}/${state.totalChunks} (${percent}%)`);
//     }
 
//     // ── Step 3: handle ACKs from receiver ────────────────────────
//     function onChunkAck(name, ackedIndex) {
//       const state = fileState.get(name);
//       if (!state) return;
 
//       state.inFlight--;
 
//       if (state.chunkIndex < state.totalChunks) {
//         // window freed up — send another chunk
//         pumpChunks(name);
//       } else if (state.inFlight === 0) {
//         // all chunks sent and ACKed — waiting for 'file_done'
//         fs.closeSync(state.fd);
//         fileState.delete(name);
//         console.log(`⏳ All chunks sent for ${name}, waiting for file_done…`);
//       }
//     }
 
//     // ── WebSocket events ──────────────────────────────────────────
//     ws.on('open', () => {
//       console.log(`📡 Connected to ${targetIP}:1177`);
//       announceFile();
//     });
 
//     ws.on('message', (raw) => {
//       console.log('📨 Raw message received:', raw.toString()); // ADD THIS
  
//       try { msg = JSON.parse(raw.toString()); } catch { 
//         console.log('❌ Failed to parse message:', raw.toString()); // ADD THIS
//         return; 
//       }

//       console.log('📨 Parsed message type:', msg.type);
 
//       switch (msg.type) {
//         // receiver is ready to accept chunks
//         case 'ready':
//           console.log(`✅ Receiver ready for: ${msg.name}`);
//           startStreaming(msg.name);
//           break;
 
//         // receiver got a chunk — release window slot
//         case 'chunk_ack':
//           onChunkAck(msg.name, msg.index);
//           break;
 
//         // receiver fully saved the file — move to next
//         case 'file_done':
//           console.log(`🎉 File done: ${msg.name}`);
//           currentIndex++;
//           announceFile();
//           break;
 
//         case 'error':
//           console.error('❌ Receiver error:', msg.message);
//           finish(false, msg.message);
//           break;
 
//         default:
//           break;
//       }
//     });
 
//     ws.on('error', (err) => {
//       console.error('❌ WS error:', err.message);
//       finish(false, err.message);
//     });
 
//     ws.on('close', () => {
//       console.log('🔌 WS connection closed');
//       if (!isDone) finish(false, 'Connection closed unexpectedly');
//     });
//   });
// });

// ─────────────────────────────────────────────────────────────────
// send-files-tcp  —  Optimised Electron main-process handler
//
// Key changes vs original:
//   • CHUNK_SIZE  : 64 KB  → 2 MB    (fewer frames, less header overhead)
//   • MAX_INFLIGHT: 4–8    → 48      (keeps the pipe full at all times)
//   • fs.read (async)  instead of fs.readSync  (never blocks event loop)
//   • pumpChunks called from inside the async read callback so the window
//     refills as soon as a read completes, not after the next ACK
// ─────────────────────────────────────────────────────────────────

const CHUNK_SIZE = 256 * 1024;   // 256 KB - good for mobile
const MAX_INFLIGHT = 6;

// SEND FILES OVER TCP VIA WEBSOCKET TO REACT NATIVE APP

ipcMain.handle('send-files-tcp', async (event, { filePaths, targetIP }) => {
  try {
    if (!filePaths?.length) return { success: false, error: 'No files provided' };
    if (!targetIP) return { success: false, error: 'No target IP provided' };
  
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(`ws://${targetIP}:1177`);
  
      let isDone = false;
      let currentIndex = 0;
  
      const fileState = new Map();
  
      function finish(success, error) {
        if (isDone) return;
        isDone = true;
        try { ws.close(); } catch (_) {}
        const payload = success
          ? { success: true, count: filePaths.length }
          : { success: false, error };
        event.sender.send('ws-complete', payload);
        success ? resolve(payload) : reject(new Error(error));
      }
  
      function sendJson(obj) {
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
      }
  
      function buildFrame(header, chunkBuf) {
        const headerBytes = Buffer.from(JSON.stringify(header));
        const lenBuf = Buffer.allocUnsafe(2);
        lenBuf.writeUInt16BE(headerBytes.length, 0);
        return Buffer.concat([lenBuf, headerBytes, chunkBuf]);
      }
  
      async function announceFile() {
        if (currentIndex >= filePaths.length) {
          finish(true);
          return;
        }
  
        const filePath = filePaths[currentIndex];
        if (!fs.existsSync(filePath)) {
          currentIndex++;
          announceFile();
          return;
        }
  
        const fileName = path.basename(filePath);
        const fileSize = fs.statSync(filePath).size;
        const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);
  
        console.log(`📤 Announcing ${fileName} (${(fileSize / 1024 / 1024).toFixed(2)} MB)`);
  
        sendJson({
          type: 'file_start',
          name: fileName,
          size: fileSize,
          totalChunks,
          chunkSize: CHUNK_SIZE,
        });
      }
  
      function startStreaming(fileName, resumeFrom = 0) {
        const filePath = filePaths[currentIndex];
        const fileSize = fs.statSync(filePath).size;
        const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);
        const startChunk = Math.floor(resumeFrom / CHUNK_SIZE);
  
        const fd = fs.openSync(filePath, 'r');
  
        fileState.set(fileName, {
          fd,
          fileSize,
          totalChunks,
          chunkIndex: startChunk,
          inFlight: 0,
          bytesSent: resumeFrom,
        });
  
        pumpChunks(fileName);
      }
  
      function pumpChunks(fileName) {
        const state = fileState.get(fileName);
        if (!state || isDone) return;
  
        while (
          state.inFlight < MAX_INFLIGHT &&
          state.chunkIndex < state.totalChunks &&
          ws.readyState === WebSocket.OPEN
        ) {
          readAndSendChunk(fileName, state);
        }
      }
  
      function readAndSendChunk(fileName, state) {
        const index = state.chunkIndex;
        const offset = index * CHUNK_SIZE;
        const length = Math.min(CHUNK_SIZE, state.fileSize - offset);
        const buf = Buffer.allocUnsafe(length);
  
        state.chunkIndex++;
        state.inFlight++;
  
        fs.read(state.fd, buf, 0, length, offset, (err, bytesRead) => {
          if (err || isDone) {
            if (err) finish(false, err.message);
            return;
          }
  
          if (ws.readyState !== WebSocket.OPEN) return;
  
          const isLast = index === state.totalChunks - 1;
          const frame = buildFrame(
            { name: fileName, index, total: state.totalChunks, size: bytesRead, isLast },
            buf.slice(0, bytesRead)
          );
  
          ws.send(frame);
  
          state.bytesSent += bytesRead;
          const percent = Math.floor((state.bytesSent / state.fileSize) * 100);
  
          event.sender.send('ws-progress', {
            fileName,
            percent,
            bytesSent: state.bytesSent,
            fileSize: state.fileSize,
            currentFile: currentIndex + 1,
            totalFiles: filePaths.length,
          });
  
          pumpChunks(fileName);
        });
      }
  
      function onChunkAck(name) {
        const state = fileState.get(name);
        if (!state) return;
        state.inFlight--;
  
        if (state.chunkIndex < state.totalChunks) {
          pumpChunks(name);
        } else if (state.inFlight === 0) {
          fs.closeSync(state.fd);
          fileState.delete(name);
        }
      }
  
      ws.on('open', () => {
        console.log(`Connected to ${targetIP}`);
        announceFile();
      });
  
      ws.on('message', (raw) => {
        let msg;
        try { msg = JSON.parse(raw.toString()); } catch { return; }
  
        switch (msg.type) {
          case 'ready':
            startStreaming(msg.name, msg.resumeFrom || 0);
            break;
  
          case 'chunk_ack':
            onChunkAck(msg.name);
            break;
  
          case 'file_done':
            currentIndex++;
            announceFile();
            break;
  
          case 'error':
            finish(false, msg.message);
            break;
        }
      });
  
      ws.on('error', (err) => finish(false, err.message));
      ws.on('close', () => {
        if (!isDone) finish(false, 'Connection closed');
      });
    });
  } catch (err) {
    console.error("❌ send-files-tcp error:", err.message);

    return {
      success: false,
      error: err.message,
    };
  }
});

// const WebSocket = require('ws'); // or your WebSocketClient

// ipcMain.handle('send-files-tcp', async (event, { filePaths, targetIP }) => {
//   if (!filePaths?.length) return { success: false, error: 'No files' };
//   if (!targetIP) return { success: false, error: 'No target IP' };

//   return new Promise((resolve, reject) => {
//     const ws = new WebSocket(`ws://${targetIP}:1177`);

//     let isDone = false;
//     let currentIndex = 0;
//     const fileState = new Map();

//     function finish(success, error) {
//       if (isDone) return;
//       isDone = true;
//       ws.close();
//       const payload = success ? { success: true, count: filePaths.length } : { success: false, error };
//       event.sender.send('ws-complete', payload);
//       success ? resolve(payload) : reject(new Error(error));
//     }

//     function sendJson(obj) {
//       if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
//     }

//     function buildFrame(header, chunkBuf) {
//       const headerBytes = Buffer.from(JSON.stringify(header));
//       const lenBuf = Buffer.allocUnsafe(2);
//       lenBuf.writeUInt16BE(headerBytes.length, 0);
//       return Buffer.concat([lenBuf, headerBytes, chunkBuf]);
//     }

//     function announceFile() {
//       if (currentIndex >= filePaths.length) {
//         finish(true);
//         return;
//       }

//       const filePath = filePaths[currentIndex];
//       if (!fs.existsSync(filePath)) {
//         currentIndex++;
//         announceFile();
//         return;
//       }

//       const fileName = path.basename(filePath);
//       const fileSize = fs.statSync(filePath).size;
//       const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);

//       sendJson({ type: 'file_start', name: fileName, size: fileSize, totalChunks });
//     }

//     function startStreaming(fileName) {
//       const filePath = filePaths[currentIndex];
//       const fileSize = fs.statSync(filePath).size;
//       const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);
//       const fd = fs.openSync(filePath, 'r');

//       fileState.set(fileName, {
//         fd, filePath, fileSize, totalChunks,
//         chunkIndex: 0,
//         inFlight: 0,
//         bytesSent: 0,
//       });

//       pumpChunks(fileName);
//     }

//     function pumpChunks(fileName) {
//       const state = fileState.get(fileName);
//       if (!state || isDone) return;

//       while (state.inFlight < MAX_INFLIGHT && state.chunkIndex < state.totalChunks && ws.readyState === WebSocket.OPEN) {
//         readAndSendChunk(fileName, state);
//       }
//     }

//     function readAndSendChunk(fileName, state) {
//       const index = state.chunkIndex;
//       const offset = index * CHUNK_SIZE;
//       const length = Math.min(CHUNK_SIZE, state.fileSize - offset);
//       const buf = Buffer.allocUnsafe(length);

//       state.chunkIndex++;
//       state.inFlight++;

//       fs.read(state.fd, buf, 0, length, offset, (err, bytesRead) => {
//         if (err || isDone) return finish(false, err?.message);

//         if (ws.readyState !== WebSocket.OPEN) return;

//         const isLast = index === state.totalChunks - 1;
//         const frame = buildFrame({ name: fileName, index, isLast }, buf.slice(0, bytesRead));

//         ws.send(frame);

//         state.bytesSent += bytesRead;

//         event.sender.send('ws-progress', {
//           fileName,
//           percent: Math.floor((state.bytesSent / state.fileSize) * 100),
//           bytesSent: state.bytesSent,
//           fileSize: state.fileSize,
//           currentFile: currentIndex + 1,
//           totalFiles: filePaths.length,
//         });

//         pumpChunks(fileName);
//       });
//     }

//     function onChunkAck(name, ackedIndex) {
//       const state = fileState.get(name);
//       if (!state) return;
//       state.inFlight--;

//       if (state.chunkIndex < state.totalChunks) {
//         pumpChunks(name);
//       } else if (state.inFlight === 0) {
//         fs.closeSync(state.fd);
//         fileState.delete(name);
//       }
//     }

//     ws.on('open', () => {
//       console.log(`Connected to ${targetIP}`);
//       announceFile();
//     });

//     ws.on('message', (data) => {
//       let msg;
//       try { msg = JSON.parse(data.toString()); } catch { return; }

//       switch (msg.type) {
//         case 'ready':
//           startStreaming(msg.name);
//           break;
//         case 'chunk_ack':
//           onChunkAck(msg.name, msg.index);
//           break;
//         case 'file_done':
//           currentIndex++;
//           announceFile();
//           break;
//       }
//     });

//     ws.on('error', (err) => finish(false, err.message));
//     ws.on('close', () => { if (!isDone) finish(false, 'Connection closed'); });
//   });
// });
// ===========================================================//
// ===========================================================//
// ===========================================================//
// ===========================================================//

// IPC Handlers

// GET BONJOUR NAME
ipcMain.handle('get-bonjour-name', () => {
  return store.get('bonjourName') || null;
});

app.on('activate', () => {
  showMainWindow();
});

///////////////////////////////////////////////////////
let tray;
// Tray Creation
function createTray() {
  if (tray) return;
  tray = new Tray(path.join(__dirname, 'logo.png'));
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show App', click: () => showMainWindow() },
    { type: 'separator' },
    { 
      label: 'Quit', 
      click: () => {
        app.isQuiting = true;
        if (currentBonjourService) currentBonjourService.stop();
        app.quit();
      }
    }
  ]);

  tray.setToolTip('FilePal');
  tray.setContextMenu(contextMenu);

  tray.on('click', () => showMainWindow());
}

// IDENTIFY IF APP STARTED HIDDEN
const startedHidden = process.argv.includes("--hidden");

// App Lifecycle
app.whenReady().then(() => {
  // APP STARTED HIDDEN
  app.setLoginItemSettings({
      openAtLogin: true,
      args: ["--hidden"]
  });

  createServer();
  createTray();
  
  
  if (!startedHidden) {
    createWindow();
  }

  //FORMATTING IP ADDRESS FOR BONJOUR PUBLISHING
  let currentIP = null;
  function isValidIPv4(ip) {
        return /^(\d{1,3}\.){3}\d{1,3}$/.test(ip);
  }

  let ip = ''

  // GET ACTIVE IPV4 ADDRESS
  function getActiveIPv4() {
      const interfaces = os.networkInterfaces();
      for (const name in interfaces) {
          for (const iface of interfaces[name]) {
          if (iface.family === 'IPv4' && !iface.internal) {
              return iface.address;
          }
          }
      }
      return null;
  }
  
  // PUBLISH BONJOUR SERVICE
  function publishBonjour(ip) {
      if (!isValidIPv4(ip)) {
          console.warn(`Invalid IP for Bonjour publishing: ${ip}`);
          return;
      }

      ip = ip

      if (currentBonjourService) {
        currentBonjourService.stop(); // clean up the previous one
      }
      
      if (bonjourServiceName) {
        currentBonjourService = bonjour.publish({
          name: bonjourServiceName,
          type: 'http',
          port: 1177,
          host: `${ip}`,
        });
        console.log(`Auto-started Bonjour with saved name: ${bonjourServiceName}`);
      }
  }

  // INITIALIZE BONJOUR SERVICE ON STARTUP
  ipcMain.on('set-bonjour-name', (event, name) => {
    bonjourServiceName = name;
    store.set('bonjourName', name);

    if (currentBonjourService) {
      currentBonjourService.stop();
      currentBonjourService = null;
    }

    let publishName = name;
    let attempt = 0;

    const tryPublish = () => {
      currentBonjourService = bonjour.publish({
        name: publishName,
        type: 'http',
        port: 1177,
        host: ip ? `${ip}` : undefined,
        txt: { device: 'electron-desktop' }
      });

      currentBonjourService.on('error', (err) => {
        console.error('Bonjour publish error:', err.message);
        if (err.message.includes('already in use') && attempt < 3) {
          attempt++;
          publishName = `${name} (${attempt})`; // e.g. "MyPC (1)"
          console.log(`Retrying with name: ${publishName}`);
          setTimeout(tryPublish, 1000);
        }
      });

      currentBonjourService.on('up', () => {
        console.log(`✅ Bonjour published as: ${publishName}`);
        bonjourServiceName = publishName;
        store.set('bonjourName', publishName);
      });
  };

  tryPublish();
});

  // SCAN FOR BONJOUR DEVICES
  function scanDevices() {
    return new Promise((resolve) => {
      const devices = [];
      const browser = bonjour.find({ type: "http", protocol: "tcp" });

      browser.on("up", (service) => {

        if (service.name === bonjourServiceName) return;
        console.log("SERVICE FOUND:", service);

        devices.push({
          name: service.name,
          ip: service.referer?.address || service.addresses?.[0],
          port: service.port,
          deviceType: service.txt?.device || 'unknown',
        });
      });

      setTimeout(() => {
        browser.stop();
        resolve(devices);
      }, 3000);
    });
  }

  ipcMain.handle("scan-devices", async () => {
    return await scanDevices();
  });

  // MONITOR NETWORK CHANGES AND PUBLISH BONJOUR
  function monitorNetworkAndPublishBonjour() {
        setInterval(() => {
            const newIP = getActiveIPv4();

            if (newIP && newIP !== currentIP) {
                console.log(`Network change detected. New IP: ${newIP}`);
                currentIP = newIP;
                publishBonjour(currentIP);
            }

            if (!newIP && currentIP) {
                console.warn('Lost network connection. Unpublishing Bonjour.');
                if (currentBonjourService) {
                        currentBonjourService.stop(() => {
                        console.log('Bonjour service stopped due to disconnection.');
                    });
                    currentBonjourService = null;
                    currentIP = null;
                }
            }
        }, 5000); // check every 5 seconds
  }

    // Start monitoring Bonjour
  monitorNetworkAndPublishBonjour();

  let lastInterfaces = JSON.stringify(os.networkInterfaces());

  setInterval(() => {
    const currentInterfaces = JSON.stringify(os.networkInterfaces());
    if (currentInterfaces !== lastInterfaces) {
      lastInterfaces = currentInterfaces;
      publishBonjour(currentIP);
    }
  }, 5000);
});

app.on('before-quit', () => {
  if (currentBonjourService) {
    currentBonjourService.stop();
  }
  bonjour.destroy();
});

app.on('window-all-closed', () => {
  // if (process.platform !== 'darwin') {
  //   if (currentBonjourService) currentBonjourService.stop();
  //   if (!gotTheLock) {
  //       app.quit();
  //     } else {
  //       app.on("second-instance", () => {
  //         showMainWindow();
  //       });
  //     }
  // }
});
