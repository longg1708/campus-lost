import "dotenv/config";
import { app } from "./app";
import { validateRequiredEnv } from "./env";
import { logJson } from "./logger";

validateRequiredEnv();

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  logJson(30, { msg: "CampusLost API started", port: PORT });
});
