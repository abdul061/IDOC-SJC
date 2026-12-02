require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const connectDB = require("./config/db");

const loginRoutes = require("./routes/auth.login.routes");
const registerRoutes = require("./routes/auth.register.routes");
const refreshRoutes = require("./routes/auth.refresh.routes");
const logoutRoutes = require("./routes/auth.logout.routes");

const courseRoutes = require("./routes/course.routes");
const classRoutes = require("./routes/class.routes");
const subjectRoutes = require("./routes/subject.routes");
const topicRoutes = require("./routes/topic.routes");
const contentRoutes = require("./routes/content.routes");

const staffRoutes = require("./routes/staff.routes");
const progressRoutes = require("./routes/progress.routes");
const savedTopicRoutes = require("./routes/savedTopic.routes");
const studentProgressRoutes = require("./routes/student.progress.routes");
const studentProfileRoutes = require("./routes/student.profile.routes");

const aiRoutes = require("./routes/ai.routes");
const syllabusRoutes = require("./routes/syllabus.routes");
const teachingPlanRoutes = require("./routes/teachingPlan.routes");
const subjectAssignmentRoutes = require("./routes/subjectAssignment.routes");
const teachingContentRoutes = require("./routes/teachingContent.routes");
const academicMaterialRoutes = require("./routes/academicMaterial.routes");
const calendarRoutes = require("./routes/calendar.routes");
const notificationRoutes = require("./routes/notification.routes");
const hodDepartmentRoutes = require("./routes/hodDepartment.routes");
const staffDepartmentRoutes = require("./routes/staffDepartment.routes");

const app = express();


connectDB().then(() => require("./services/notificationScheduler.service").start());

app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "IDOC Backend is running",
  });
});

app.use("/api/auth/login", loginRoutes);
app.use("/api/auth/register", registerRoutes);
app.use("/api/auth/refresh", refreshRoutes);
app.use("/api/auth/logout", logoutRoutes);

app.use("/api/courses", courseRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/topics", topicRoutes);
app.use("/api/content", contentRoutes);

app.use(  "/api/student/progress",  progressRoutes);
// app.use("/api/saved-topics", savedTopicRoutes);

app.use("/api/staff", staffRoutes);
app.use('/api/teaching-plans', teachingPlanRoutes);

app.use("/api/student/progress", studentProgressRoutes);
app.use("/api/student", studentProfileRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/syllabus", syllabusRoutes);
app.use("/api/subject-assignments", subjectAssignmentRoutes);
app.use("/api/teaching-content", teachingContentRoutes);
app.use("/api/academic-materials", academicMaterialRoutes);
app.use("/api/academic", calendarRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/hod-departments", hodDepartmentRoutes);
app.use("/api/staff-departments", staffDepartmentRoutes);
const studentNotesRoutes = require("./routes/studentNotes.routes");
app.use(
  "/api/students",
  studentNotesRoutes
);
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`IDOC Backend running on port ${PORT}`);
});
