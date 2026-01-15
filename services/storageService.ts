
import { ChatSession, User, ConnectedTools, AppConfig } from '../types';
import { syncToSheets } from './googleSheetsService';
import { db, doc, setDoc, getDoc, getDocs, collection, query, where, orderBy, updateDoc, auth, googleProvider, signInWithPopup, addDoc } from './firebaseService';

const SESSION_KEY = 'AIVAN_SESSION';
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

interface StoredUser extends User {
  password?: string;
  termsAccepted?: boolean;
}

function sanitizeForFirebase(data: any): any {
  if (data === null || data === undefined) return null;
  if (typeof data !== 'object') return data;
  if (data instanceof Date) return data.toISOString();
  if (Array.isArray(data)) {
    return data.map(item => sanitizeForFirebase(item));
  }
  const sanitized: { [key: string]: any } = {};
  for (const key in data) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      const value = data[key];
      if (value !== undefined) {
        sanitized[key] = sanitizeForFirebase(value);
      }
    }
  }
  return sanitized;
}

// Default Configuration
const DEFAULT_CONFIG: AppConfig = {
    version: 1,
    lastUpdated: new Date().toISOString(),
    updatedBy: 'System',
    homeTitle: "במה אפשר לעזור היום?",
    homeSubtitle: "",
    systemAnnouncement: "",
    prompts: [
        "תכין לי מצגת על בינה מלאכותית 📊", 
        "תצייר לי עיר עתידנית בלילה 🎨", 
        "תבנה לי אתר למסעדה איטלקית 🌐", 
        "תכתוב לי קוד פייתון למשחק סנייק 🐍"
    ]
};

