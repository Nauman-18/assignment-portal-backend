// backend/models/User.js
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["student", "teacher"], required: true },
  },
  { timestamps: true }
);

/**
 * Async pre-save hook WITHOUT using `next`.
 * Returning/throwing from this async function is supported by Mongoose.
 */
userSchema.pre("save", async function () {
  // `this` is the document
  if (!this.isModified("password")) {
    // nothing to do
    return;
  }

  // hash password
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare entered password with hashed password
userSchema.methods.matchPassword = function (entered) {
  return bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model("User", userSchema);
