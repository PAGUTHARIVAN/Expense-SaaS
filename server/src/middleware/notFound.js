// Mounted in app.js right after all valid API routers; if no route matched the incoming HTTP method and URL, it terminates the request with a clea JSON 404 instead of Express's default HTML Cannot GET /...page.
export const notFound = (req, res) => {
  res.status(404).json({ error: "Route not found!" });
};
