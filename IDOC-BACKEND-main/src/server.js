require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

// Database connection (only connect once)
let dbConnected = false;

const connectDB = async () => {
  if (dbConnected) return;
  try {
    await mongoose.connect(process.env.MONGO_URI);
    dbConnected = true;
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

// Import mongoose after the connection check
const mongoose = require("mongoose");
connectDB();

// Express app setup
const app = express();

// CORS configuration - allow Vercel domains
app.use(
  cors({
    origin: process.env.NODE_ENV === "production" ? "*" : "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json());
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "IDOC Backend is running",
  });
});

// Health check endpoint for Vercel
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "IDOC Backend is healthy",
  });
});

// All API routes
app.use("/api/auth/login", require("./routes/auth.login.routes"));
app.use("/api/auth/register", require("./routes/auth.register.routes"));
app.use("/api/auth/refresh", require("./routes/auth.refresh.routes"));
app.use("/api/auth/logout", require("./routes/auth.logout.routes"));

app.use("/api/courses", require("./routes/course.routes"));
app.use("/api/classes", require("./routes/class.routes"));
app.use("/api/subjects", require("./routes/subject.routes"));
app.use("/api/topics", require("./routes/topic.routes"));
app.use("/api/content", require("./routes/content.routes"));

app.use("/api/staff", require("./routes/staff.routes"));
app.use("/api/teaching-plans", require("./routes/teachingPlan.routes"));

app.use("/api/student/progress", require("./routes/student.progress.routes"));
app.use("/api/student", require("./routes/student.profile.routes"));
app.use("/api/ai", require("./routes/ai.routes"));
app.use("/api/syllabus", require("./routes/syllabus.routes"));
app.use("/api/subject-assignments", require("./routes/subjectAssignment.routes"));
app.use("/api/teaching-content", require("./routes/teachingContent.routes"));
app.use("/api/academic-materials", require("./routes/academicMaterial.routes"));
app.use("/api/academic", require("./routes/calendar.routes"));
app.use("/api/notifications", require("./routes/notification.routes"));
app.use("/api/hod-departments", require("./routes/hodDepartment.routes"));
app.use("/api/staff-departments", require("./routes/staffDepartment.routes"));

const studentNotesRoutes = require("./routes/studentNotes.routes");
app.use("/api/students", studentNotesRoutes);

// Export the app for Vercel serverless functions
module.exports = app;

// For local development
if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`IDOC Backend running on port ${PORT}`);
  });
}
