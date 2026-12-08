import { performance } from "node:perf_hooks";
export default function requestLogger(req, res, next) {
  const start = performance.now();
  res.on("finish", () => {
    console.log(`${new Date().toISOString()} [${req.method}] [${req.originalUrl.split("?")[0]}] [${res.statusCode}] [${(performance.now() - start).toFixed(2)} ms]`);
  });
  next();
}
