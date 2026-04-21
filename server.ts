import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Figma API Proxy
  app.post("/api/figma/file", async (req, res) => {
    const { fileKey, accessToken } = req.body;
    if (!fileKey || !accessToken) {
      return res.status(400).json({ error: "Missing fileKey or accessToken" });
    }

    try {
      const response = await axios.get(`https://api.figma.com/v1/files/${fileKey}`, {
        headers: {
          "X-Figma-Token": accessToken,
        },
      });
      res.json(response.data);
    } catch (error: any) {
      console.error("Figma API Error:", error.response?.data || error.message);
      res.status(error.response?.status || 500).json(error.response?.data || { error: error.message });
    }
  });

  app.post("/api/figma/nodes", async (req, res) => {
    const { fileKey, nodeIds, accessToken } = req.body;
    if (!fileKey || !nodeIds || !accessToken) {
      return res.status(400).json({ error: "Missing required parameters" });
    }

    try {
      const response = await axios.get(`https://api.figma.com/v1/files/${fileKey}/nodes?ids=${nodeIds.join(",")}`, {
        headers: {
          "X-Figma-Token": accessToken,
        },
      });
      res.json(response.data);
    } catch (error: any) {
      res.status(error.response?.status || 500).json(error.response?.data || { error: error.message });
    }
  });

  app.post("/api/figma/images", async (req, res) => {
    const { fileKey, ids, accessToken } = req.body;
    try {
      const response = await axios.get(`https://api.figma.com/v1/images/${fileKey}?ids=${ids}`, {
        headers: { "X-Figma-Token": accessToken }
      });
      res.json(response.data);
    } catch (error: any) {
      res.status(error.response?.status || 500).json(error.response?.data || { error: error.message });
    }
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
