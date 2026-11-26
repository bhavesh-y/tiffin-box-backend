const mongoose = require("mongoose");
const dns = require("dns");

try {
  dns.setDefaultResultOrder?.("ipv4first");
} catch {
  // ignore older node versions
}

// Fallback to configured Atlas database connection if MONGO_URI env var is not set in hosting dashboard
const DEFAULT_MONGO_URI = "mongodb+srv://phylichomes_db_user:jXqCl3iSv0q58Mu0@cluster0.42zkdab.mongodb.net/tiffinbox?retryWrites=true&w=majority";

module.exports = async function connectDB() {
  const uri = process.env.MONGO_URI || DEFAULT_MONGO_URI;

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log("MongoDB connected successfully");
  } catch (e) {
    // Retry with public DNS servers if SRV DNS query failed
    if (/EBADRESP|querySrv/i.test(e.message)) {
      try {
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
        console.log("MongoDB connected successfully (via DNS fallback)");
        return;
      } catch (retryErr) {
        e = retryErr;
      }
    }

    console.error("MongoDB connection failed:", e.message);
    if (/whitelist|ServerSelection|cluster/i.test(e.message) && /mongodb\+srv/i.test(uri)) {
      console.error("\n>>> MongoDB Atlas connection failed.");
      console.error(">>> 1. In MongoDB Atlas, verify your IP is whitelisted in Network Access (allow 0.0.0.0/0).");
      console.error(">>> 2. Verify your database username and password in MONGO_URI.\n");
    }
    process.exit(1);
  }
};
