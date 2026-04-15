const express = require('express');
const mongoose = require('mongoose');
const app = express();

app.use(express.json());

// 1. Better Database Connection with Error Logging
const connectDB = async () => {
    try {
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(process.env.MONGODB_URI);
            console.log("MongoDB Connected...");
        }
    } catch (err) {
        console.error("MongoDB Connection Error:", err.message);
    }
};

app.post('/api/sync', async (req, res) => {
    // 2. Immediate Safety Check
    const apiKey = req.headers['x-api-key'];
    if (!apiKey || apiKey !== process.env.API_KEY) {
        return res.status(401).json({ error: "Unauthorized: Invalid API Key" });
    }

    const { collection, data } = req.body;

    // 3. Simple Validation Check
    if (!collection || !Array.isArray(data)) {
        return res.status(400).json({ error: "Bad Request: Data must be an array and collection is required." });
    }

    try {
        await connectDB(); // Ensure connection is active
        const db = mongoose.connection.db;

        // 4. Atomic-like Refresh: Delete then Insert
        // Note: For bigger projects, we'd use Transactions, but this is fine for now.
        await db.collection(collection).deleteMany({}); 
        
        if (data.length > 0) {
            await db.collection(collection).insertMany(data); 
        }
        
        return res.status(200).json({ 
            success: true,
            message: `Synced ${data.length} records to ${collection}` 
        });
    } catch (err) {
        return res.status(500).json({ error: "Server Error: " + err.message });
    }
});

module.exports = app;