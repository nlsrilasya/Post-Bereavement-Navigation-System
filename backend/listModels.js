const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function main() {
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
  
  try {
    // If listModels is supported in this SDK
    if (typeof genAI.listModels === 'function') {
      console.log('listModels signature found...?');
    }
    
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GOOGLE_API_KEY}`);
    const data = await response.json();
    const flashModels = data.models
        .filter(m => m.name.includes('flash') && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => m.name);
    console.log(flashModels);
  } catch (error) {
    console.error('Error fetching models:', error);
  }
}

main();
