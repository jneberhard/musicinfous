import { resolve } from "path";
import { defineConfig } from "vite";
import { handler } from "./netlify/functions/music.js";

function musicApi() {
  const install = (server) => {
    server.middlewares.use("/api/music", async (req, res) => {
      const url = new URL(req.url, "http://localhost");
      const result = await handler({ httpMethod: req.method, queryStringParameters: Object.fromEntries(url.searchParams) });
      res.writeHead(result.statusCode, result.headers);
      res.end(result.body);
    });
  };
  return { name: "music-api", configureServer: install, configurePreviewServer: install };
}

export default defineConfig({
  root: "src/",
  plugins: [musicApi()],

  build: {
    outDir: "../dist",
    rollupOptions: {
      input: {
        main: resolve(__dirname, "src/index.html"),
        song: resolve(__dirname, "src/song/song.html"),
        songs: resolve(__dirname, "src/song/songs.html"),
        artist: resolve(__dirname, "src/artist/artist.html"),
        artists: resolve(__dirname, "src/artist/artists.html"),
        genres: resolve(__dirname, "src/genre/index.html"),
        genre: resolve(__dirname, "src/genre/genre.html"),
        top: resolve(__dirname, "src/top/index.html"),
      },
    },
  },
});
