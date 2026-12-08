require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "development_only_change_this_secret";

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true }
}, { timestamps: true });

const leadSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, default: "" },
  company: { type: String, default: "" },
  source: { type: String, default: "Website" },
  status: { type: String, enum: ["New", "Contacted", "Converted"], default: "New" },
  notes: [{ text: String, createdAt: { type: Date, default: Date.now } }],
  followUps: [{ text: String, dueDate: Date, completed: { type: Boolean, default: false }, createdAt: { type: Date, default: Date.now } }]
}, { timestamps: true });

const User = mongoose.model("User", userSchema);
const Lead = mongoose.model("Lead", leadSchema);

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Please log in to continue." });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Session expired. Please log in again." });
  }
}

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }
    const token = jwt.sign({ id: user._id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: "8h" });
    res.json({ token, admin: { name: user.name, email: user.email } });
  } catch (error) {
    res.status(500).json({ message: "Login failed.", error: error.message });
  }
});

app.get("/api/leads", auth, async (req, res) => {
  try {
    const { search = "", status = "" } = req.query;
    const filter = {};
    if (status && ["New", "Contacted", "Converted"].includes(status)) filter.status = status;
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: regex }, { email: regex }, { company: regex }];
    }
    const leads = await Lead.find(filter).sort({ createdAt: -1 });
    res.json(leads);
  } catch (error) {
    res.status(500).json({ message: "Could not load leads.", error: error.message });
  }
});

app.post("/api/leads", auth, async (req, res) => {
  try {
    const { name, email, phone = "", company = "", source = "Website", status = "New" } = req.body;
    if (!name?.trim() || !email?.trim()) return res.status(400).json({ message: "Name and email are required." });
    const lead = await Lead.create({ name, email, phone, company, source, status });
    res.status(201).json(lead);
  } catch (error) {
    res.status(400).json({ message: "Could not create lead.", error: error.message });
  }
});

app.put("/api/leads/:id", auth, async (req, res) => {
  try {
    const allowed = ["name", "email", "phone", "company", "source", "status"];
    const update = {};
    allowed.forEach(key => { if (req.body[key] !== undefined) update[key] = req.body[key]; });
    const lead = await Lead.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!lead) return res.status(404).json({ message: "Lead not found." });
    res.json(lead);
  } catch (error) {
    res.status(400).json({ message: "Could not update lead.", error: error.message });
  }
});

app.delete("/api/leads/:id", auth, async (req, res) => {
  try {
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) return res.status(404).json({ message: "Lead not found." });
    res.json({ message: "Lead deleted successfully." });
  } catch (error) {
    res.status(400).json({ message: "Could not delete lead.", error: error.message });
  }
});

app.post("/api/leads/:id/notes", auth, async (req, res) => {
  try {
    if (!req.body.text?.trim()) return res.status(400).json({ message: "Note cannot be empty." });
    const lead = await Lead.findByIdAndUpdate(req.params.id, {
      $push: { notes: { text: req.body.text.trim() } }
    }, { new: true });
    if (!lead) return res.status(404).json({ message: "Lead not found." });
    res.json(lead);
  } catch (error) {
    res.status(400).json({ message: "Could not add note.", error: error.message });
  }
});

app.post("/api/leads/:id/followups", auth, async (req, res) => {
  try {
    const { text, dueDate } = req.body;
    if (!text?.trim() || !dueDate) return res.status(400).json({ message: "Follow-up description and due date are required." });
    const lead = await Lead.findByIdAndUpdate(req.params.id, {
      $push: { followUps: { text: text.trim(), dueDate: new Date(dueDate) } }
    }, { new: true });
    if (!lead) return res.status(404).json({ message: "Lead not found." });
    res.json(lead);
  } catch (error) {
    res.status(400).json({ message: "Could not add follow-up.", error: error.message });
  }
});

app.patch("/api/leads/:id/followups/:followUpId", auth, async (req, res) => {
  try {
    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, "followUps._id": req.params.followUpId },
      { $set: { "followUps.$.completed": Boolean(req.body.completed) } },
      { new: true }
    );
    if (!lead) return res.status(404).json({ message: "Lead or follow-up not found." });
    res.json(lead);
  } catch (error) {
    res.status(400).json({ message: "Could not update follow-up.", error: error.message });
  }
});

app.get("/api/stats", auth, async (req, res) => {
  const [total, fresh, contacted, converted] = await Promise.all([
    Lead.countDocuments(), Lead.countDocuments({ status: "New" }),
    Lead.countDocuments({ status: "Contacted" }), Lead.countDocuments({ status: "Converted" })
  ]);
  res.json({ total, fresh, contacted, converted });
});

app.get("/api/health", (req, res) => res.json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" }));

async function start() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/future_fs_02_crm");
    console.log("MongoDB connected.");
    const email = (process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();
    let admin = await User.findOne({ email });
    if (!admin) {
      const password = await bcrypt.hash(process.env.ADMIN_PASSWORD || "ChangeMe123!", 12);
      admin = await User.create({
        name: process.env.ADMIN_NAME || "CRM Administrator",
        email,
        password
      });
      console.log(`Initial admin created: ${email}`);
    }
    app.listen(PORT, () => console.log(`Mini CRM running at http://localhost:${PORT}`));
  } catch (error) {
    console.error("Startup failed:", error.message);
    console.error("Check that MongoDB is running and your .env settings are correct.");
    process.exit(1);
  }
}
start();
