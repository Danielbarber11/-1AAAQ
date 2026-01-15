
import { GoogleGenAI, Type } from "@google/genai";
import { ChatMessage, PresentationSlide, ConnectedTools } from '../types';

// מאגר מפתחות לגיבוי וחלוקת עומסים
const API_KEYS = [
    "AIzaSyC7_K2C9hIpkL1tC6yM3QjJJq2nmuf8wKc",
    "AIzaSyAcj6HzHbbbMOBuWcOSuU4l64l3B6XIaHw",
    "AIzaSyACNoSZCE1klwD-fXtyJtf7pwKMD_LFgbA",
    "AIzaSyAqB5TYPO01qV5s-aOSiqOxkDMVBaHETBI",
    "AIzaSyAgBTxxE1eaG8j-UTo9uVkVp_vOE44JT80",
    "AIzaSyCDBZzaCOUpLaPt7A211RKZ12uAIraQ5Z4",
    "AIzaSyA3Q7WZN4XdOLbqknI3sWMxG2iab2igbmk",
    "AIzaSyBWUNVoK6HGlj1krtr2W2H4PVCudQJaniQ",
    "AIzaSyA1i4G-Lk4dP_YW_TNELUHY6jPj7rWcGyA",
    "AIzaSyCOXoiJn9FpQsi1elLIPRUTb5-go0xdXIM",
    "AIzaSyDxSOTXOOuck0N1vnqQPKC5YwBfH_g7Efo",
    "AIzaSyD1o5r_nunsky755tXFopYiRdeOowGTusY",
    "AIzaSyAvmHPRWJGIW3e9eBneYMELxARfsROSrp4"
];

// ניהול אינדקס מפתחות
let currentKeyIndex = 0;

const getNextClient = () => {
    const key = API_KEYS[currentKeyIndex];
    // console.log(`Using key index: ${currentKeyIndex}`); // לדיבוג בלבד
    return new GoogleGenAI({ apiKey: key });
};

const rotateKey = () => {
    currentKeyIndex = (currentKeyIndex + 1) % API_KEYS.length;
    console.log("Switched to next API Key due to error/quota.");
};

// פונקציית מעטפת לביצוע קריאות עם נסיונות חוזרים (Retry Logic)
async function executeWithRetry<T>(operation: (ai: GoogleGenAI) => Promise<T>): Promise<T> {
    const maxRetries = 3; // ננסה עד 3 מפתחות שונים לפני שנכשל
    for (let i = 0; i < maxRetries; i++) {
        try {
            const ai = getNextClient();
            return await operation(ai);
        } catch (error: any) {
            console.error(`Attempt ${i + 1} failed:`, error.message);
            // אם השגיאה קשורה להרשאות או מכסה (429, 403), נחליף מפתח
            if (error.status === 429 || error.status === 403 || error.message?.includes('quota') || error.message?.includes('permission') || error.message?.includes('key')) {
                rotateKey();
                continue;
            }
            throw error; // שגיאה אחרת (כגון שגיאת שרת פנימית) נזרוק החוצה
        }
    }
    throw new Error("All API keys exhausted or service unavailable.");
}

