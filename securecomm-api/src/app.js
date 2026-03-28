const express = require("express");
const cors = require("cors");
const env = require("./config/env");
const routes = require("./routes");
const { apiLimiter } = require("./middlewares/rateLimitMiddleware");
const { errorMiddleware, notFoundMiddleware } = require("./middlewares/errorMiddleware");

const app = express();

app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true,
  }),
);
app.use(express.json({ limit: env.requestBodyLimit }));
app.use(apiLimiter);

app.use("/api", routes);
app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;
