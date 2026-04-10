import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";
import admin from "firebase-admin";
import fs from "fs";
import cors from "cors";

// Import the Firebase configuration
const firebaseConfig = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'firebase-applet-config.json'), 'utf8'));

// Initialize Firebase Admin SDK
if (admin.apps.length === 0) {
  const envProjectId = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT;
  const envBucket = process.env.FIREBASE_STORAGE_BUCKET || process.env.STORAGE_BUCKET;
  
  const config = {
    projectId: envProjectId || firebaseConfig.projectId,
    storageBucket: envBucket || firebaseConfig.storageBucket
  };

  try {
    admin.initializeApp(config);
  } catch (e) {
    try {
      admin.initializeApp();
    } catch (defaultErr) {
      console.error("All Firebase Admin initialization attempts failed:", defaultErr);
    }
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir)
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, uniqueSuffix + '-' + file.originalname)
  }
})

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Enable CORS for all routes
  app.use(cors());
  app.use(express.json());

  // API routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Serve uploads directory
  app.use("/uploads", express.static(uploadsDir));
  
  // Prevent missing files in /uploads from falling through to SPA index.html
  app.use("/uploads", (req, res) => {
    res.status(404).json({ error: "File not found" });
  });

  // New Local File Upload Route
  app.post("/api/upload", upload.single('file'), (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      // Construct the public URL
      // In Vite, files in public/ are served at the root
      const publicUrl = `/uploads/${req.file.filename}`;
      
      res.json({ 
        url: publicUrl,
        filename: req.file.filename,
        size: req.file.size
      });
    } catch (error) {
      console.error("Local upload error:", error);
      res.status(500).json({ error: "Internal server error during local upload" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
