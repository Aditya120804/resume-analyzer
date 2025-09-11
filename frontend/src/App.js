import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

function App() {
    const [activeTab, setActiveTab] = useState('analyze');
    const [resume, setResume] = useState(null);
    const [jobDescription, setJobDescription] = useState('');
    const [analysis, setAnalysis] = useState(null);
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState([]);
    const [jobDescriptions, setJobDescriptions] = useState([]);
    const [analytics, setAnalytics] = useState(null);

    const API_BASE = 'http://localhost:5000';

    // Fetch data when switching tabs
    useEffect(() => {
        if (activeTab === 'history') {
            fetchHistory();
        } else if (activeTab === 'library') {
            fetchJobDescriptions();
        } else if (activeTab === 'analytics') {
            fetchAnalytics();
        }
    }, [activeTab]);

    const fetchHistory = async () => {
        try {
            const res = await axios.get(`${API_BASE}/history`);
            setHistory(res.data.analyses || []);
        } catch (error) {
            console.error('Error fetching history:', error);
        }
    };

    const fetchJobDescriptions = async () => {
        try {
            const res = await axios.get(`${API_BASE}/job-descriptions`);
            setJobDescriptions(res.data.jobDescriptions || []);
        } catch (error) {
            console.error('Error fetching job descriptions:', error);
        }
    };

    const fetchAnalytics = async () => {
        try {
            const res = await axios.get(`${API_BASE}/analytics`);
            setAnalytics(res.data);
        } catch (error) {
            console.error('Error fetching analytics:', error);
        }
    };

    const handleFileChange = (e) => {
        setResume(e.target.files[0] || null);
    };

    const handleJobDescriptionSelect = (description) => {
        setJobDescription(description);
        setActiveTab('analyze');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!resume || !jobDescription.trim()) {
            alert('Please upload a resume and provide a job description.');
            return;
        }
        setLoading(true);
        setAnalysis(null);
        try {
            const formData = new FormData();
            formData.append('resume', resume);
            formData.append('jobDescription', jobDescription);

            const res = await axios.post(`${API_BASE}/analyze`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setAnalysis(res.data);
        } catch (error) {
            console.error('Error analyzing resume:', error);
            const msg = error?.response?.data?.error || error?.message || 'Unknown error';
            setAnalysis({ error: msg });
            alert('Error analyzing resume. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const renderTabContent = () => {
        switch (activeTab) {
            case 'analyze':
                return <AnalyzeTab 
                    resume={resume}
                    jobDescription={jobDescription}
                    setJobDescription={setJobDescription}
                    handleFileChange={handleFileChange}
                    handleSubmit={handleSubmit}
                    loading={loading}
                    analysis={analysis}
                />;
            case 'history':
                return <HistoryTab history={history} />;
            case 'library':
                return <LibraryTab 
                    jobDescriptions={jobDescriptions} 
                    onSelect={handleJobDescriptionSelect}
                />;
            case 'analytics':
                return <AnalyticsTab analytics={analytics} />;
            default:
                return null;
        }
    };

    return (
        <div className="App">
            <header className="App-header">
                <h1>🎯 Resume Analyzer Pro</h1>
                <p>AI-Powered Resume Analysis with Smart Insights</p>
            </header>
            
            <nav className="tab-navigation">
                <button 
                    className={`tab ${activeTab === 'analyze' ? 'active' : ''}`}
                    onClick={() => setActiveTab('analyze')}
                >
                    📊 Analyze
                </button>
                <button 
                    className={`tab ${activeTab === 'history' ? 'active' : ''}`}
                    onClick={() => setActiveTab('history')}
                >
                    📜 History
                </button>
                <button 
                    className={`tab ${activeTab === 'library' ? 'active' : ''}`}
                    onClick={() => setActiveTab('library')}
                >
                    📝 Job Library
                </button>
                <button 
                    className={`tab ${activeTab === 'analytics' ? 'active' : ''}`}
                    onClick={() => setActiveTab('analytics')}
                >
                    📈 Analytics
                </button>
            </nav>

            <main className="main-content">
                {renderTabContent()}
            </main>
        </div>
    );
}

// Analyze Tab Component
const AnalyzeTab = ({ resume, jobDescription, setJobDescription, handleFileChange, handleSubmit, loading, analysis }) => (
    <div className="tab-content">
        <form onSubmit={handleSubmit} className="analyze-form">
            <div className="form-row">
                <div className="form-group">
                    <label htmlFor="resume">📄 Upload Resume (PDF)</label>
                    <input type="file" id="resume" accept=".pdf" onChange={handleFileChange} />
                    {resume && <span className="file-selected">✅ {resume.name}</span>}
                </div>
            </div>
            
            <div className="form-group">
                <label htmlFor="jobDescription">💼 Job Description</label>
                <textarea
                    id="jobDescription"
                    rows="8"
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the job description here..."
                ></textarea>
            </div>
            
            <button type="submit" disabled={loading} className="analyze-btn">
                {loading ? '🔄 Analyzing...' : '🎯 Analyze Resume'}
            </button>
        </form>

        {loading && (
            <div className="spinner-container">
                <div className="spinner"></div>
                <p>AI is analyzing your resume...</p>
            </div>
        )}

        {analysis && !analysis.error && (
            <div className="analysis-results">
                <div className="score-card">
                    <h2>📊 Overall Score</h2>
                    <div className="score-circle">
                        <span className="score-number">{analysis.analysis?.overallScore || 0}</span>
                        <span className="score-label">/ 100</span>
                    </div>
                </div>

                <div className="results-grid">
                    <div className="result-card strengths">
                        <h3>💪 Strengths</h3>
                        <ul>
                            {(analysis.analysis?.strengths || []).map((strength, index) => (
                                <li key={index}>{strength}</li>
                            ))}
                        </ul>
                    </div>

                    <div className="result-card gaps">
                        <h3>🎯 Areas to Improve</h3>
                        <ul>
                            {(analysis.analysis?.gaps || []).map((gap, index) => (
                                <li key={index}>{gap}</li>
                            ))}
                        </ul>
                    </div>

                    <div className="result-card recommendations">
                        <h3>💡 Recommendations</h3>
                        <ul>
                            {(analysis.analysis?.recommendations || []).map((rec, index) => (
                                <li key={index}>{rec}</li>
                            ))}
                        </ul>
                    </div>

                    <div className="result-card skills">
                        <h3>🛠️ Skills Assessment</h3>
                        <div className="skills-list">
                            {(analysis.analysis?.skills || []).map((skill, index) => (
                                <div key={index} className="skill-item">
                                    <span className="skill-name">{skill.name}</span>
                                    <div className="skill-bar">
                                        <div 
                                            className="skill-progress" 
                                            style={{ width: `${(skill.score / 10) * 100}%` }}
                                        ></div>
                                    </div>
                                    <span className="skill-score">{skill.score}/10</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="analysis-meta">
                    <span className="analysis-source">
                        🤖 Powered by {analysis.source === 'gemini' ? 'Google Gemini AI' : 'Fallback Analysis'}
                    </span>
                </div>
            </div>
        )}

        {analysis && analysis.error && (
            <div className="error-result">
                <h3>❌ Error</h3>
                <p>{analysis.error}</p>
            </div>
        )}
    </div>
);

// History Tab Component
const HistoryTab = ({ history }) => (
    <div className="tab-content">
        <h2>📜 Analysis History</h2>
        {history.length === 0 ? (
            <div className="empty-state">
                <p>No analyses yet. Start by analyzing a resume!</p>
            </div>
        ) : (
            <div className="history-list">
                {history.map((item, index) => (
                    <div key={item._id || index} className="history-item">
                        <div className="history-header">
                            <span className="history-score">{item.analysis?.overallScore || 0}/100</span>
                            <span className="history-date">
                                {new Date(item.timestamp).toLocaleDateString()}
                            </span>
                        </div>
                        <div className="history-details">
                            <p><strong>Strengths:</strong> {(item.analysis?.strengths || []).slice(0, 2).join(', ')}</p>
                            <p><strong>Source:</strong> {item.source}</p>
                        </div>
                    </div>
                ))}
            </div>
        )}
    </div>
);

// Job Library Tab Component
const LibraryTab = ({ jobDescriptions, onSelect }) => (
    <div className="tab-content">
        <h2>📝 Job Description Library</h2>
        {jobDescriptions.length === 0 ? (
            <div className="empty-state">
                <p>No saved job descriptions yet. Analyze a resume to start building your library!</p>
            </div>
        ) : (
            <div className="library-list">
                {jobDescriptions.map((job, index) => (
                    <div key={job._id || index} className="library-item">
                        <div className="library-header">
                            <h4>{job.title}</h4>
                            <span className="usage-count">Used {job.usageCount || 1} times</span>
                        </div>
                        <p className="job-preview">
                            {job.description.substring(0, 150)}...
                        </p>
                        <div className="job-skills">
                            {(job.skills || []).map((skill, i) => (
                                <span key={i} className="skill-tag">{skill}</span>
                            ))}
                        </div>
                        <button 
                            className="use-job-btn"
                            onClick={() => onSelect(job.description)}
                        >
                            Use This Job Description
                        </button>
                    </div>
                ))}
            </div>
        )}
    </div>
);

// Analytics Tab Component
const AnalyticsTab = ({ analytics }) => (
    <div className="tab-content">
        <h2>📈 Analytics Dashboard</h2>
        {!analytics ? (
            <div className="loading">Loading analytics...</div>
        ) : (
            <div className="analytics-grid">
                <div className="analytics-card">
                    <h3>📊 Total Analyses</h3>
                    <div className="analytics-number">{analytics.totalAnalyses}</div>
                </div>
                
                <div className="analytics-card">
                    <h3>⭐ Average Score</h3>
                    <div className="analytics-number">{Math.round(analytics.averageScore)}/100</div>
                </div>
                
                <div className="analytics-card recent-activity">
                    <h3>📅 Recent Activity</h3>
                    <div className="activity-list">
                        {(analytics.recentActivity || []).map((day, index) => (
                            <div key={index} className="activity-item">
                                <span className="activity-date">{day._id}</span>
                                <span className="activity-count">{day.count} analyses</span>
                            </div>
                        ))}
                    </div>
                </div>

                {analytics.topSkills && analytics.topSkills.length > 0 && (
                    <div className="analytics-card top-skills">
                        <h3>🔥 Top Skills</h3>
                        <div className="skills-analytics">
                            {analytics.topSkills.map((skill, index) => (
                                <div key={index} className="skill-analytics-item">
                                    <span className="skill-name">{skill._id}</span>
                                    <span className="skill-count">{skill.count} mentions</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        )}
    </div>
);

export default App;
