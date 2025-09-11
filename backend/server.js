require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const pdf = require('pdf-parse');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const mongoose = require('mongoose');

// MongoDB Schemas
const analysisSchema = new mongoose.Schema({
    jobDescription: { type: String, required: true },
    resumeText: { type: String, required: true },
    analysis: {
        overallScore: { type: Number, required: true },
        strengths: [String],
        gaps: [String],
        recommendations: [String],
        skills: [{
            name: String,
            score: Number
        }]
    },
    source: { type: String, enum: ['gemini', 'fallback'], required: true },
    timestamp: { type: Date, default: Date.now },
    ipAddress: String,
    fileSize: Number
});

const jobDescriptionSchema = new mongoose.Schema({
    title: { type: String, required: true },
    company: String,
    description: { type: String, required: true },
    skills: [String],
    createdAt: { type: Date, default: Date.now },
    usageCount: { type: Number, default: 1 }
});

// MongoDB Models
const Analysis = mongoose.model('Analysis', analysisSchema);
const JobDescription = mongoose.model('JobDescription', jobDescriptionSchema);

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));
// Simple request logger
app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

const upload = multer({ storage: multer.memoryStorage() });
// Gemini client will be created lazily to allow running without an API key (fallback mode)
let genAI = null;
const API_VERSION = '1.0.0';

// MongoDB connection with confirmation
const connectToMongoDB = async () => {
    try {
        if (!process.env.MONGO_URI) {
            console.warn('⚠️  MONGO_URI not found in environment variables');
            console.log('📄 Running without database connection');
            return;
        }

        await mongoose.connect(process.env.MONGO_URI, {
            dbName: process.env.MONGO_DB || 'resumeAnalyzer'
        });
        
        console.log('✅ Successfully connected to MongoDB');
        console.log(`📊 Database: ${process.env.MONGO_DB || 'resumeAnalyzer'}`);
        
        // Test the connection
        const db = mongoose.connection.db;
        const stats = await db.stats();
        console.log(`🚀 MongoDB connection established successfully`);
        
    } catch (error) {
        console.error('❌ MongoDB connection error:', error.message);
        console.log('📄 Server will continue running without database connection');
    }
};

// Initialize MongoDB connection
connectToMongoDB();

// Simple health check
app.get('/health', (req, res) => {
    const mongoStatus = mongoose.connection.readyState;
    const mongoStates = {
        0: 'disconnected',
        1: 'connected',
        2: 'connecting',
        3: 'disconnecting'
    };
    
    res.json({ 
        ok: true, 
        model: 'gemini-1.5-flash',
        mongodb: {
            status: mongoStates[mongoStatus],
            database: process.env.MONGO_DB || 'resumeAnalyzer',
            connected: mongoStatus === 1
        },
        timestamp: new Date().toISOString()
    });
});

app.get('/', (_req, res) => {
    res.json({ 
        status: 'ok', 
        service: 'resume-analyzer', 
        version: API_VERSION, 
        endpoints: ['/health', '/analyze', '/history', '/job-descriptions', '/analytics'] 
    });
});

// Get analysis history
app.get('/history', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const skip = parseInt(req.query.skip) || 0;
        
        const analyses = await Analysis.find()
            .sort({ timestamp: -1 })
            .limit(limit)
            .skip(skip)
            .select('-resumeText -ipAddress'); // Don't expose sensitive data
            
        const total = await Analysis.countDocuments();
        
        res.json({
            analyses,
            pagination: {
                total,
                limit,
                skip,
                hasMore: skip + limit < total
            }
        });
    } catch (error) {
        console.error('History error:', error);
        res.status(500).json({ error: 'Failed to fetch analysis history' });
    }
});

// Get saved job descriptions
app.get('/job-descriptions', async (req, res) => {
    try {
        const jobDescriptions = await JobDescription.find()
            .sort({ usageCount: -1, createdAt: -1 })
            .limit(20);
            
        res.json({ jobDescriptions });
    } catch (error) {
        console.error('Job descriptions error:', error);
        res.status(500).json({ error: 'Failed to fetch job descriptions' });
    }
});

