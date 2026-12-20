// Local preview with clean URLs, like GitHub Pages: /music serves music.html, /admin/ serves admin/index.html.
// Run "node scripts/serve.cjs" (or pass a port) and open http://127.0.0.1:8000/. No dependencies.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const port = Number(process.argv[2]) || 8000;
const types = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon',
    '.wav': 'audio/wav', '.mp4': 'video/mp4', '.otf': 'font/otf'
};

http.createServer((request, response) => {
    let file;
    try {
        file = path.join(root, decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    } catch {
        return response.writeHead(400).end();
    }
    // Never serve files outside the site folder.
    if (file !== root && !file.startsWith(root + path.sep)) return response.writeHead(403).end();
    if (request.url.split('?')[0].endsWith('/')) file = path.join(file, 'index.html');
    else if (!path.extname(file)) file += '.html';
    fs.readFile(file, (error, data) => {
        if (error) return response.writeHead(404).end('Not found');
        response.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' }).end(data);
    });
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`));
