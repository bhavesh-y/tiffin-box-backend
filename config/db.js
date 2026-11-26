const mongoose = require("mongoose");
const dns = require("dns");

try {
  dns.setDefaultResultOrder?.("ipv4first");
} catch {
  // ignore older node versions
}

module.exports = async function connectDB() {
  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/tiffinbox";
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log("MongoDB connected");
  } catch (e) {
    // Retry with public DNS servers if SRV DNS query failed
    if (/EBADRESP|querySrv/i.test(e.message)) {
      try {
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
        console.log("MongoDB connected (via DNS fallback)");
        return;
      } catch (retryErr) {
        e = retryErr;
      }
    }

    console.error("MongoDB connection failed:", e.message);
    if (/ECONNREFUSED|ServerSelection/i.test(e.message) && /127\.0\.0\.1|localhost/.test(uri)) {
      console.error("\n>>> MongoDB is not running locally on this machine.");
      console.error(">>> Install MongoDB Community Server (tick 'Install as a Service'), then run this again.");
      console.error(">>> Or configure MONGO_URI in backend/.env with your MongoDB Atlas connection string.\n");
    } else if (/whitelist|ServerSelection|cluster/i.test(e.message) && /mongodb\+srv/i.test(uri)) {
      console.error("\n>>> MongoDB Atlas connection failed.");
      console.error(">>> 1. In MongoDB Atlas, verify your IP is whitelisted in Network Access (add 0.0.0.0/0 or your IP).");
      console.error(">>> 2. Verify your database username and password in backend/.env.\n");
    }
    process.exit(1);
  }
};
