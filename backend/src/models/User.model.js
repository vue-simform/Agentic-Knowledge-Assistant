import mongoose from "mongoose";

// Describes a "user" in MongoDB. Sample data comes from the seed script.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    // Must be unique, and is always saved in lowercase.
    email: { type: String, required: true, unique: true, lowercase: true },
    role: { type: String, enum: ["admin", "staff", "customer"], default: "customer" },
    city: String,
  },
  { timestamps: true } // Automatically adds createdAt and updatedAt.
);

export const User = mongoose.model("User", userSchema);
