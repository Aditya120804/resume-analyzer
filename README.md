# 🎯 AI-Powered Resume Analyzer

A full-stack web application that analyzes resumes against job descriptions using **Google Gemini AI** and provides intelligent recommendations for improvement.

![Resume Analyzer](https://img.shields.io/badge/AI-Powered-blue) ![React](https://img.shields.io/badge/React-18.2.0-blue) ![Node.js](https://img.shields.io/badge/Node.js-Express-green) ![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green) ![Gemini AI](https://img.shields.io/badge/Gemini-AI-orange)

## ✨ Features

### 🤖 **AI-Powered Analysis**
- **Google Gemini AI** integration for intelligent resume evaluation
- **Intelligent scoring** (0-100) with detailed breakdown
- **Personalized recommendations** based on job requirements
- **Skills assessment** with individual scoring (0-10)

### 💾 **Data Persistence & Analytics**
- **MongoDB Atlas** integration for data storage
- **Analysis history** - Track all past resume evaluations
- **Job description library** - Save and reuse common job postings
- **Analytics dashboard** - View trends and usage statistics
- **Smart skill detection** from job descriptions

### 🎨 **Modern UI/UX**
- **Responsive React frontend** with modern design
- **Tabbed interface** for different features
- **Real-time analysis** with loading indicators
- **Visual score representation** with progress bars
- **Mobile-friendly** responsive design

### 🔧 **Robust Backend**
- **Express.js** server with comprehensive API
- **PDF processing** for resume text extraction
- **Error handling** with graceful fallback
- **Rate limiting** and retry logic for API calls
- **RESTful API** endpoints

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB Atlas account
- Google Gemini API key

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/resume-analyzer.git
   cd resume-analyzer
   ```

2. **Install Backend Dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install Frontend Dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Environment Setup**
   Create a `.env` file in the `backend` directory:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   MONGO_URI=your_mongodb_connection_string
   MONGO_DB=resumeAnalyzer
   PORT=5000
   ```

5. **Start the Application**
   
   **Backend:**
   ```bash
   cd backend
   npm run dev
   ```
   
   **Frontend:**
   ```bash
   cd frontend
   npm start
   ```

6. **Access the Application**
   Open [http://localhost:3000](http://localhost:3000) in your browser

## 📡 API Endpoints

### Core Endpoints
- `POST /analyze` - Analyze resume against job description
- `GET /health` - Check server and database status
- `GET /history` - Retrieve analysis history
- `GET /job-descriptions` - Get saved job descriptions
- `GET /analytics` - View usage analytics

### Example API Usage
```javascript
// Analyze a resume
const formData = new FormData();
formData.append('resume', pdfFile);
formData.append('jobDescription', 'Software Engineer position...');

const response = await fetch('/analyze', {
  method: 'POST',
  body: formData
});

const result = await response.json();
// Returns: { analysis: {...}, source: 'gemini' }
```

## 🧠 How It Works

1. **Upload Resume**: User uploads PDF resume file
2. **Job Description**: User provides target job description
3. **PDF Processing**: Backend extracts text from PDF
4. **AI Analysis**: Gemini AI analyzes resume vs. job requirements
5. **Intelligent Scoring**: AI provides scores, strengths, gaps, and recommendations
6. **Data Storage**: Results saved to MongoDB for history and analytics
7. **Results Display**: Frontend shows comprehensive analysis

## 🛠️ Technology Stack

### Frontend
- **React** 18.2.0 - Modern UI framework
- **Axios** - HTTP client for API calls
- **CSS3** - Responsive styling with animations

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **Mongoose** - MongoDB ODM
- **Multer** - File upload handling
- **pdf-parse** - PDF text extraction

### AI & External Services
- **Google Gemini AI** - Advanced language model for analysis
- **MongoDB Atlas** - Cloud database
- **PDF Processing** - Text extraction from resume files

### Development Tools
- **dotenv** - Environment variable management
- **CORS** - Cross-origin resource sharing
- **Git** - Version control

## 📊 Analytics Features

- **Total Analyses** - Track usage volume
- **Average Scores** - Monitor resume quality trends
- **Top Skills** - Most requested skills across job descriptions
- **Daily Activity** - Usage patterns over time

## 🔒 Security Features

- **Input validation** - File size and content validation
- **Error handling** - Graceful fallback mechanisms
- **Environment variables** - Secure API key management
- **Data sanitization** - Clean user inputs

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Google Gemini AI** for powerful language model capabilities
- **MongoDB Atlas** for reliable cloud database hosting
- **React Community** for excellent frontend framework

## 📧 Contact

**Aditya Kumar**
- GitHub: [@yourusername](https://github.com/yourusername)
- Email: your.email@example.com

---

⭐ **Star this repository if you found it helpful!**
