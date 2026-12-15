require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const readline = require("readline");
const User = require("../models/User");

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const [key, inlineVal] = token.slice(2).split("=");
      if (inlineVal !== undefined) {
        args[key] = inlineVal;
      } else if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
        args[key] = argv[i + 1];
        i += 1;
      }
    }
  }
  return args;
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) =>
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    })
  );
}

async function run() {
  const args = parseArgs(process.argv.slice(2));

  const name = (args.name || process.env.ADMIN_NAME || (await ask("Admin Name: "))).trim();
  const email = (args.email || process.env.ADMIN_EMAIL || (await ask("Admin Email: ")))
    .trim()
    .toLowerCase();
  const password = args.password || process.env.ADMIN_PASSWORD || (await ask("Admin Password (min 8 chars): "));

  if (!name || !email || !password) {
    console.error("Error: Name, email, and password are required.");
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("Error: Password must be at least 8 characters long.");
    process.exit(1);
  }

  if (!process.env.MONGO_URI) {
    console.error("Error: MONGO_URI is not set in environment.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  try {
    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role === "admin") {
        console.log(`Admin account already exists for ${email}. No changes made.`);
      } else {
        console.error(
          `Error: An account with email ${email} already exists with role '${existing.role}'. Refusing to overwrite.`
        );
        process.exitCode = 1;
      }
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const admin = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "admin",
    });

    console.log(`Admin user provisioned successfully: ${admin.email} (id: ${admin._id})`);
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("Admin provisioning failed:", err.message);
  process.exit(1);
});
