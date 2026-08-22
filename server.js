import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

// New secure routers
import authRouter from './server/routes/auth.js';
import filesRouter from './server/routes/files.js';
import leaksRouter from './server/routes/leaks.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Global API Routes
app.use('/api/auth', authRouter);
app.use('/api/files', filesRouter);
app.use('/api/leaks', leaksRouter);

import { createServer } from 'http';
import { Server } from 'socket.io';

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "DELETE", "PUT"]
  }
});

// Make io accessible globally to routers
app.set('io', io);

io.on('connection', (socket) => {
  // Each user joins a personal room so we can target events to specific users
  socket.on('join-user-room', (userId) => {
    if (userId) {
      socket.join(`user:${userId}`);
    }
  });

  socket.on('disconnect', () => {});
});

// Basic healthcheck
app.get('/api/health', (req, res) => {
  res.json({ status: 'Data Leak Detection System API is running securely!' });
});

httpServer.listen(PORT, () => {
  console.log(`✅ Secure Backend with WebSockets running on http://localhost:${PORT}`);
  console.log(`🔐 Using enhanced AES-256 for files with Firebase Firestore integrated.`);
});
