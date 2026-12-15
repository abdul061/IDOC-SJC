const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const ALLOWED_PUBLIC_ROLES = new Set(["student", "staff", "hod"]);

const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    const requestedRole = role ? String(role).trim().toLowerCase() : "student";

    if (requestedRole === "admin") {
      let callerIsAdmin = false;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith("Bearer ") && process.env.JWT_SECRET) {
        try {
          const decoded = jwt.verify(authHeader.split(" ")[1], process.env.JWT_SECRET);
          callerIsAdmin = decoded?.role === "admin";
        } catch {
          callerIsAdmin = false;
        }
      }
      if (!callerIsAdmin) {
        return res.status(403).json({
          success: false,
          message: "Administrator accounts cannot be self-registered",
        });
      }
    } else if (!ALLOWED_PUBLIC_ROLES.has(requestedRole)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role",
      });
    }

    const existingUser = await User.findOne({
      email: email.toLowerCase().trim(),
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: String(name).trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: requestedRole,
    });

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

module.exports = {
  registerUser,
};
