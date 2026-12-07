require("dotenv").config();
const mongoose = require("mongoose");
const Course = require("./src/models/Course");
const Class = require("./src/models/Class");
const Subject = require("./src/models/Subject");
const Syllabus = require("./src/models/Syllabus");

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected for seeding");

    // 1. Create Course "MSc IT" (code: MIT)
    const course = await Course.findOneAndUpdate(
      { code: "MIT" },
      { name: "MSc IT", code: "MIT", description: "Master of Science in Information Technology", durationYears: 2, isActive: true },
      { upsert: true, new: true }
    );
    console.log("Course created/found:", course.name, "code:", course.code);

    // 2. Create Class "MSc IT 2026-2028 Section A" with totalMembers: 18
    const classData = await Class.findOneAndUpdate(
      { name: "MSc IT 2026-2028", course: course._id, academicYear: "2026-2028" },
      {
        name: "MSc IT 2026-2028",
        course: course._id,
        year: 2026,
        semester: 1,
        section: "A",
        academicYear: "2026-2028",
        totalMembers: 18,
      },
      { upsert: true, new: true }
    );
    console.log("Class created/found:", classData.name, "section:", classData.section, "totalMembers:", classData.totalMembers);

    // 3. Create Subject "JAVA" with code "MIT21A"
    const javaSubject = await Subject.findOneAndUpdate(
      { code: "MIT21A", class: classData._id, year: 2026, semester: 1 },
      {
        name: "JAVA",
        code: "MIT21A",
        class: classData._id,
        year: 2026,
        semester: 1,
      },
      { upsert: true, new: true }
    );
    console.log("Subject created/found:", javaSubject.name, "code:", javaSubject.code);

    // 4. Create Syllabus for JAVA with 5 units
    const javaSyllabus = await Syllabus.findOneAndUpdate(
      { subject: javaSubject._id },
      {
        subject: javaSubject._id,
        units: [
          {
            identifier: "UNIT_I",
            number: 1,
            title: "Introduction to Classes & Objects in Java",
            hours: 15,
            topics: [
              { title: "Introduction to Java – Features of Java" },
              { title: "Data types" },
              { title: "Classes and Objects" },
              { title: "Constructors" },
              { title: "String Class" },
              { title: "Using Super" },
              { title: "Abstract class" },
            ],
          },
          {
            identifier: "UNIT_II",
            number: 2,
            title: "Packages, Interfaces and Threads",
            hours: 15,
            topics: [
              { title: "Creating Packages" },
              { title: "Importing Packages" },
              { title: "Interfaces – Defining an Interface" },
              { title: "Implementing Interfaces" },
              { title: "Exception Handling (Try, Catch, Throw and Throws)" },
              { title: "Thread" },
              { title: "Multithreading" },
            ],
          },
          {
            identifier: "UNIT_III",
            number: 3,
            title: "Working with Windows using AWT Classes",
            hours: 15,
            topics: [
              { title: "AWT – AWT Hierarchy (Components & Containers)" },
              { title: "AWT Controls (Label)" },
              { title: "AWT Controls (TextField)" },
              { title: "AWT Controls (TextArea)" },
              { title: "AWT Controls (CheckBox)" },
              { title: "AWT Controls (Button)" },
              { title: "Layouts" },
              { title: "Sample Program using AWT Controls" },
              { title: "Applets" },
              { title: "Introduction to Applets" },
              { title: "Life Cycle of Applets" },
              { title: "Sample program using Applets" },
            ],
          },
          {
            identifier: "UNIT_IV",
            number: 4,
            title: "Networks & RMI",
            hours: 15,
            topics: [
              { title: "Networks basics" },
              { title: "Socket Programming" },
              { title: "Proxy Servers" },
              { title: "TCP/IP Sockets" },
              { title: "InetAddress" },
              { title: "URL" },
              { title: "Datagrams" },
              { title: "Architecture of RMI" },
              { title: "An example program using RMI" },
            ],
          },
          {
            identifier: "UNIT_V",
            number: 5,
            title: "Database & Java Servlets",
            hours: 15,
            topics: [
              { title: "JDBC Overview" },
              { title: "JDBC Drivers" },
              { title: "Connection Class" },
              { title: "Command Class" },
              { title: "ResultSet Class" },
              { title: "Servlet – Servlet Overview" },
              { title: "Servlet Terminology" },
              { title: "HTTP Servlet Class" },
              { title: "Servlet Life cycle" },
              { title: "Session Tracking in Servlets (Cookies, Hidden Form Field, URL Rewriting, HTTP Session)" },
              { title: "Create a Servlet in NetBeans" },
            ],
          },
        ],
        status: "approved",
      },
      { upsert: true, new: true }
    );
    console.log("JAVA Syllabus created/found with", javaSyllabus.units.length, "units");

    // 5. Create Subject "RELATIONAL DATABASE MANAGEMENT SYSTEM" with code "MIT22A"
    const rdbmsSubject = await Subject.findOneAndUpdate(
      { code: "MIT22A", class: classData._id, year: 2026, semester: 1 },
      {
        name: "RELATIONAL DATABASE MANAGEMENT SYSTEM",
        code: "MIT22A",
        class: classData._id,
        year: 2026,
        semester: 1,
      },
      { upsert: true, new: true }
    );
    console.log("Subject created/found:", rdbmsSubject.name, "code:", rdbmsSubject.code);

    // 6. Create Syllabus for RDBMS with 4 units (60 Hrs total)
    const rdbmsSyllabus = await Syllabus.findOneAndUpdate(
      { subject: rdbmsSubject._id },
      {
        subject: rdbmsSubject._id,
        units: [
          {
            identifier: "UNIT_I",
            number: 1,
            title: "SQL Basics",
            hours: 15,
            topics: [
              { title: "Introduction to RDBMS" },
              { title: "Normalization: First Normal form" },
              { title: "Normalization: Second Normal form" },
              { title: "Normalization: Third Normal form" },
              { title: "Creating a Table" },
              { title: "Integrity Constraints" },
              { title: "Creating, Modifying and Dropping" },
              { title: "Select, from, where and Order by" },
              { title: "Logic and Value: Single value tests" },
              { title: "LIKE" },
              { title: "NULL and NOT NULL" },
              { title: "Simple tests against a list of values" },
              { title: "Combining logic" },
              { title: "Dropping tables" },
              { title: "Altering a table: Adding or modifying a column" },
              { title: "Changing Data: insert" },
              { title: "multiple inserts" },
              { title: "update" },
              { title: "merge" },
              { title: "delete" },
              { title: "rollback" },
              { title: "commit and Save point" },
            ],
          },
          {
            identifier: "UNIT_II",
            number: 2,
            title: "SQL Concepts",
            hours: 15,
            topics: [
              { title: "Data Types" },
              { title: "String Functions" },
              { title: "Single value functions" },
              { title: "Aggregate Functions" },
              { title: "List Functions" },
              { title: "Finding Rows with MAX or MIN" },
              { title: "Date Functions" },
              { title: "Conversion Functions" },
              { title: "Creating a view" },
              { title: "Stability of a view" },
              { title: "Order by views" },
              { title: "Creating a read only view" },
              { title: "Grouping Things Together: The use of group by and having" },
              { title: "views of Groups" },
              { title: "Sub Queries" },
              { title: "Advanced Sub Queries" },
              { title: "Outer Joins" },
              { title: "Natural and inner joins" },
              { title: "Union, Intersect, and minus" },
            ],
          },
          {
            identifier: "UNIT_III",
            number: 3,
            title: "Advanced SQL Concepts",
            hours: 15,
            topics: [
              { title: "Decode and Case: if, then, else" },
              { title: "Decode and Case" },
              { title: "Creating a table from a table" },
              { title: "Using Partitioned Tables: Creating a Partitioned Table" },
              { title: "Creating Sub Partitions" },
              { title: "Indexes" },
              { title: "Clusters" },
              { title: "Sequences" },
              { title: "Users, Roles and Privileges: Creating a user" },
              { title: "Password Management" },
              { title: "Standard Roles" },
              { title: "Format for grant command" },
              { title: "Revoking Privileges" },
              { title: "What users can Grant: Moving to another user" },
              { title: "Create Synonym" },
              { title: "Create a role" },
              { title: "Granting privileges to a role" },
              { title: "Granting a role to another role" },
              { title: "Adding password to a role" },
              { title: "Removing password from a role" },
              { title: "Enabling & Disabling Roles" },
              { title: "Revoking privileges from a role" },
              { title: "Drop a role" },
            ],
          },
          {
            identifier: "UNIT_IV",
            number: 4,
            title: "Using SQL*Loader to load data",
            hours: 15,
            topics: [
              { title: "The Control File" },
              { title: "Loading Variable length data" },
              { title: "Starting the load" },
              { title: "Syntax" },
              { title: "Managing the data loads" },
              { title: "Tuning Data Loads" },
              { title: "Using External Tables: Access an external data" },
              { title: "External table: Creation" },
              { title: "Limitation" },
              { title: "Benefits" },
              { title: "Implementing Types" },
              { title: "Object Views" },
              { title: "Methods" },
              { title: "Collectors (Nested Tables and Varying Arrays)" },
              { title: "Using Large Objects" },
              { title: "Advanced Object–Oriented Concepts" },
            ],
          },
        ],
        status: "approved",
      },
      { upsert: true, new: true }
    );
    console.log("RDBMS Syllabus created/found with", rdbmsSyllabus.units.length, "units");

    // 7. Create Subject "SOFTWARE TESTING" with code "MIT23A"
    const testingSubject = await Subject.findOneAndUpdate(
      { code: "MIT23A", class: classData._id, year: 2026, semester: 1 },
      {
        name: "SOFTWARE TESTING",
        code: "MIT23A",
        class: classData._id,
        year: 2026,
        semester: 1,
      },
      { upsert: true, new: true }
    );
    console.log("Subject created/found:", testingSubject.name, "code:", testingSubject.code);

    // 8. Create Syllabus for Software Testing with 5 units (75 Hrs total)
    const testingSyllabus = await Syllabus.findOneAndUpdate(
      { subject: testingSubject._id },
      {
        subject: testingSubject._id,
        units: [
          {
            identifier: "UNIT_I",
            number: 1,
            title: "Introduction",
            hours: 15,
            topics: [
              { title: "Principles of Testing" },
              { title: "Software Development Life Cycle Models: Phases of Software Project" },
              { title: "Quality, Quality Assurance and Quality Control" },
              { title: "Testing, Verification and Validation" },
              { title: "Process Model to represent different Phases" },
              { title: "Life Cycle Models: Waterfall Model" },
              { title: "Prototyping and Rapid Application Development Models" },
              { title: "Spiral or Iterative Model" },
              { title: "The V-Model" },
              { title: "Modified V-Model" },
            ],
          },
          {
            identifier: "UNIT_II",
            number: 2,
            title: "Types of Testing",
            hours: 15,
            topics: [
              { title: "White Box Testing: Static Testing" },
              { title: "Structural Testing" },
              { title: "Black Box Testing: Need for Black Box Testing" },
              { title: "Black Box Testing Techniques" },
              { title: "Integration Testing: Types of Integration Testing" },
              { title: "Defect Bash" },
              { title: "System and Acceptance Testing: Need for System Testing" },
              { title: "Functional System Testing" },
              { title: "Non-Functional Testing" },
            ],
          },
          {
            identifier: "UNIT_III",
            number: 3,
            title: "Specialized Testing",
            hours: 15,
            topics: [
              { title: "Performance Testing: Factors Governing Performance Testing" },
              { title: "Methodology for Performance Testing" },
              { title: "Tools for Performance Testing" },
              { title: "Process for Performance Testing" },
              { title: "Regression Testing: Types of Regression Testing" },
              { title: "Need for Regression Testing" },
              { title: "Regression Testing Methodologies" },
              { title: "Testing of Object Oriented Systems: Primer on Object Oriented Software" },
              { title: "Differences in OO Testing" },
            ],
          },
          {
            identifier: "UNIT_IV",
            number: 4,
            title: "Test Planning and Reporting",
            hours: 15,
            topics: [
              { title: "Test Planning" },
              { title: "Test Management" },
              { title: "Test Process" },
              { title: "Test Reporting" },
              { title: "Best Practices" },
            ],
          },
          {
            identifier: "UNIT_V",
            number: 5,
            title: "Software Tools",
            hours: 15,
            topics: [
              { title: "Software Test Automation: Skills needed for Automation" },
              { title: "What to Automate and Scope for Automation" },
              { title: "Design and Architecture for Automation" },
              { title: "Selecting a Test Tool" },
              { title: "Test Metrics and Measurements: Project Metrics" },
              { title: "Progress Metrics" },
              { title: "Productivity Metrics" },
            ],
          },
        ],
        status: "approved",
      },
      { upsert: true, new: true }
    );
    console.log("Software Testing Syllabus created/found with", testingSyllabus.units.length, "units");

