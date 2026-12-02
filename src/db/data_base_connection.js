import mongoose from "mongoose";

let cachedConnectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI environment variable is not defined");
  }

  if (!cachedConnectionPromise) {
    cachedConnectionPromise = mongoose
      .connect(process.env.MONGO_URI)
      .then((instance) => {
        console.log(`MongoDB connected! DB Host: ${instance.connection.host}`);
        return instance.connection;
      })
      .catch((error) => {
        cachedConnectionPromise = null;
        console.error("MongoDB connection error:", error);
        throw error;
      });
  }

  return cachedConnectionPromise;
};

export default connectDB;
