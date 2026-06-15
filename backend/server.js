const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");

const connectDB = require("./config/db");

dotenv.config();

connectDB();

console.log("Server file loaded");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Static Upload Folder
app.use(
  "/uploads",
  express.static(
    path.join(__dirname, "uploads")
  )
);

// Routes
app.use(
  "/api/auth",
  require("./routes/authRoutes")
);

app.use(
  "/api/user",
  require("./routes/userRoutes")
);

app.use(
  "/api/request",
  require("./routes/requestRoutes")
);

app.use(
  "/api/approval",
  require("./routes/approvalRoutes")
);

// Future Route (Verification)
app.use(
  "/api/verification",
  require("./routes/verificationRoutes")
);

// Test Route
app.get("/", (req, res) => {
  res.send("CampusEase API Running");
});

app.get("/test", (req, res) => {
  res.send("CampusEase Test Route Working");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(
    `Server Running On Port ${PORT}`
  );
});