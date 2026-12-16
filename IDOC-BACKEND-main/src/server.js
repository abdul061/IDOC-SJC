require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const authenticateUser = require("./middleware/auth.middleware");
const calendarController = require("./controllers/calendar.controller");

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

// CORS configuration - allow production frontend, local dev, and configured CORS_ORIGIN
const allowedOrigins = new Set(
  [
    "https://idoc-sjc-1.onrender.com",
    "https://sjctnc.idoc.adizcodez.com",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    ...(process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(",").map((item) => item.trim()).filter(Boolean)
      : []),
  ]
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// Normalize /api JSON responses to always include { success, data, error } while preserving legacy keys
app.use("/api", (req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (body && typeof body === "object" && !Array.isArray(body) && !Buffer.isBuffer(body)) {
      const success = typeof body.success === "boolean" ? body.success : res.statusCode < 400;
      const error = success ? null : body.error || body.message || "Request failed";
      const payloadEntries = Object.entries(body).filter(
        ([key]) => !["success", "data", "error", "message"].includes(key)
      );
      const inferredData =
        body.data !== undefined
          ? body.data
          : payloadEntries.length > 0
            ? Object.fromEntries(payloadEntries)
            : null;

      return originalJson({
        ...body,
        success,
        data: inferredData,
        error,
        ...(error && !body.message ? { message: error } : {}),
      });
    }
    return originalJson(body);
  };
  next();
});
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
app.use("/api/auth/me", require("./routes/auth.me.routes"));

app.use("/api/courses", require("./routes/course.routes"));
app.use("/api/classes", require("./routes/class.routes"));
app.use("/api/subjects", require("./routes/subject.routes"));
app.use("/api/topics", require("./routes/topic.routes"));
app.use("/api/content", require("./routes/content.routes"));

app.use("/api/staff", require("./routes/staff.routes"));
app.use("/api/teaching-plans", require("./routes/teachingPlan.routes"));

app.use("/api/student/progress", require("./routes/student.progress.routes"));
app.use("/api/student", require("./routes/student.profile.routes"));
app.use("/api/faculty", require("./routes/faculty.routes"));
app.use("/api/hod", require("./routes/hodProfile.routes"));
app.use("/api/onboarding", require("./routes/onboarding.routes"));
app.use("/api/admin", require("./routes/adminUsers.routes"));
app.use("/api/ai", require("./routes/ai.routes"));
app.use("/api/syllabus", require("./routes/syllabus.routes"));
app.use("/api/subject-assignments", require("./routes/subjectAssignment.routes"));
app.use("/api/teaching-content", require("./routes/teachingContent.routes"));
app.use("/api/academic-materials", require("./routes/academicMaterial.routes"));
app.use("/api/academic", require("./routes/calendar.routes"));
app.get("/api/academic-calendar-by-date", authenticateUser, calendarController.getAcademicCalendarByDate);
app.use("/api/notifications", require("./routes/notification.routes"));
app.use("/api/hod-departments", require("./routes/hodDepartment.routes"));
app.use("/api/staff-departments", require("./routes/staffDepartment.routes"));

const studentNotesRoutes = require("./routes/studentNotes.routes");
app.use("/api/students", studentNotesRoutes);

// Standardized 404 handler for unmatched API routes
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    data: null,
    error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global error handler ensuring JSON responses instead of HTML stack traces
app.use((err, _req, res, _next) => {
  console.error("Unhandled API error:", err);

  if (err?.name === "CastError") {
    return res.status(400).json({
      success: false,
      data: null,
      error: "Invalid resource ID format",
      message: "Invalid resource ID format",
    });
  }

  if (err?.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      data: null,
      error: err.message || "Validation failed",
      message: err.message || "Validation failed",
    });
  }

  const status = err?.status || err?.statusCode || 500;
  const message = err?.message || "Internal server error";

  return res.status(status).json({
    success: false,
    data: null,
    error: message,
    message,
  });
});

// Export the app for Vercel serverless functions
module.exports = app;

// For local development
if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`IDOC Backend running on port ${PORT}`);
  });
}