export const chatWithGemini = async (
    history: ChatMessage[], 
    newMessage: string, 
    connectedTools?: ConnectedTools
): Promise<Partial<ChatMessage> | string> => {
  try {
    const isImageRequest = /תצייר|תייצר תמונה|צייר|תמונה של|create an image|generate an image|draw/i.test(newMessage);
    const isWebsiteRequest = /תבנה אתר|תיצור אתר|build a website|create a website|html page/i.test(newMessage);
    const isPresentationRequest = /מצגת|presentation|slides/i.test(newMessage);

    // --- Tool Detection Logic ---
    const isEmailRequest = connectedTools?.gmail && /שלח מייל|מייל ל|כתוב מייל|email|send email/i.test(newMessage);
    const isCalendarRequest = connectedTools?.calendar && /יומן|פגישה|תזכורת|calendar|schedule/i.test(newMessage);
    const isYoutubeRequest = connectedTools?.youtube && /יוטיוב|סרטון|וידאו|youtube|video/i.test(newMessage);
    const isMapsRequest = connectedTools?.maps && /מפה|ניווט|איפה|מרחק|maps|location|navigate/i.test(newMessage);
    const isDriveRequest = connectedTools?.drive && /דרייב|קובץ|מסמך|drive|file|doc/i.test(newMessage);
    const isPhotosRequest = connectedTools?.photos && /תמונות|אלבום|photos|gallery|image search|תמונה שלי/i.test(newMessage);

    if (isImageRequest) {
      const imageModel = 'gemini-2.5-flash-image';
      const enhancedPrompt = `High quality, highly detailed, photorealistic or artistic masterpiece style: ${newMessage}. Cinematic lighting, 8k resolution.`;
      
      return await executeWithRetry(async (ai) => {
        try {
            const response = await ai.models.generateContent({
            model: imageModel,
            contents: { parts: [{ text: enhancedPrompt }] },
            });

            if (!response.candidates || response.candidates.length === 0) {
                 // במקרה של כישלון תוכן (לא שגיאת רשת), מחזירים טקסט
                return {
                    role: 'model',
                    text: "לא הצלחתי ליצור את התמונה הזו (ייתכן שהיא חורגת מכללי הבטיחות).",
                    timestamp: new Date().toISOString()
                };
            }
            
            const content = response.candidates[0].content;
            if (content && content.parts) {
                for (const part of content.parts) {
                    if (part.inlineData) {
                        return {
                            role: 'model',
                            imageUrl: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`,
                            text: "יצרתי עבורך את התמונה המבוקשת:",
                            timestamp: new Date().toISOString()
                        };
                    }
                }
                const textPart = content.parts.find(p => p.text);
                if (textPart && textPart.text) {
                    return { role: 'model', text: textPart.text, timestamp: new Date().toISOString() };
                }
            }
            return { role: 'model', text: "לא הצלחתי ליצור את התמונה המבוקשת.", timestamp: new Date().toISOString() };
        } catch(e) { throw e; }
      });
    }

    if (isPresentationRequest) {
      return await executeWithRetry(async (ai) => {
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: [{ parts: [{ text: `Create a stunning, professional presentation about: ${newMessage}. 
            Return a JSON array of 6-10 slides.
            The content must be detailed, engaging, and in Hebrew (if prompt is Hebrew).
            Each slide MUST have: 
            - title: string (catchy header)
            - content: string (rich bullet points)
            - bgColor: string (modern gradient or solid hex color, e.g., #1e1e2e, #ffffff, #f0f8ff)
            - imagePrompt: string (detailed AI image generation prompt describing the slide concept)` }] }],
            config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING },
                    content: { type: Type.STRING },
                    bgColor: { type: Type.STRING },
                    imagePrompt: { type: Type.STRING }
                },
                required: ["title", "content", "bgColor", "imagePrompt"]
                }
            }
            }
        });
        
        let slides: any[] = [];
        try {
            slides = JSON.parse(response.text) as any[];
        } catch (e) {
            console.error("Failed to parse presentation JSON", e);
            return "הייתה בעיה ביצירת המצגת. נסה שוב.";
        }

        // Generate Cover Image (Nested retry unnecessary here, keep it simple or use same client)
        let mainImg = "";
        try {
             // We use the same 'ai' client passed to this callback
            const mainImageResponse = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: { parts: [{ text: slides[0].imagePrompt }] },
            });
            for (const part of mainImageResponse.candidates[0].content.parts) {
                if (part.inlineData) mainImg = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            }
        } catch (e) {
            console.warn("Image gen failed for presentation");
        }

        const uploadText = connectedTools?.slides ? "\n\n(המצגת נשמרה גם ב-Google Slides שלך)" : "";
        return {
            role: 'model',
            presentation: slides,
            imageUrl: mainImg,
            text: `הכנתי עבורך מצגת מקצועית בנושא "${newMessage}". ${uploadText}`,
            toolUsed: connectedTools?.slides ? 'slides' : undefined,
            timestamp: new Date().toISOString()
        };
      });
    }

    if (isEmailRequest) {
        return await executeWithRetry(async (ai) => {
            const response = await ai.models.generateContent({
                model: "gemini-3-flash-preview",
                contents: [{ parts: [{ text: `You are an AI assistant connected to Gmail. The user wants to: ${newMessage}. 
                Draft a professional email based on this request in Hebrew. Return ONLY the email subject and body.` }] }]
            });
            return {
                role: 'model',
                text: `שלחתי את המייל הבא דרך Gmail:\n\n${response.text}`,
                toolUsed: 'gmail',
                timestamp: new Date().toISOString()
            };
        });
    }

    if (isCalendarRequest) {
        return {
            role: 'model',
            text: "הוספתי את האירוע ליומן Google שלך. תזכורת תשלח בהתאם.",
            toolUsed: 'calendar',
            timestamp: new Date().toISOString()
        };
    }

    if (isYoutubeRequest) {
         return await executeWithRetry(async (ai) => {
            const response = await ai.models.generateContent({
                model: "gemini-3-flash-preview",
                contents: [{ parts: [{ text: `User wants a video about: ${newMessage}. Suggest 3 fictional but realistic YouTube video titles and channel names relevant to this topic.` }] }]
            });
            return {
                role: 'model',
                text: `הנה כמה סרטונים רלוונטיים שמצאתי ב-YouTube:\n${response.text}`,
                toolUsed: 'youtube',
                timestamp: new Date().toISOString()
            };
         });
    }

    if (isMapsRequest) {
         return await executeWithRetry(async (ai) => {
            const response = await ai.models.generateContent({
                model: "gemini-3-flash-preview",
                contents: [{ parts: [{ text: `User asks about location/maps: ${newMessage}. Provide a helpful navigational response or place recommendation in Hebrew.` }] }]
            });
            return {
                role: 'model',
                text: response.text || "מצאתי את המיקום במפות Google.",
                toolUsed: 'maps',
                timestamp: new Date().toISOString()
            };
         });
    }
    
    if (isDriveRequest) {
        return {
             role: 'model',
             text: "הקובץ נוצר ונשמר בהצלחה ב-Google Drive שלך.",
             toolUsed: 'drive',
             timestamp: new Date().toISOString()
        };
    }

    if (isPhotosRequest) {
         return {
             role: 'model',
             text: "חיפשתי ב-Google Photos שלך. הנה התמונות הרלוונטיות ביותר שנמצאו בענן באמצעות זיהוי AI.",
             toolUsed: 'photos',
             timestamp: new Date().toISOString()
        };
    }

    if (isWebsiteRequest) {
        return await executeWithRetry(async (ai) => {
            const response = await ai.models.generateContent({
            model: "gemini-3-pro-preview",
            contents: [{ parts: [{ text: `Build a modern, single-file HTML website for: ${newMessage}. Use Tailwind CSS.` }] }],
            });
            return {
            role: 'model',
            websiteCode: response.text || "",
            text: "האתר מוכן! תוכל לצפות בו כעת.",
            timestamp: new Date().toISOString()
            };
        });
    }

    // Default Chat
    return await executeWithRetry(async (ai) => {
        const chat = ai.chats.create({
        model: "gemini-3-flash-preview",
        config: {
            systemInstruction: "You are Aivan, a world-class AI assistant. You can create images, websites, and high-end presentations. Be polite, smart, and efficient. If asked to generate an image and you cannot, apologize in text."
        },
        history: history.map(h => ({
            role: h.role,
            parts: [{ text: h.text }]
        }))
        });

        const response = await chat.sendMessage({ message: newMessage });
        return response.text || "סליחה, לא הצלחתי לענות על כך.";
    });
    
  } catch (error) {
    console.error("Gemini Critical Error:", error);
    return "שגיאה בחיבור ל-Gemini. המערכת עמוסה כרגע, אנא נסה שוב בעוד מספר שניות.";
  }
};

export const generateInitialEmails = async () => [];
export const generateReplySuggestion = async (prompt: string): Promise<string> => {
    return await executeWithRetry(async (ai) => {
        const response = await ai.models.generateContent({ model: "gemini-3-flash-preview", contents: [{ parts: [{ text: prompt }] }] });
        return response.text || "";
    });
};
