const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

require("dotenv").config({ path: "/home/abdul/Projects/IDOC/IDOC-BACKEND-main/.env" });

// Register models so mongoose.model() lookups work
require("/home/abdul/Projects/IDOC/IDOC-BACKEND-main/src/models/User");
require("/home/abdul/Projects/IDOC/IDOC-BACKEND-main/src/models/StudentProfile");
require("/home/abdul/Projects/IDOC/IDOC-BACKEND-main/src/models/Class");
require("/home/abdul/Projects/IDOC/IDOC-BACKEND-main/src/models/Course");
require("/home/abdul/Projects/IDOC/IDOC-BACKEND-main/src/models/HODDepartment");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/relearn";

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    const User = mongoose.model("User");
    const StudentProfile = mongoose.model("StudentProfile");
    const Class = mongoose.model("Class");
    const HODDepartment = mongoose.model("HODDepartment");

    const hashPassword = async (password) => bcrypt.hash(password, 10);

    const users = [
      { name: "John Student", email: "student@idoc.edu", role: "student" },
      { name: "Jane Staff", email: "staff@idoc.edu", role: "staff" },
      { name: "Dr. Admin", email: "hod@idoc.edu", role: "hod" },
    ];

    const createdUsers = {};

    for (const u of users) {
      const user = await User.findOneAndUpdate(
        { email: u.email },
        {
          $set: {
            name: u.name,
            password: await hashPassword("password123"),
            role: u.role,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      createdUsers[u.role] = user;
      console.log("User ensured:", u.email, "(", u.role, ")");
    }

    // Link HOD to MSCIT course department so course dropdown works in class creation
    const hodUser = createdUsers.hod;
    const mscitCourse = await Class.findOne().lean(); // Use Class collection to find course
    // Actually courses are in Course collection
    const Course = mongoose.model("Course");
    const mscit = await Course.findOne({ code: "MSCIT" }).lean();
    if (hodUser && mscit) {
      await HODDepartment.findOneAndUpdate(
        { hod: hodUser._id, department: mscit._id },
        { $set: { hod: hodUser._id, department: mscit._id, assignedBy: hodUser._id } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      console.log("HODDepartment link ensured: HOD -> MSCIT course");
    }

    // Ensure student profile references an existing class
    const studentUser = createdUsers.student;
    const existingClass = await Class.findOne().lean();
    const classRef = existingClass ? existingClass._id : null;
    if (studentUser) {
      await StudentProfile.findOneAndUpdate(
        { student: studentUser._id },
        {
          $set: {
            student: studentUser._id,
            class: classRef,
            section: null,
            year: 1,
            semester: 1,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      console.log(
        "Student profile ensured for:",
        studentUser.email,
        "class:",
        classRef || "none"
      );
    }

    mongoose.connection.close();
    console.log("Done! Dummy users ensured with hashed passwords in Atlas DB.");
  })
  .catch((err) => {
    console.error("Error:", err);
    process.exit(1);
  });
