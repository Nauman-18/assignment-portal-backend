// backend/routes/submissionRoutes.js
const express = require("express");
const router = express.Router();
const Submission = require("../models/Submission");
const Assignment = require("../models/Assignment");
const jwt = require("jsonwebtoken");

// helper: get user id from Authorization header (Bearer token) or from body/params
function getUserIdFromHeader(req) {
  const h = req.headers.authorization || req.headers.Authorization;
  if (!h || !h.startsWith("Bearer ")) return null;
  const token = h.split(" ")[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || "devsecret");
    // accept payload.id or payload._id
    return payload.id || payload._id || null;
  } catch (err) {
    return null;
  }
}

// POST /api/submissions
router.post("/", async (req, res) => {
  try {
    const { assignmentId, studentId, content, fileUrl } = req.body;
    const student = studentId || getUserIdFromHeader(req);
    if (!student) return res.status(400).json({ message: "studentId required or include valid JWT" });
    if (!assignmentId) return res.status(400).json({ message: "assignmentId required" });

    // ensure assignment exists
    const asg = await Assignment.findById(assignmentId);
    if (!asg) return res.status(404).json({ message: "Assignment not found" });

    const sub = await Submission.create({
      assignment: assignmentId,
      student,
      content: content || "",
      fileUrl: fileUrl || "",
    });

    return res.status(201).json(sub);
  } catch (err) {
    console.error("Create submission error:", err);
    if (err.code === 11000) return res.status(400).json({ message: "Already submitted" });
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/submissions/student/:studentId
router.get("/student/:studentId", async (req, res) => {
  try {
    const studentId = req.params.studentId || getUserIdFromHeader(req);
    if (!studentId) return res.status(400).json({ message: "studentId required" });

    const list = await Submission.find({ student: studentId })
      .populate("assignment")
      .sort({ createdAt: -1 })
      .lean();

    return res.json(list);
  } catch (err) {
    console.error("Get student submissions error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/submissions/assignment/:assignmentId  <-- teacher uses this
router.get("/assignment/:assignmentId", async (req, res) => {
  try {
    const { assignmentId } = req.params;
    if (!assignmentId) return res.status(400).json({ message: "assignmentId required" });

    // populate student name & email for teacher display
    const list = await Submission.find({ assignment: assignmentId })
      .populate("student", "name email")
      .sort({ createdAt: -1 })
      .lean();

    return res.json(list);
  } catch (err) {
    console.error("Get assignment submissions error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
