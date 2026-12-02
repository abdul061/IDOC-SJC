const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Register models so mongoose.model() lookups work
require("/home/abdul/Projects/IDOC/IDOC-BACKEND-main/src/models/User");
require("/home/abdul/Projects/IDOC/IDOC-BACKEND-main/src/models/StudentProfile");
require("/home/abdul/Projects/IDOC/IDOC-BACKEND-main/src/models/Class");

mongoose
  .connect("mongodb://localhost:27017/relearn")
  .then(async () => {
    const User = mongoose.model("User");
    const StudentProfile = mongoose.model("StudentProfile");

    const hashPassword = async (password) => bcrypt.hash(password, 10);

    const users = [
      { name: "John Student", email: "student@idoc.edu", role: "student" },
      { name: "Jane Staff", email: "staff@idoc.edu", role: "staff" },
      { name: "Dr. Admin", email: "hod@idoc.edu", role: "hod" },
    ];

    for (const u of users) {
      await User.findOneAndUpdate(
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
      console.log("User ensured:", u.email, "(", u.role, ")");
    }

    const student = await User.findOne({ email: "student@idoc.edu" });

    // Reference an existing class so the notes endpoint (class._id) does not crash
    const Class = mongoose.model("Class");
    const existingClass = await Class.findOne().lean();
    const classRef = existingClass ? existingClass._id : null;

    await StudentProfile.findOneAndUpdate(
      { student: student._id },
      {
        $set: {
          student: student._id,
          class: classRef,
          section: null,
          year: 1,
          semester: 1,
        },
      },
      { upsert: true, new: true }
    );
    console.log(
      "Student profile ensured for:",
      student.email,
      "class:",
      classRef || "none"
    );

    mongoose.connection.close();
    console.log("Done! Dummy users ensured with hashed passwords.");
  })
  .catch((err) => {
    console.error("Error:", err);
    process.exit(1);
  });