// 9. Create Subject "CLOUD COMPUTING" with code "EMIT24A1"
const cloudSubject = await Subject.findOneAndUpdate(
  { code: "EMIT24A1", class: classData._id, year: 2026, semester: 1 },
  {
    name: "CLOUD COMPUTING",
    code: "EMIT24A1",
    class: classData._id,
    year: 2026,
    semester: 1,
  },
  { upsert: true, new: true }
);
console.log("Subject created/found:", cloudSubject.name, "code:", cloudSubject.code);

// 10. Create Syllabus for Cloud Computing with 5 units (75 Hrs total)
const cloudSyllabus = await Syllabus.findOneAndUpdate(
  { subject: cloudSubject._id },
  {
    subject: cloudSubject._id,
    units: [
      {
        identifier: "UNIT_I",
        number: 1,
        title: "Introduction to Cloud Computing",
        hours: 15,
        topics: [
          { title: "Cloud Computing: Definition" },
          { title: "Cloud Architecture" },
          { title: "Cloud Storage" },
          { title: "Advantages and Disadvantages of Cloud Computing" },
          { title: "Companies in the Cloud Today" },
          { title: "Cloud Services" },
          { title: "Cloud Types: The NIST Model" },
          { title: "The Cloud Cube Model" },
          { title: "Deployment Models" },
          { title: "Service Models Cloud Computing" },
          { title: "Service Models: Infrastructure as a Service (IaaS)" },
          { title: "Platform as a Service (PaaS)" },
          { title: "Software as a Service (SaaS)" },
        ],
      },
      {
        identifier: "UNIT_II",
        number: 2,
        title: "Developing Cloud Services",
        hours: 15,
        topics: [
          { title: "Web-Based Application" },
          { title: "Pros and Cons of Cloud Service Development" },
          { title: "Types of Cloud Service Development" },
          { title: "Software as a Service" },
          { title: "Platform as a Service" },
          { title: "Web Services" },
          { title: "On-Demand Computing" },
          { title: "Discovering Cloud Services Development Services and Tools" },
          { title: "Amazon EC2" },
          { title: "Google App Engine" },
          { title: "IBM Clouds" },
        ],
      },
      {
        identifier: "UNIT_III",
        number: 3,
        title: "Cloud Computing for Everyone",
        hours: 15,
        topics: [
          { title: "Centralizing Email Communications" },
          { title: "Collaborating on Schedules" },
          { title: "Collaborating on To-Do Lists" },
          { title: "Collaborating Contact Lists" },
          { title: "Cloud Computing for the Community" },
          { title: "Collaborating on Group Projects and Events" },
          { title: "Cloud Computing for the Corporation" },
        ],
      },
      {
        identifier: "UNIT_IV",
        number: 4,
        title: "Using Cloud Services",
        hours: 15,
        topics: [
          { title: "Collaborating on Calendars, Schedules and Task Management" },
          { title: "Exploring Online Scheduling Applications" },
          { title: "Exploring Online Planning and Task Management" },
          { title: "Collaborating on Event Management" },
          { title: "Collaborating on Contact Management" },
          { title: "Collaborating on Project Management" },
          { title: "Collaborating on Word Processing" },
          { title: "Collaborating on Databases" },
          { title: "Storing and Sharing Files" },
        ],
      },
      {
        identifier: "UNIT_V",
        number: 5,
        title: "Cloud Security and Challenges",
        hours: 15,
        topics: [
          { title: "Cloud computing security architecture: Architectural Considerations" },
          { title: "General Issues, Trusted Cloud Computing" },
          { title: "Secure Execution Environments and Communications" },
          { title: "Micro-architectures" },
          { title: "Identity Management and Access Control: Identity Management" },
          { title: "Access Control, Autonomic Security" },
          { title: "Cloud computing security challenges:" },
          { title: "Virtualization security management" },
          { title: "Virtual threats, VM Security Recommendations" },
          { title: "VM-Specific Security Techniques" },
          { title: "Secure Execution Environments and Communications in cloud" },
        ],
      },
    ],
    status: "approved",
  },
  { upsert: true, new: true }
);
console.log("Cloud Computing Syllabus created/found with", cloudSyllabus.units.length, "units");

    console.log("\n=== Seeding complete ===");
    console.log("All four subjects registered in the ERP system:");
    console.log("1. JAVA (MIT21A) - 75 Hrs, 5 units");
    console.log("2. RELATIONAL DATABASE MANAGEMENT SYSTEM (MIT22A) - 60 Hrs, 4 units");
    console.log("3. SOFTWARE TESTING (MIT23A) - 75 Hrs, 5 units");
    console.log("4. CLOUD COMPUTING (EMIT24A1) - 75 Hrs, 5 units");
    console.log("Class:", classData.name, classData.section, "- totalMembers:", classData.totalMembers);
    console.log("Syllabus units - JAVA:", javaSyllabus.units.map(u => `${u.number}: ${u.title}`).join(", "));
    console.log("Syllabus units - RDBMS:", rdbmsSyllabus.units.map(u => `${u.number}: ${u.title}`).join(", "));
    console.log("Syllabus units - SOFTWARE TESTING:", testingSyllabus.units.map(u => `${u.number}: ${u.title}`).join(", "));
    console.log("Syllabus units - CLOUD COMPUTING:", cloudSyllabus.units.map(u => `${u.number}: ${u.title}`).join(", "));

    await mongoose.disconnect();
  } catch (error) {
    console.error("Seeding error:", error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