// Get analytics
app.get('/analytics', async (req, res) => {
    try {
        const totalAnalyses = await Analysis.countDocuments();
        const averageScore = await Analysis.aggregate([
            { $group: { _id: null, avgScore: { $avg: '$analysis.overallScore' } } }
        ]);
        
        const topSkills = await Analysis.aggregate([
            { $unwind: '$analysis.skills' },
            { $group: { 
                _id: '$analysis.skills.name', 
                avgScore: { $avg: '$analysis.skills.score' },
                count: { $sum: 1 }
            }},
            { $match: { count: { $gte: 2 } } },
            { $sort: { count: -1, avgScore: -1 } },
            { $limit: 10 }
        ]);
        
        const recentActivity = await Analysis.aggregate([
            { $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } },
                count: { $sum: 1 }
            }},
            { $sort: { _id: -1 } },
            { $limit: 7 }
        ]);
        
        res.json({
            totalAnalyses,
            averageScore: averageScore[0]?.avgScore || 0,
            topSkills,
            recentActivity
        });
    } catch (error) {
        console.error('Analytics error:', error);
        res.status(500).json({ error: 'Failed to fetch analytics' });
    }
});

// Helper: extract first JSON object from a string
function extractJson(text) {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
            try {
            return JSON.parse(text.slice(start, end + 1));
        } catch (_) {
            return null;
        }
    }
    return null;
}

