# 🇧🇩 Bangla Dialect Inventory Manager

An intelligent, voice-controlled inventory management system designed specifically for the diverse linguistic landscape of Bangladesh. This application leverages cutting-edge Multimodal AI to understand regional dialects and manage stock levels in real-time.

![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![Tailwind](https://img.shields.io/badge/Tailwind-4.0-38B2AC?logo=tailwind-css)
![Gemini](https://img.shields.io/badge/Google-Gemini--3--Flash-4285F4?logo=google-gemini)

## 🌟 Key Features

- **🎙️ Dialect-Aware Voice Control**: Supports various Bangladeshi dialects including Dhaka, Chattogram, Sylhet, Noakhali, Barishal, Rangpur, Rajshahi, and Mymensingh.
- **🤖 Multimodal AI Processing**: Uses Google Gemini 3 Flash to directly analyze raw audio, ensuring high accuracy even with regional accents.
- **📊 Real-time Dashboard**: Interactive charts and stock level visualizations using Recharts.
- **📝 Intent Extraction**: Automatically converts dialectal speech into standard Suddho Bangla and extracts product names, quantities, and units.
- **💾 Offline-Ready**: Data is persisted locally using `localStorage`, making it reliable for small shopkeepers with intermittent internet.
- **⚡ Modern UI/UX**: Built with Tailwind CSS and Framer Motion for a smooth, professional "Enterprise" feel.

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite
- **Styling**: Tailwind CSS 4.0
- **Animations**: Framer Motion (Motion/React)
- **AI Engine**: Google Gemini 3 Flash SDK (`@google/genai`)
- **Charts**: Recharts
- **Icons**: Lucide React

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- A Google Gemini API Key (Get it from [Google AI Studio](https://aistudio.google.com/app/apikey))

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/bangla-dialect-inventory.git
   cd bangla-dialect-inventory
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   Create a `.env` file in the root directory and add your Gemini API key:
   ```env
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```

5. **Open the app**:
   Navigate to `http://localhost:3000` in your browser.

## 📖 Usage Guide

1. **Voice Command**: Click the microphone icon and speak in your dialect.
   - *Example (Chattogram)*: "আঁরে দুই কেজি আলু দে" (Give me 2kg potato)
   - *Example (Standard)*: "৫ কেজি চাল স্টকে যোগ করো" (Add 5kg rice to stock)
2. **AI Analysis**: The app will record the audio, send it to Gemini, and display the detected dialect and the standard Bangla translation.
3. **Inventory Update**: The stock levels will update automatically, and a record will appear in the "Recent Activity" log.
4. **Manual Fallback**: If voice recognition is unavailable, use the text input field at the bottom of the voice section.

## 📁 Project Structure 

```Bangla Inventory
├── src/
│   ├── components/    # UI Components
│   ├── lib/           # Utility functions & AI services
│   │   ├── gemini.ts  # Gemini AI integration logic
│   │   └── utils.ts   # Tailwind class merger
│   ├── types.ts       # TypeScript interfaces
│   ├── App.tsx        # Main application logic
│   └── index.css      # Global styles & Tailwind imports
├── .env.example       # Example environment variables
├── package.json       # Dependencies and scripts
└── vite.config.ts     # Vite configuration
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the Apache-2.0 License.

---

*Developed for Internship Project .*