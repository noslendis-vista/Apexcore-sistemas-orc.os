import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import axios from "axios";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes
  app.get("/api/ncm/:code", async (req, res) => {
    const { code } = req.params;
    try {
      // Fetch from BrasilAPI
      const response = await axios.get(`https://brasilapi.com.br/api/ncm/v1/${code}`);
      res.json(response.data);
    } catch (error) {
      console.error("Erro ao buscar NCM:", error);
      res.status(500).json({ error: "Erro ao buscar NCM" });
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
