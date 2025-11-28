// backend/routes/assignmentRoutes.js
const express = require("express");
const router = express.Router();
const Assignment = require("../models/Assignment");

/**
 * Helper to parse date string to Date or null
 */
function parseDateOrNull(v) {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * GET /api/assignments
 * - Query: ?status=published|draft
 * - Behavior:
 *    - If status provided -> filter by that status.
 *    - If no status provided:
 *        - If request comes from a teacher (req.user.payload.role === 'teacher') -> return all assignments
 *        - Otherwise (student or anonymous) -> return only published assignments
 */
router.get("/", async (req, res) => {
  try {
    const { status } = req.query;

    // Determine role from req.user.payload if present
    const role = req.user && req.user.payload && req.user.payload.role ? req.user.payload.role : null;

    const q = {};

    if (status) {
      q.status = status;
    } else {
      // default behavior: teachers see all, students/anonymous see only published
      if (role === "teacher") {
        // no extra filter
      } else {
        q.status = "published";
      }
    }

    // fetch assignments, include submitted info (fields already on model)
    const list = await Assignment.find(q)
      .select("-__v") // remove mongoose internal field
      .sort({ createdAt: -1 })
      .lean();

    return res.json(list);
  } catch (err) {
    console.error("Assignment list error:", err && (err.stack || err.message));
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * GET /api/assignments/teacher/:teacherId
 * - Returns assignments created by a specific teacher
 * - If status query provided, apply it
 */
router.get("/teacher/:teacherId", async (req, res) => {
  try {
    const { teacherId } = req.params;
    if (!teacherId) return res.status(400).json({ message: "teacherId required" });

    const { status } = req.query;
    const q = { createdBy: teacherId };
    if (status) q.status = status;

    const list = await Assignment.find(q).select("-__v").sort({ createdAt: -1 }).lean();
    return res.json(list);
  } catch (err) {
    console.error("Teacher assignment list error:", err && (err.stack || err.message));
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * POST /api/assignments
 * - Creates an assignment. createdBy comes from req.user.id (JWT) or fallback to body.createdBy
 */
router.post("/", async (req, res) => {
  try {
    const { title, description, dueDate, status } = req.body;
    if (!title || typeof title !== "string" || title.trim() === "") {
      return res.status(400).json({ message: "Title is required" });
    }

    // Prefer authenticated user id
    let createdBy = null;
    if (req.user && req.user.id) createdBy = req.user.id;
    else if (req.body.createdBy) createdBy = req.body.createdBy;

    if (!createdBy) {
      return res.status(400).json({ message: "createdBy (teacher id) required; include JWT or createdBy in body" });
    }

    const due = dueDate ? parseDateOrNull(dueDate) : null;
    if (dueDate && !due) return res.status(400).json({ message: "Invalid dueDate format" });

    const doc = await Assignment.create({
      title: title.trim(),
      description: description || "",
      dueDate: due,
      status: status || "draft",
      createdBy,
    });

    return res.status(201).json(doc);
  } catch (err) {
    console.error("Assignment create error:", err && (err.stack || err.message));
    if (err.name === "ValidationError") return res.status(400).json({ message: err.message });
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * PUT /api/assignments/:id
 * - Update fields (title, description, dueDate, status)
 */
router.put("/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const { title, description, dueDate, status } = req.body;
    const update = {};
    if (title !== undefined) update.title = title;
    if (description !== undefined) update.description = description;
    if (dueDate !== undefined) update.dueDate = dueDate ? parseDateOrNull(dueDate) : null;
    if (status !== undefined) update.status = status;

    const updated = await Assignment.findByIdAndUpdate(id, update, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ message: "Assignment not found" });
    return res.json(updated);
  } catch (err) {
    console.error("Assignment update error:", err && (err.stack || err.message));
    if (err.name === "ValidationError") return res.status(400).json({ message: err.message });
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * DELETE /api/assignments/:id
 */
router.delete("/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const removed = await Assignment.findByIdAndDelete(id);
    if (!removed) return res.status(404).json({ message: "Assignment not found" });
    return res.json({ message: "Deleted" });
  } catch (err) {
    console.error("Assignment delete error:", err && (err.stack || err.message));
    return res.status(500).json({ message: "Server error" });
  }
});
// DELETE assignment
router.delete("/:id", async (req, res) => {
  try {
    const id = req.params.id;

    const deleted = await Assignment.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    // also delete related submissions
    await Submission.deleteMany({ assignment: id });

    return res.json({ message: "Assignment deleted" });
  } catch (err) {
    console.error("Delete assignment error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
