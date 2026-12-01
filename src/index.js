import "dotenv/config";
import app from "./app.js";
import connectDB from "./db/data_base_connection.js";

const port = Number(process.env.PORT) || 8000;

connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log(`Server is listening on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });
