# AI Prompt & Response Website

A complete full-stack application for AI-powered prompt enhancement and image generation with social media upload capabilities.

## 🚀 Features

- **AI Prompt Enhancement**: Uses OpenAI GPT-4o-mini to refine and enhance user prompts
- **Image Generation**: Creates 3 AI-generated images using DALL-E 3
- **Image Refinement**: Allows users to refine selected images with additional prompts
- **Social Media Integration**: Upload images to Instagram and Facebook
- **Modern UI**: React-based frontend with dark theme
- **Real-time Processing**: Live feedback during image generation

- **Modern Dark UI**: Clean, responsive design with excellent user experience
- **Prompt Enhancement**: Automatically improves user prompts for better AI responses
- **Real-time Loading**: Loading animations and status indicators
- **Error Handling**: User-friendly error messages and validation
- **Responsive Design**: Works perfectly on desktop and mobile devices

## 🏗️ Project Structure

```
AI-Prompt-Website/
├── frontend/          # React frontend application
│   ├── src/
│   │   ├── App.jsx    # Main React component
│   │   ├── index.css  # Modern dark theme styles
│   │   └── main.jsx   # React app entry point
│   ├── index.html     # HTML template
│   ├── package.json   # Frontend dependencies
│   └── vite.config.js # Vite configuration
└── backend/           # Express.js backend server
    ├── server.js      # Main server file
    ├── package.json   # Backend dependencies
    └── .env           # Environment variables (API keys)
```

## 🛠️ Installation & Setup

### Prerequisites

- **Node.js** (version 16 or higher)
- **OpenAI API Key** (get one from [OpenAI Platform](https://platform.openai.com/api-keys))

### Step 1: Clone and Setup Backend

1. Navigate to the backend directory:
```bash
cd AI-Prompt-Website/backend
```

2. Install backend dependencies:
```bash
npm install
```

3. Configure your OpenAI API key:
   - Open the `.env` file
   - Replace `your_api_key_here` with your actual OpenAI API key:
   ```
   OPENAI_API_KEY=sk-your-actual-api-key-here
   ```

4. Start the backend server:
```bash
npm start
```

The backend server will run on `http://localhost:5000`

### Step 2: Setup Frontend

1. Open a new terminal and navigate to the frontend directory:
```bash
cd AI-Prompt-Website/frontend
```

2. Install frontend dependencies:
```bash
npm install
```

3. Start the frontend development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## 🎯 How to Use

1. **Start both servers**: Make sure both backend (port 5000) and frontend (port 3000) are running
2. **Open the application**: Go to `http://localhost:3000` in your web browser
3. **Enter a prompt**: Type your question or prompt in the textarea
4. **Generate response**: Click "Generate Response" and wait for the AI to process
5. **View results**: See both the enhanced prompt and the final AI response

## 🔧 API Endpoints

### Backend API

- **Health Check**: `GET /api/health`
- **Generate Response**: `POST /api/generate`
  - Body: `{ "prompt": "Your prompt here" }`
  - Response: `{ "enhancedPrompt": "...", "aiResponse": "...", "success": true }`

## 🎨 Features Breakdown

### Frontend (React + Vite)
- Modern dark theme with gradient accents
- Responsive design for all screen sizes
- Loading states with spinner animations
- Error handling with user-friendly messages
- Clean typography and spacing
- Accessibility features (focus states, high contrast support)

### Backend (Express.js)
- CORS enabled for cross-origin requests
- Environment variable configuration
- Two-step AI process:
  1. Enhance the user's prompt
  2. Generate final response using enhanced prompt
- Comprehensive error handling
- API key security (not exposed to frontend)

## 🚀 Development Scripts

### Backend
```bash
npm start      # Start production server
npm run dev    # Start with nodemon (auto-restart)
```

### Frontend
```bash
npm run dev     # Start development server
npm run build   # Build for production
npm run preview # Preview production build
```

## 🔒 Security Notes

- Never commit your `.env` file with actual API keys
- The OpenAI API key is kept secure on the backend
- CORS is configured for local development

## 🎯 Example Usage

1. **Input**: "Explain quantum computing"
2. **Enhanced Prompt**: "Please provide a comprehensive explanation of quantum computing, including its fundamental principles, how it differs from classical computing, key concepts like qubits and superposition, current applications, and potential future impact on technology and society."
3. **AI Response**: Detailed explanation of quantum computing...

## 🛠️ Troubleshooting

- **Backend not starting**: Check if port 5000 is available
- **Frontend not connecting**: Ensure backend is running on port 5000
- **API errors**: Verify your OpenAI API key is correct and has credits
- **CORS issues**: Make sure both servers are running on the correct ports

## 📝 Technologies Used

- **Frontend**: React 18, Vite, Axios, Modern CSS
- **Backend**: Node.js, Express.js, OpenAI API, CORS, dotenv
- **AI Model**: GPT-4o-mini for both prompt enhancement and response generation