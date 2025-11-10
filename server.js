// server.js
import express from "express";
import mongoose from "mongoose";
import cors from "cors";

// 🔹 Initialize Express app
const app = express();
app.use(express.json());
app.use(cors());

// ✅ MongoDB Connection
mongoose
  .connect("mongodb://127.0.0.1:27017/costAnalyzerDB", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB connected successfully"))
  .catch((err) => console.error("❌ MongoDB connection failed:", err));

// ✅ Mongoose Schema
const analysisSchema = new mongoose.Schema(
  {
    serviceName: { type: String, required: true },
    costBefore: { type: Number, required: true },
    costAfter: { type: Number, required: true },
    savings: { type: Number, required: true },
    recommendation: { type: String },
  },
  { timestamps: true }
);

// ✅ Model
const Analysis = mongoose.model("Analysis", analysisSchema);

// ✅ Root Route
app.get("/", (req, res) => {
  res.send("🚀 Cost Analyzer Backend is Running...");
});

// ✅ POST /api/analysis → Main Optimization Logic
app.post("/api/analysis", async (req, res) => {
  try {
    const { cost } = req.body;

    if (!cost || isNaN(cost)) {
      return res.status(400).json({ message: "Invalid cost value" });
    }

    // 🔹 Determine Reduction Rate
    let reductionRate = 0.15;
    if (cost > 8000) reductionRate = 0.25;
    else if (cost > 4000) reductionRate = 0.2;

    // 🔹 Calculate Optimized Values
    const costAfter = Number((cost * (1 - reductionRate)).toFixed(2));
    const savings = Number((cost - costAfter).toFixed(2));

    // 🔹 Generate Recommendation
    let recommendation = "Review your costs regularly for efficiency.";
    if (reductionRate >= 0.25)
      recommendation = "Reduce unused instances for better cost efficiency.";
    else if (reductionRate >= 0.2)
      recommendation = "Consider autoscaling or on-demand pricing plans.";
    else recommendation = "Use scheduling to turn off unused resources.";

    // 🔹 Example: Set a default service name (you can make this dynamic later)
    const serviceName = "AWS EC2";

    // 🔹 Save to MongoDB
    const newAnalysis = new Analysis({
      serviceName,
      costBefore: cost,
      costAfter,
      savings,
      recommendation,
    });
    await newAnalysis.save();

    // 🔹 Send response to frontend
    res.json({
      original: cost,
      optimized: costAfter,
      saved: savings,
      suggestion: recommendation,
    });

    console.log("✅ Analysis saved:", newAnalysis);
  } catch (error) {
    console.error("❌ Error in /api/analysis:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ✅ GET /api/analysis → Fetch All Analyses
app.get("/api/analysis", async (req, res) => {
  try {
    const analyses = await Analysis.find().sort({ createdAt: -1 });
    res.json(analyses);
  } catch (error) {
    console.error("❌ Error fetching analyses:", error);
    res.status(500).json({ message: "Failed to fetch analyses" });
  }
});

// ✅ DELETE /api/analysis/:id → Delete a specific record
app.delete("/api/analysis/:id", async (req, res) => {
  try {
    await Analysis.findByIdAndDelete(req.params.id);
    res.json({ message: "Analysis deleted successfully" });
  } catch (error) {
    console.error("❌ Error deleting analysis:", error);
    res.status(500).json({ message: "Failed to delete analysis" });
  }
});

// ✅ Clear all analyses (optional)
app.delete("/api/clear", async (req, res) => {
  try {
    await Analysis.deleteMany({});
    res.json({ message: "All analyses cleared successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to clear analyses" });
  }
});

// ✅ Start Server
const PORT = 5000;
app.listen(PORT, () =>
  console.log(`🚀 Server running on http://localhost:${PORT}`)
);
