# File Storage Setup

## How It Works
Files are now saved to the `uploads/` folder in your project directory.

## Setup Instructions

1. **Install backend dependencies:**
   ```bash
   npm install
   ```

2. **Start the backend server (in one terminal):**
   ```bash
   npm run server
   ```

3. **Start the React app (in another terminal):**
   ```bash
   npm run dev
   ```

## File Storage Location
- Uploaded files: `KAVYA GITAM/uploads/`
- File metadata: `KAVYA GITAM/uploads/metadata.json`

## How It Works
1. When you upload a file, it's saved to the `uploads/` folder
2. File metadata (name, size, encryption info) is saved to `metadata.json`
3. Files persist even after browser refresh or restart
4. You can see the actual files in your project folder

## Note
Both the server (port 3001) and React app (port 5173) must be running for file uploads to work.
