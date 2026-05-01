const mongoose = require("mongoose");

async function connectDB() {
  const mongoUri = process.env.MONGODB_URI || "mongodb://localhost:27017/";
  const dbName = process.env.MONGODB_DB || "EducationManagement";

  await mongoose.connect(mongoUri, {
    dbName,
    serverSelectionTimeoutMS: 5000,
  });

  console.log(`MongoDB connected to ${mongoUri}${dbName}`);
}

module.exports = connectDB;
