import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import bodyParser from "body-parser";
import axios from "axios";

const app = express();


app.use(bodyParser.json());
app.use(express.json());

// ✅ Connect to Local MongoDB
mongoose
  .connect("mongodb+srv://urbanvoice:urbanvoice123@cluster0.mjtk1ld.mongodb.net/?appName=Cluster0", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.log("❌ MongoDB Connection Error:", err));

/* =====================
   SCHEMAS & MODELS
===================== */

// 👤 User Schema
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});
const User = mongoose.model("User", UserSchema);

// 📢 Announcement Schema
const AnnouncementSchema = new mongoose.Schema({
  title: String,
  content: String,
  date: { type: Date, default: Date.now },
  department: String,
});
const Announcement = mongoose.model("Announcement", AnnouncementSchema);

// 🎉 Event Schema
const EventSchema = new mongoose.Schema({
  title: String,
  description: String,
  date: { type: Date, default: Date.now },
  department: String,
});
const Event = mongoose.model("Event", EventSchema);

// 🧾 Complaint Schema
const ComplaintSchema = new mongoose.Schema({
  title: String,
  descriptions: [String],
  location: String,
  department: String,
  status: { type: String, default: "Registered" },
  date: { type: Date, default: Date.now },
  count: { type: Number, default: 1 },
});
const Complaint = mongoose.model("Complaint", ComplaintSchema);

// ✅ Solved Complaints (Optional)
const SolvedComplaintSchema = new mongoose.Schema({
  title: String,
  descriptions: [String],
  location: String,
  department: String,
  resolvedDate: { type: Date, default: Date.now },
  count: Number,
});
const SolvedComplaint = mongoose.model("SolvedComplaint", SolvedComplaintSchema);

/* =====================
   ROUTES
===================== */

