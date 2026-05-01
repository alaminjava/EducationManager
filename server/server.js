const dotenv = require("dotenv");
const app = require("./app");
const connectDB = require("./config/db");

dotenv.config();

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Education Manager API running at http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error.message);
  process.exit(1);
});