export const storageService = {
  // --- Config Management ---

  async getAppConfig(): Promise<AppConfig> {
      try {
          const docRef = doc(db, "system_config", "published");
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
              return docSnap.data() as AppConfig;
          }
          return DEFAULT_CONFIG;
      } catch (error) {
          console.error("Error fetching config:", error);
          return DEFAULT_CONFIG;
      }
  },

  async saveDraftConfig(config: AppConfig, editorEmail: string) {
      const draftConfig = { ...config, updatedBy: editorEmail, lastUpdated: new Date().toISOString() };
      await setDoc(doc(db, "system_config", "draft"), draftConfig);
  },

  async getDraftConfig(): Promise<AppConfig | null> {
      const docRef = doc(db, "system_config", "draft");
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
          return docSnap.data() as AppConfig;
      }
      return null;
  },

  async publishConfig(config: AppConfig, editorEmail: string) {
      const newVersion = (config.version || 0) + 1;
      const publishedConfig = { 
          ...config, 
          version: newVersion,
          updatedBy: editorEmail, 
          lastUpdated: new Date().toISOString() 
      };

      // 1. Save to published
      await setDoc(doc(db, "system_config", "published"), publishedConfig);

      // 2. Save to history
      await addDoc(collection(db, "system_config_history"), publishedConfig);
      
      // 3. Clear draft
      await setDoc(doc(db, "system_config", "draft"), publishedConfig);
  },

  async getConfigHistory(): Promise<AppConfig[]> {
      const q = query(collection(db, "system_config_history"), orderBy("version", "desc"));
      const querySnapshot = await getDocs(q);
      const history: AppConfig[] = [];
      querySnapshot.forEach((doc) => {
          history.push(doc.data() as AppConfig);
      });
      return history;
  },

  // --- User Management ---

  async userExists(email: string): Promise<boolean> {
    const userDoc = await getDoc(doc(db, "users", email));
    return userDoc.exists();
  },

  async isProfileComplete(email: string): Promise<boolean> {
    try {
      const userDoc = await getDoc(doc(db, "users", email));
      if (!userDoc.exists()) return false;
      const data = userDoc.data() as StoredUser;
      return !!(data.name && data.name.trim().length > 1);
    } catch (e) {
      return false;
    }
  },

  async googleSignInStart(): Promise<{ email: string, name: string, isNewUser: boolean } | null> {
    try {
        const result = await signInWithPopup(auth, googleProvider);
        const user = result.user;
        if (!user.email) return null;

        const exists = await this.userExists(user.email);
        return {
            email: user.email,
            name: user.displayName || '',
            isNewUser: !exists
        };
    } catch (error) {
        console.error("Google Sign In Error:", error);
        return null;
    }
  },

  async authenticate(
    mode: 'signin' | 'signup', 
    email: string, 
    password?: string,
    name?: string,
    isGoogleUser: boolean = false
  ): Promise<{ success: boolean; message?: string; name?: string; connectedTools?: ConnectedTools }> {
    
    try {
      const defaultTools: ConnectedTools = {
         gmail: false, drive: false, calendar: false, docs: false, 
         sheets: false, slides: false, youtube: false, maps: false, photos: false
      };

      if (mode === 'signup') {
        const userRef = doc(db, "users", email);
        const userSnap = await getDoc(userRef);
        
        const newUser: StoredUser = {
          email,
          name: name || email.split('@')[0],
          password: password || (userSnap.exists() ? (userSnap.data() as StoredUser).password : ''),
          termsAccepted: true,
          isGoogleUser: isGoogleUser,
          connectedTools: defaultTools
        };

        await setDoc(userRef, newUser, { merge: true });
        this.createSession(newUser.email, newUser.name, isGoogleUser);

        syncToSheets('signup', newUser.email, newUser.name);
        
        return { success: true, name: newUser.name, connectedTools: newUser.connectedTools };
      } 

      if (mode === 'signin') {
        const userSnap = await getDoc(doc(db, "users", email));
        if (!userSnap.exists()) {
          return { success: false, message: 'משתמש לא נמצא. אנא הירשם תחילה.' };
        }
        const user = userSnap.data() as StoredUser;
        
        // If it's a manual login, check password
        if (!isGoogleUser && user.password !== password) {
          return { success: false, message: 'סיסמה שגויה.' };
        }
        
        if (!user.name || user.name.includes('@')) {
           return { success: false, message: 'PROFILE_INCOMPLETE', name: user.name };
        }

        this.createSession(user.email, user.name, user.isGoogleUser);
        syncToSheets('login', user.email, user.name);
        
        // Merge with default tools to ensure new tools like 'photos' exist for old users
        const mergedTools = { ...defaultTools, ...(user.connectedTools || {}) };

        return { success: true, name: user.name, connectedTools: mergedTools };
      }

      return { success: false, message: 'פעולה לא חוקית' };
    } catch (error) {
      console.error("Firebase Auth Error:", error);
      return { success: false, message: 'שגיאה בחיבור למסד הנתונים.' };
    }
  },

  async updateTools(email: string, tools: ConnectedTools) {
      const userRef = doc(db, "users", email);
      await updateDoc(userRef, { connectedTools: tools });
  },

  async getTools(email: string): Promise<ConnectedTools | undefined> {
      const userDoc = await getDoc(doc(db, "users", email));
      if (userDoc.exists()) {
          return (userDoc.data() as StoredUser).connectedTools;
      }
      return undefined;
  },

  createSession(email: string, name: string, isGoogleUser?: boolean) {
    const session = {
      email,
      name,
      isGoogleUser,
      lastActive: Date.now(),
      autoLoginEnabled: true 
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  },

  getSession(): { email: string, name: string, isGoogleUser?: boolean } | null {
    try {
      const sessionJson = localStorage.getItem(SESSION_KEY);
      if (!sessionJson) return null;
      const session = JSON.parse(sessionJson);
      if (!session.autoLoginEnabled) return null;
      if (Date.now() - session.lastActive > THIRTY_DAYS_MS) {
        localStorage.removeItem(SESSION_KEY); 
        return null;
      }
      return { email: session.email, name: session.name, isGoogleUser: session.isGoogleUser };
    } catch (e) {
      return null;
    }
  },

  clearSession() {
    localStorage.removeItem(SESSION_KEY);
  },

  async saveChat(userEmail: string, chat: ChatSession) {
    try {
      const chatRef = doc(db, "users", userEmail, "chats", chat.id);
      const dataToSave = sanitizeForFirebase(chat);
      await setDoc(chatRef, dataToSave);
      
      syncToSheets('save_chat', userEmail, '', { 
          chatId: chat.id, 
          title: chat.title, 
          lastMessage: chat.messages[chat.messages.length - 1] 
      });
    } catch (error) {
      console.error("Failed to save chat to Firebase:", error);
    }
  },

  async getChats(userEmail: string): Promise<ChatSession[]> {
    try {
      const q = query(collection(db, "users", userEmail, "chats"), orderBy("date", "desc"));
      const querySnapshot = await getDocs(q);
      const chats: ChatSession[] = [];
      querySnapshot.forEach((doc) => {
        chats.push(doc.data() as ChatSession);
      });
      return chats;
    } catch (error) {
      console.error("Failed to fetch chats from Firebase", error);
      return [];
    }
  }
};