/* ---------- USER ROUTES ---------- */
app.post("/api/register", async (req, res) => {
  try {
    const { name, phone, password } = req.body;
    if (!name || !phone || !password)
      return res.status(400).json({ message: "All fields are required" });

    const existingUser = await User.findOne({ name });
    if (existingUser)
      return res
        .status(400)
        .json({ message: "User already exists. Please log in." });

    const user = new User({ name, phone, password });
    await user.save();
    res.json({ message: "✅ Registration successful!", user });
  } catch (err) {
    console.error("❌ Registration Error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    let { name, password } = req.body;
    const user = await User.findOne({ name });
    if (!user)
      return res
        .status(400)
        .json({ message: "User not found. Please register first." });
    if (user.password !== password)
      return res.status(400).json({ message: "Invalid password. Try again." });

    res.json({ message: "✅ Login successful!", user });
  } catch (err) {
    console.error("❌ Login Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ---------- ANNOUNCEMENTS ---------- */
/*app.post("/api/announcements", async (req, res) => {
  try {
    const { title, content, department } = req.body;
    const ann = new Announcement({ title, content, department });
    await ann.save();
    res.json({ message: "Announcement added!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});*/

app.get("/api/announcements", async (req, res) => {
  try {
    const anns = await Announcement.find();
    res.json(anns);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- EVENTS ---------- */
/*app.post("/api/events", async (req, res) => {
  try {
    const { title, description, department } = req.body;
    const event = new Event({ title, description, department });
    await event.save();
    res.json({ message: "Event added!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});*/

app.get("/api/events", async (req, res) => {
  try {
    const events = await Event.find();
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- COMPLAINTS ---------- */
app.post("/api/complaints", async (req, res) => {
  try {
    const { title, descriptions, location, department } = req.body;
    const complaint = new Complaint({ title, descriptions, location, department });
    await complaint.save();
    res.json({ message: "Complaint added successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/complaints", async (req, res) => {
  try {
    const complaints = await Complaint.find();
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- STATUS UPDATE ---------- */
app.patch("/api/complaints/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await Complaint.findByIdAndUpdate(req.params.id, { status }, { new: true });

    if (!updated) return res.status(404).json({ message: "Complaint not found" });

    // ✅ If completed, move to solved collection
    if (status === "Completed") {
      const solved = new SolvedComplaint({
        title: updated.title,
        descriptions: updated.descriptions,
        location: updated.location,
        department: updated.department,
        count: updated.count,
      });
      await solved.save();
      await Complaint.findByIdAndDelete(req.params.id);
    }

    res.json({ message: "✅ Status updated successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- TRACKING ---------- */
app.get("/api/complaints/track", async (req, res) => {
  try {
    const { title, location } = req.query;

    if (!title || !location) {
      return res
        .status(400)
        .json({ message: "Both title and location are required" });
    }

    // 1️⃣ Search in active complaints first
    let complaint = await Complaint.findOne({
      title: { $regex: new RegExp(title, "i") },
      location: { $regex: new RegExp(location, "i") },
    });

    // 2️⃣ If not found, check in solved complaints
    if (!complaint) {
      complaint = await SolvedComplaint.findOne({
        title: { $regex: new RegExp(title, "i") },
        location: { $regex: new RegExp(location, "i") },
      });

      if (complaint) {
        // Add a fake "status" field so tracking shows "Completed"
        complaint = complaint.toObject();
        complaint.status = "Completed";
      }
    }

    if (!complaint) {
      return res.status(404).json({ message: "Complaint not found" });
    }

    res.json(complaint);
  } catch (err) {
    console.error("❌ Tracking error:", err);
    res.status(500).json({ error: err.message });
  }
});


/* ---------- SOLVED COMPLAINTS ---------- */
app.get("/api/solved", async (req, res) => {
  try {
    const solved = await SolvedComplaint.find();
    res.json(solved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- DEFAULT ROUTE ---------- */
app.get("/", (req, res) => res.send("UrbanVoice Backend Running ✅"));

/* ---------- START SERVER ---------- */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));


/* =====================
   🔔 NOTIFICATIONS SYSTEM
===================== */

const NotificationSchema = new mongoose.Schema({
  message: String,
  department: String, // optional, for department-specific notifications
  date: { type: Date, default: Date.now },
  read: { type: Boolean, default: false }, // whether seen or not
});

const Notification = mongoose.model("Notification", NotificationSchema);

/* ---------- CREATE MANUAL NOTIFICATION ---------- */
app.post("/api/notifications", async (req, res) => {
  try {
    const { message, department } = req.body;
    const notif = new Notification({ message, department });
    await notif.save();
    res.json({ message: "✅ Notification sent!" });
  } catch (err) {
    console.error("❌ Notification Creation Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ---------- AUTO NOTIFICATION: ANNOUNCEMENT ---------- */
app.post("/api/announcements", async (req, res) => {
  try {
    const { title, content, department } = req.body;

    const ann = new Announcement({ title, content, department });
    await ann.save();

    // 🔔 Automatically create notification
    const notif = new Notification({
      message: `📢 New Announcement: ${title}`,
      department,
    });
    await notif.save();

    res.json({ message: "✅ Announcement added and notification created!" });
  } catch (err) {
    console.error("❌ Announcement Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ---------- AUTO NOTIFICATION: EVENT ---------- */
app.post("/api/events", async (req, res) => {
  try {
    const { title, description, department } = req.body;

    const event = new Event({ title, description, department });
    await event.save();

    // 🔔 Automatically create notification
    const notif = new Notification({
      message: `🎉 New Event: ${title}`,
      department,
    });
    await notif.save();

    res.json({ message: "✅ Event added and notification created!" });
  } catch (err) {
    console.error("❌ Event Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ---------- AUTO NOTIFICATION: COMPLAINT COMPLETED ---------- */
app.patch("/api/complaints/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await Complaint.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: "Complaint not found" });

    // ✅ If completed, move to solved and notify
    if (status === "Completed") {
      const solved = new SolvedComplaint({
        title: updated.title,
        descriptions: updated.descriptions,
        location: updated.location,
        department: updated.department,
        count: updated.count,
      });
      await solved.save();
      await Complaint.findByIdAndDelete(req.params.id);

      // 🔔 Notification for completion
      const notif = new Notification({
        message: `✅ Complaint "${updated.title}" has been marked as Completed.`,
        department: updated.department,
      });
      await notif.save();
    }

    res.json({ message: "✅ Status updated successfully!" });
  } catch (err) {
    console.error("❌ Status Update Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ---------- GET UNREAD NOTIFICATIONS ---------- */
app.get("/api/notifications", async (req, res) => {
  try {
    const notifs = await Notification.find({ read: false }).sort({ date: -1 });
    res.json(notifs);
  } catch (err) {
    console.error("❌ Fetch Notifications Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/* ---------- MARK NOTIFICATIONS AS READ ---------- */
app.patch("/api/notifications/read", async (req, res) => {
  try {
    await Notification.updateMany({ read: false }, { read: true });
    res.json({ message: "✅ Notifications marked as read!" });
  } catch (err) {
    console.error("❌ Mark Read Error:", err);
    res.status(500).json({ error: err.message });
  }
});
const cors = require('cors');
app.use(cors({
  origin: "https://mahek-gunani.github.io" // Replace with your GitHub username
}));