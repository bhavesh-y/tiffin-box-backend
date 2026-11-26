// Run once:  npm run seed   -> creates an admin account (admins can't self-register)
require("dotenv").config();
const dns = require("dns");
try { dns.setDefaultResultOrder?.("ipv4first"); } catch { /* ignore */ }

const mongoose = require("mongoose");
let bcrypt;
try {
  bcrypt = require("bcryptjs");
} catch {
  bcrypt = require("bcrypt");
}
const User = require("./models/User");

(async () => {
  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/tiffinbox";
  try {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    } catch (e) {
      if (/EBADRESP|querySrv/i.test(e.message)) {
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
      } else {
        throw e;
      }
    }

    const email = "admin@tiffinbox.com";
    const existing = await User.findOne({ email });
    if (existing) {
      console.log("Admin already exists ->", email);
    } else {
      await User.create({
        name: "Admin",
        email,
        passwordHash: await bcrypt.hash("admin123", 10),
        role: "admin",
      });
      console.log("Admin created ->", email, "/ admin123 (change this password)");
    }
  } catch (err) {
    console.error("Admin creation failed:", err.message);
    if (/whitelist|ServerSelection/i.test(err.message)) {
      console.error("Make sure your IP is whitelisted in Atlas Network Access or local MongoDB is started.");
    }
    process.exit(1);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
