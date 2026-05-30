const http = require("http");
const fs = require("fs");
const path = require("path");

const port = Number(process.env.PORT || 8765);

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

function createServer(root = __dirname) {
  const safeRoot = path.resolve(root);

  return http.createServer((request, response) => {
    const requestedPath = decodeURI(new URL(request.url, `http://localhost:${port}`).pathname);
    const route = requestedPath === "/" ? "/index.html" : requestedPath;
    const filePath = path.resolve(safeRoot, route.replace(/^\/+/, ""));
    const relativePath = path.relative(safeRoot, filePath);

    if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
      response.writeHead(403);
      response.end("Forbidden");
      return;
    }

    fs.readFile(filePath, (error, content) => {
      if (error) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }

      response.writeHead(200, {
        "Content-Type": contentTypes[path.extname(filePath)] || "application/octet-stream",
      });
      response.end(content);
    });
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(port, "127.0.0.1", () => {
    console.log(`Dashboard disponível em http://127.0.0.1:${port}`);
  });
}

module.exports = { createServer };
