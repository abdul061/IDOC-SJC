const express = require("express");
const authenticateUser = require("../middleware/auth.middleware");
const requireAdmin = require("../middleware/admin.middleware");
const c = require("../controllers/adminUsers.controller");

const router = express.Router();

router.use(authenticateUser, requireAdmin);

router.get("/reference-options", c.getReferenceOptions);
router.get("/users", c.listUsers);
router.get("/users/pending", c.listPendingApprovals);
router.get("/users/:id", c.getUserDetails);
router.put("/users/:id/academic-assignment", c.updateAcademicAssignment);
router.post("/users/:id/approve", c.approveUser);
router.post("/users/:id/reject", c.rejectUser);
router.patch("/users/:id/status", c.toggleUserStatus);

router.get("/change-requests", c.listChangeRequests);
router.post("/change-requests/:id/approve", c.approveChangeRequest);
router.post("/change-requests/:id/reject", c.rejectChangeRequest);

router.get("/enrollment-records", c.listEnrollmentRecords);
router.post("/enrollment-records", c.createEnrollmentRecord);

module.exports = router;
