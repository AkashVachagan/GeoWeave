const path = require('node:path');
const express = require('express');
const { initializeDatabase } = require('./db');
const { createGeoRouter, wantsJson } = require('./routes/geoRoutes');

const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const app = express();
const db = initializeDatabase();
const frontendDirectory = path.join(__dirname, '..', 'frontend');
const frontendEntryPath = path.join(frontendDirectory, 'index.html');

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});
app.use(express.static(frontendDirectory));
app.use(createGeoRouter(app, db, frontendEntryPath));

app.get('/', (_req, res) => {
  res.sendFile(frontendEntryPath);
});

app.use((req, res, next) => {
  if (req.method !== 'GET') {
    return next();
  }

  if (wantsJson(req)) {
    return res.status(404).json({
      error: 'Route not found.'
    });
  }

  if (req.path.startsWith('/api/')) {
    return res.status(404).send('Not found');
  }

  return res.sendFile(frontendEntryPath, (error) => {
    if (error) {
      next(error);
    }
  });
});

app.use((error, req, res, _next) => {
  const payload = {
    error: 'Internal server error.',
    details: error.message
  };

  if (wantsJson(req)) {
    res.status(500).json(payload);
    return;
  }

  res.status(500).send(`
    <html>
      <head><title>Server Error</title></head>
      <body style="font-family: Arial, sans-serif; padding: 2rem;">
        <h1>Server Error</h1>
        <p>${payload.error}</p>
        <pre>${payload.details}</pre>
      </body>
    </html>
  `);
});

function startServer(port = PORT) {
  return app.listen(port, () => {
    console.log(`Geo dashboard listening at http://localhost:${port}`);
  });
}

function registerShutdown(server) {
  const shutdown = () => {
    server.close();
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

if (require.main === module) {
  const server = startServer();
  registerShutdown(server);
}

module.exports = {
  app,
  db,
  startServer
};