app.post('/analyze', upload.single('resume'), async (req, res) => {
    try {
    console.log('POST /analyze received');
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded.' });
        }
        
        // File size validation for better Gemini success rate
        const maxFileSize = 2 * 1024 * 1024; // 2MB limit
        if (req.file.size > maxFileSize) {
            return res.status(400).json({ 
                error: `File too large (${Math.round(req.file.size / 1024 / 1024)}MB). Please use a file under 2MB for better AI analysis.` 
            });
        }
        
        const jobDescription = req.body.jobDescription || '';
        if (!jobDescription.trim()) {
            return res.status(400).json({ error: 'Job description is required.' });
        }
        
        // Job description length validation
        if (jobDescription.length < 20) {
            return res.status(400).json({ 
                error: 'Job description too short. Please provide at least 20 characters for better AI analysis.' 
            });
        }
        
    console.log('Job description length:', jobDescription.length, 'File size:', req.file.size);

        // Save or update job description for reuse
        try {
            const existingJD = await JobDescription.findOne({ 
                description: { $regex: jobDescription.substring(0, 100), $options: 'i' } 
            });
            
            if (existingJD) {
                existingJD.usageCount += 1;
                await existingJD.save();
            } else if (jobDescription.length > 50) { // Only save substantial job descriptions
                const jdDoc = new JobDescription({
                    title: 'Untitled Position',
                    description: jobDescription,
                    skills: jobDescription.toLowerCase().match(/\b(react|node|python|java|javascript|typescript|mongodb|sql|aws|docker|kubernetes|git)\b/g) || []
                });
                await jdDoc.save();
            }
        } catch (jdErr) {
            console.error('⚠️ Failed to save job description:', jdErr.message);
        }

            // Extract text from PDF (graceful fallback)
            let resumeText = '';
            try {
                const data = await pdf(req.file.buffer);
                resumeText = (data.text || '').replace(/[\r\t]+/g, ' ').replace(/[ ]{2,}/g, ' ').trim();
            } catch (parseErr) {
                console.error('PDF parse error:', parseErr?.message || parseErr);
                resumeText = '';
            }
            if (!resumeText) {
                // Still proceed with fallback/Gemini based only on JD; note to client
                resumeText = '[No extractable text found in PDF]';
            }

        // Trim to keep prompt size reasonable
        const MAX_CHARS = 20000;
        if (resumeText.length > MAX_CHARS) {
            resumeText = resumeText.slice(0, MAX_CHARS) + `\n\n[Truncated to first ${MAX_CHARS} characters]`;
        }

            // Attempt Gemini analysis with retry logic
            let geminiSuccess = false;
            let geminiResult = null;
            
            for (let attempt = 1; attempt <= 3; attempt++) {
                try {
                    console.log(`Attempting Gemini call... (attempt ${attempt}/3)`);
                    if (!genAI) {
                        if (!process.env.GEMINI_API_KEY) {
                            throw new Error('GEMINI_API_KEY not configured');
                        }
                        genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
                    }
                    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
                    const prompt = `You are an expert resume evaluator and career advisor. Provide detailed, personalized analysis of this resume against the job requirements.

IMPORTANT: Return ONLY valid JSON with these exact keys:
{
  "overallScore": (number 0-100),
  "strengths": ["specific strength 1", "specific strength 2", "specific strength 3"],
  "gaps": ["specific gap 1", "specific gap 2"],
  "recommendations": ["actionable recommendation 1", "actionable recommendation 2", "actionable recommendation 3"],
  "skills": [{"name": "skill_name", "score": number_0_to_10}]
}

Provide intelligent, personalized analysis based on the content. Be specific and actionable.

Job Description:
${jobDescription}

Resume Text:
${resumeText}`;

                    const result = await model.generateContent(prompt);
                    const response = await result.response;
                    const raw = await response.text();
                    const json = extractJson(raw) || { raw };
                    
                    // Validate that we got a proper analysis
                    if (json.overallScore && json.strengths && json.recommendations) {
                        geminiResult = json;
                        geminiSuccess = true;
                        console.log(`✅ Gemini analysis successful on attempt ${attempt}`);
                        break;
                    } else {
                        console.log(`⚠️ Gemini returned incomplete data on attempt ${attempt}`);
                        if (attempt === 3) throw new Error('Incomplete Gemini response');
                    }
                } catch (aiErr) {
                    console.error(`❌ Gemini attempt ${attempt} failed:`, aiErr?.status, aiErr?.statusText || aiErr?.message);
                    if (attempt === 3) {
                        console.log('🔄 All Gemini attempts failed, using fallback analysis');
                        break;
                    }
                    // Wait before retry
                    await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
                }
            }
            
            if (geminiSuccess) {
                // Save successful Gemini analysis to MongoDB
                try {
                    const analysisDoc = new Analysis({
                        jobDescription,
                        resumeText: resumeText.substring(0, 1000),
                        analysis: geminiResult,
                        source: 'gemini',
                        ipAddress: req.ip,
                        fileSize: req.file.size
                    });
                    await analysisDoc.save();
                    console.log('✅ Gemini analysis saved to MongoDB');
                } catch (saveErr) {
                    console.error('⚠️ Failed to save Gemini analysis:', saveErr.message);
                }
                
                return res.json({ analysis: geminiResult, source: 'gemini' });
            }
                // Fallback lightweight keyword-based analysis
                const jdTokens = jobDescription.toLowerCase().match(/[a-z0-9+#.]+/g) || [];
                const uniqueJd = Array.from(new Set(jdTokens)).filter(t => t.length > 2);
                const textLower = resumeText.toLowerCase();
                const skills = uniqueJd.slice(0, 25).map(name => ({
                    name,
                    score: Math.min(10, (textLower.includes(name) ? 7 : 0) + (textLower.split(name).length - 1 > 1 ? 3 : 0))
                }));
                const strengths = skills.filter(s => s.score >= 6).map(s => s.name);
                const gaps = skills.filter(s => s.score <= 2).map(s => s.name);
                const overallScore = Math.round((strengths.length / (skills.length || 1)) * 100);
                const recommendations = gaps.map(g => `Add more evidence for ${g} (projects, metrics, or keywords).`);
                
                const fallbackAnalysis = { overallScore, strengths, gaps, recommendations, skills };
                
                // Save fallback analysis to MongoDB
                try {
                    const analysisDoc = new Analysis({
                        jobDescription,
                        resumeText: resumeText.substring(0, 1000),
                        analysis: fallbackAnalysis,
                        source: 'fallback',
                        ipAddress: req.ip,
                        fileSize: req.file.size
                    });
                    await analysisDoc.save();
                    console.log('✅ Fallback analysis saved to MongoDB');
                } catch (saveErr) {
                    console.error('⚠️ Failed to save fallback analysis:', saveErr.message);
                }
                
                return res.json({
                    analysis: fallbackAnalysis,
                    source: 'fallback'
                });
            
    } catch (error) {
        console.error('Analyze error:', error?.stack || error);
        const status = error?.status || 500;
        const message = error?.message || 'Error analyzing resume.';
        res.status(status).json({ error: message });
    }
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
