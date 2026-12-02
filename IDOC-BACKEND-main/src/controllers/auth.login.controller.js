const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const {
  recordFailedLogin,
  clearLoginAttempts,
} = require("../middleware/account.login.middleware");

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      recordFailedLogin(normalizedEmail);

      return res.status(401).json({
        success: false,
        message: "Invalid email or password 123",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      recordFailedLogin(normalizedEmail);

      return res.status(401).json({
        success: false,
        message: "Invalid email or password 1",
      });
    }

    clearLoginAttempts(normalizedEmail);

    // Short-lived access token
    const accessToken = jwt.sign(
      {
        id: user._id.toString(),
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "15m",
      }
    );

    // Long-lived refresh token
const refreshToken = jwt.sign(
  {
    id: user._id.toString(),
    role: user.role,
  },
  process.env.REFRESH_TOKEN_SECRET,
  {
    expiresIn: "7d",
  }
);

    // Store refresh token in database
    user.refreshToken = refreshToken;
    await user.save();

    // Send refresh token through HttpOnly cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",

      accessToken,

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

module.exports = {
  loginUser,
};