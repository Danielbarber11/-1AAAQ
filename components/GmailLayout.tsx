
import React, { useState, useEffect, useRef } from 'react';
import { Menu, Plus, Send, X, LogOut, Maximize, Download, Presentation as PresentationIcon, Settings, History, ChevronRight, ChevronLeft, Shield, Paperclip, Smile, Grip, Mail, Youtube, MapPin, Calendar, HardDrive, FileText, Image as ImageIcon, CloudUpload, ScanLine, Info } from 'lucide-react';
import { User, ChatSession, ChatMessage, PresentationSlide, ConnectedTools, AppConfig } from '../types';
import { chatWithGemini } from '../services/geminiService';
import { storageService } from '../services/storageService';
import SettingsModal from './SettingsModal';

interface GmailLayoutProps {
  user: User;
  onLogout: () => void;
}

const THINKING_MESSAGES = ["מעבד נתונים...", "מצייר תמונות...", "כותב קוד...", "מכין מצגת מעוצבת...", "מתחבר ל-Google Tools...", "מפעיל זיהוי תמונה בענן..."];

const GmailLayout: React.FC<GmailLayoutProps> = ({ user, onLogout }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [thinkingMsgIndex, setThinkingMsgIndex] = useState(0);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [connectedTools, setConnectedTools] = useState<ConnectedTools>({
      gmail: false, drive: false, calendar: false, docs: false, sheets: false, slides: false, youtube: false, maps: false, photos: false
  });
  const [isPlusMenuOpen, setIsPlusMenuOpen] = useState(false);
  
  // App Config State
  const [appConfig, setAppConfig] = useState<AppConfig | null>(null);
  
  const [fullScreenPresentation, setFullScreenPresentation] = useState<PresentationSlide[] | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [fullScreenImage, setFullScreenImage] = useState<string | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const toolsMenuRef = useRef<HTMLDivElement>(null);
  const plusMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadHistory();
    loadTools();
    loadAppConfig();
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) setIsProfileOpen(false);
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(event.target as Node)) setIsToolsOpen(false);
      if (plusMenuRef.current && !plusMenuRef.current.contains(event.target as Node)) setIsPlusMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    let interval: any;
    if (isTyping) {
        interval = setInterval(() => setThinkingMsgIndex((prev) => (prev + 1) % THINKING_MESSAGES.length), 2000);
    }
    return () => clearInterval(interval);
  }, [isTyping]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chats, isTyping]);

  const loadHistory = async () => {
    const history = await storageService.getChats(user.email);
    if (history.length > 0) setChats(history);
  };

  const loadTools = async () => {
      if (user.isGoogleUser) {
          const tools = await storageService.getTools(user.email);
          // Ensure photos exists even for older users
          if (tools) setConnectedTools({ ...tools, photos: tools.photos ?? false });
      }
  };
  
  const loadAppConfig = async () => {
      const config = await storageService.getAppConfig();
      setAppConfig(config);
  };

  const toggleTool = async (tool: keyof ConnectedTools) => {
      const newTools = { ...connectedTools, [tool]: !connectedTools[tool] };
      setConnectedTools(newTools);
      await storageService.updateTools(user.email, newTools);
  };

  const handleSend = async (textOverride?: string) => {
    if (isTyping) return; 
    const textToSend = textOverride || input;
    if (!textToSend.trim()) return;

    let targetChatId = currentChatId;
    let updatedChats = [...chats];

    if (!targetChatId) {
        const newChat: ChatSession = {
            id: Date.now().toString(),
            title: textToSend.substring(0, 30),
            date: new Date().toLocaleDateString('he-IL'),
            messages: []
        };
        updatedChats = [newChat, ...updatedChats];
        targetChatId = newChat.id;
    }

    const chatIndex = updatedChats.findIndex(c => c.id === targetChatId);
    const userMsg: ChatMessage = { role: 'user', text: textToSend, timestamp: new Date().toISOString() };
    updatedChats[chatIndex].messages.push(userMsg);
    setChats(updatedChats);
    setCurrentChatId(targetChatId);
    setInput('');
    setIsTyping(true);

    const result = await chatWithGemini(updatedChats[chatIndex].messages.slice(0, -1), userMsg.text, connectedTools);
    const botMsg: ChatMessage = typeof result === 'string' ? { role: 'model', text: result, timestamp: new Date().toISOString() } : { ...result as ChatMessage };

    const finalChats = [...updatedChats];
    finalChats[chatIndex].messages.push(botMsg);
    setChats(finalChats);
    storageService.saveChat(user.email, finalChats[chatIndex]);
    setIsTyping(false);
  };

  const currentChat = chats.find(c => c.id === currentChatId);
  const isChatEmpty = !currentChat || currentChat.messages.length === 0;

  const ToolIcon = ({ tool }: { tool?: string }) => {
      switch(tool) {
          case 'gmail': return <div className="p-1 bg-red-50 rounded-full text-red-600"><Mail size={14} /></div>;
          case 'youtube': return <div className="p-1 bg-red-50 rounded-full text-red-600"><Youtube size={14} /></div>;
          case 'maps': return <div className="p-1 bg-green-50 rounded-full text-green-600"><MapPin size={14} /></div>;
          case 'drive': return <div className="p-1 bg-blue-50 rounded-full text-blue-600"><HardDrive size={14} /></div>;
          case 'slides': return <div className="p-1 bg-yellow-50 rounded-full text-yellow-600"><PresentationIcon size={14} /></div>;
          case 'calendar': return <div className="p-1 bg-blue-50 rounded-full text-blue-600"><Calendar size={14} /></div>;
          case 'photos': return <div className="p-1 bg-yellow-50 rounded-full text-yellow-600"><ImageIcon size={14} /></div>;
          default: return null;
      }
  };
  
  const prompts = appConfig?.prompts || ["תכין לי מצגת על בינה מלאכותית 📊", "תצייר לי עיר עתידנית בלילה 🎨", "תבנה לי אתר למסעדה איטלקית 🌐", "תכתוב לי קוד פייתון למשחק סנייק 🐍"];

  return (
    <div className="flex h-screen bg-white overflow-hidden font-sans" dir="rtl">
      
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} user={user} onLogout={onLogout} />

      {/* FULL SCREEN IMAGE VIEWER */}
      {fullScreenImage && (
        <div className="fixed inset-0 z-[2000] bg-black/95 flex items-center justify-center p-4 animate-fadeIn" onClick={() => setFullScreenImage(null)}>
           <button className="absolute top-8 right-8 text-white p-2 hover:bg-white/10 rounded-full transition-colors"><X size={40} /></button>
           <img src={fullScreenImage} className="max-w-full max-h-full rounded-2xl shadow-2xl object-contain" onClick={(e) => e.stopPropagation()} alt="AI Generated Full" />
           <div className="absolute bottom-8 flex items-center gap-4">
               <a href={fullScreenImage} download="aivan-image.png" onClick={(e) => e.stopPropagation()} className="bg-white text-black px-6 py-3 rounded-full font-bold flex items-center gap-2 hover:scale-105 transition-transform"><Download size={20} /> הורד תמונה</a>
               {connectedTools.photos && (
                   <button onClick={(e) => { e.stopPropagation(); alert('התמונה נשמרה ב-Google Photos שלך'); }} className="bg-white/10 backdrop-blur-md border border-white/20 text-white px-6 py-3 rounded-full font-bold flex items-center gap-2 hover:bg-white/20 transition-all">
                       <CloudUpload size={20} /> העלה ל-Google Photos
                   </button>
               )}
           </div>
        </div>
      )}

      {/* SIDEBAR */}
      <aside className={`fixed inset-y-0 right-0 z-[60] w-80 bg-white shadow-2xl transform transition-transform duration-300 flex flex-col ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
         <div className="p-6 flex items-center justify-between gap-3">
             <button onClick={() => { setCurrentChatId(null); setIsSidebarOpen(false); }} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-full flex items-center justify-center gap-3 transition-all shadow-lg"><Plus size={20} /> שיחה חדשה</button>
             <button onClick={() => setIsSidebarOpen(false)} className="p-3 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"><X size={24} /></button>
         </div>
         <div className="flex-1 overflow-y-auto px-4 py-2">
             <div className="px-4 py-2 text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2 mb-2"><History size={14} /> היסטוריה</div>
             <div className="space-y-1">
                {chats.map(chat => (
                    <button key={chat.id} onClick={() => { setCurrentChatId(chat.id); setIsSidebarOpen(false); }} className={`w-full text-right p-4 rounded-2xl text-sm truncate transition-all ${currentChatId === chat.id ? 'bg-blue-50 text-blue-700 font-bold border-r-4 border-blue-600' : 'hover:bg-gray-50 text-gray-600'}`}>{chat.title}</button>
                ))}
             </div>
         </div>
         <div className="p-6 border-t border-gray-100 space-y-2">
             <button className="w-full flex items-center gap-4 p-4 hover:bg-gray-50 rounded-2xl text-gray-700 transition-colors"><History size={20} className="text-gray-400" /><span>ניהול היסטוריה</span></button>
             <button onClick={() => { setIsSettingsOpen(true); setIsSidebarOpen(false); }} className="w-full flex items-center gap-4 p-4 hover:bg-gray-50 rounded-2xl text-gray-700 transition-colors"><Settings size={20} className="text-gray-400" /><span>הגדרות</span></button>
         </div>
      </aside>

      {isSidebarOpen && <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[50]" onClick={() => setIsSidebarOpen(false)}></div>}

      {/* MAIN CHAT AREA */}
      <div className="flex-1 flex flex-col relative">
        <header className="flex justify-between items-center px-8 py-4 bg-white/80 backdrop-blur-md border-b shrink-0 z-10 sticky top-0">
             <div className="flex items-center gap-6">
                 <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600"><Menu size={28} /></button>
                 <span className="text-2xl font-bold bg-gradient-to-tr from-blue-600 to-pink-500 bg-clip-text text-transparent google-sans select-none tracking-tight">Aivan</span>
             </div>
             <div className="flex items-center gap-4">
                 {user.isGoogleUser && (
                     <div className="relative" ref={toolsMenuRef}>
                         <button onClick={() => setIsToolsOpen(!isToolsOpen)} className="p-2 hover:bg-gray-100 rounded-full text-gray-600 transition-colors relative">
                             <Grip size={24} />
                             {Object.values(connectedTools).some(v => v) && <div className="absolute top-1 right-1 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white"></div>}
                         </button>
                         {isToolsOpen && (
                             <div className="absolute left-0 top-12 w-72 bg-white shadow-xl rounded-2xl border border-gray-100 p-4 z-50 animate-fadeIn">
                                 <h3 className="font-bold text-gray-800 mb-3 px-2">חיבור כלים</h3>
                                 <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto">
                                     {[
                                         { key: 'gmail', label: 'Gmail', icon: <Mail size={16} className="text-red-500"/> },
                                         { key: 'drive', label: 'Drive', icon: <HardDrive size={16} className="text-blue-500"/> },
                                         { key: 'calendar', label: 'Calendar', icon: <Calendar size={16} className="text-blue-600"/> },
                                         { key: 'photos', label: 'Photos', icon: <ImageIcon size={16} className="text-yellow-600"/> },
                                         { key: 'youtube', label: 'YouTube', icon: <Youtube size={16} className="text-red-600"/> },
                                         { key: 'maps', label: 'Maps', icon: <MapPin size={16} className="text-green-600"/> },
                                         { key: 'slides', label: 'Slides', icon: <PresentationIcon size={16} className="text-yellow-500"/> },
                                     ].map(tool => (
                                         <div key={tool.key} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg">
                                             <div className="flex items-center gap-3">
                                                 {tool.icon}
                                                 <span className="text-sm font-medium">{tool.label}</span>
                                             </div>
                                             <div onClick={() => toggleTool(tool.key as keyof ConnectedTools)} className={`w-10 h-6 rounded-full cursor-pointer relative transition-colors ${connectedTools[tool.key as keyof ConnectedTools] ? 'bg-blue-600' : 'bg-gray-200'}`}>
                                                 <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${connectedTools[tool.key as keyof ConnectedTools] ? 'left-1' : 'right-1'}`}></div>
                                             </div>
                                         </div>
                                     ))}
                                 </div>
                             </div>
                         )}
                     </div>
                 )}
                 
                 <div className="relative" ref={profileMenuRef}>
                     <button onClick={() => setIsProfileOpen(!isProfileOpen)} className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-pink-500 flex items-center justify-center text-white font-bold shadow-lg hover:scale-105 transition-transform">{user.name.charAt(0).toUpperCase()}</button>
                     {isProfileOpen && (
                         <div className="absolute left-0 top-14 w-80 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.15)] rounded-[32px] border border-gray-100 p-8 z-50 flex flex-col items-center animate-fadeIn">
                            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-blue-600 via-purple-500 to-pink-500 flex items-center justify-center text-white text-4xl font-bold mb-4 shadow-xl">{user.name.charAt(0).toUpperCase()}</div>
                            <h3 className="font-bold text-xl text-gray-900 leading-tight">{user.name}</h3>
                            <p className="text-sm text-gray-500 mb-6">{user.email}</p>
                            <div className="w-full space-y-3">
                                <button className="w-full py-2.5 px-6 border border-gray-200 hover:bg-gray-50 rounded-full text-gray-700 font-medium text-sm transition-all flex items-center justify-center gap-2"><Shield size={16} /> ניהול פרופיל</button>
                                <button className="w-full py-3 px-4 hover:bg-gray-50 rounded-2xl text-gray-700 text-right flex items-center gap-3 transition-colors"><History size={18} className="text-gray-400" /><span>ניהול היסטוריה</span></button>
                                <button onClick={() => { setIsSettingsOpen(true); setIsProfileOpen(false); }} className="w-full py-3 px-4 hover:bg-gray-50 rounded-2xl text-gray-700 text-right flex items-center gap-3 transition-colors"><Settings size={18} className="text-gray-400" /><span>הגדרות</span></button>
                                <div className="pt-4 border-t border-gray-100"><button onClick={onLogout} className="w-full py-3 text-red-600 hover:bg-red-50 rounded-2xl flex items-center justify-center gap-2 border border-red-50 transition-colors font-bold text-sm"><LogOut size={16} /> התנתק</button></div>
                            </div>
                         </div>
                     )}
                 </div>
             </div>
        </header>
        
        {appConfig?.systemAnnouncement && (
            <div className="bg-yellow-50 border-b border-yellow-200 text-yellow-800 px-6 py-2 text-center text-sm font-medium flex items-center justify-center gap-2 animate-fadeIn">
                <Info size={16} />
                {appConfig.systemAnnouncement}
            </div>
        )}

        <main ref={chatContainerRef} className="flex-1 overflow-y-auto px-6 py-12 scroll-smooth">
            {isChatEmpty ? (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-4xl mx-auto">
                     <h2 className="text-3xl font-medium text-gray-500 mb-4 google-sans animate-fadeIn">
                        {appConfig?.homeSubtitle || `שלום ${user.name}`}
                     </h2>
                     <h1 className="text-7xl font-bold bg-gradient-to-r from-blue-600 via-purple-500 to-pink-500 bg-clip-text text-transparent mb-12 google-sans leading-tight">
                         {appConfig?.homeTitle || "במה אפשר לעזור היום?"}
                     </h1>
                     <div className="flex flex-row gap-4 w-full px-6 overflow-x-auto pb-4 no-scrollbar justify-center">
                         {prompts.map((t, i) => (
                             <button key={i} onClick={() => handleSend(t)} className="bg-[#f8fafd] hover:bg-white hover:shadow-2xl border border-gray-100 p-6 rounded-3xl transition-all text-right font-medium text-gray-700 text-lg whitespace-nowrap shrink-0">{t}</button>
                         ))}
                     </div>
                </div>
            ) : (
                <div className="max-w-4xl mx-auto space-y-12">
                    {currentChat?.messages.map((msg, idx) => (
                        <div key={idx} className={`flex gap-6 w-full ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'} animate-fadeIn`}>
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${msg.role === 'user' ? 'bg-[#f0f4f9] text-gray-400' : 'bg-white border border-gray-100 text-blue-600 font-bold relative'}`}>
                                {msg.role === 'user' ? user.name.charAt(0).toUpperCase() : 'A'}
                                {msg.role === 'model' && msg.toolUsed && (
                                    <div className="absolute -bottom-2 -right-2 bg-white rounded-full shadow-md border border-gray-100">
                                        <ToolIcon tool={msg.toolUsed} />
                                    </div>
                                )}
                            </div>
                            <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} max-w-[85%]`}>
                                <div className={`px-8 py-5 rounded-[32px] text-lg leading-relaxed ${msg.role === 'user' ? 'bg-[#f0f4f9] text-gray-900 rounded-tr-none' : 'bg-white text-gray-800 rounded-tl-none border border-gray-100 shadow-sm'}`}>
                                    {msg.text && <div className="whitespace-pre-wrap">{msg.text}</div>}
                                    {msg.imageUrl && (
                                      <div className="mt-6 ai-image-container group cursor-pointer" onClick={() => setFullScreenImage(msg.imageUrl!)}>
                                         <div className="absolute top-4 left-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                                            <a href={msg.imageUrl} download onClick={(e) => e.stopPropagation()} className="p-3 bg-white/90 text-gray-900 rounded-full shadow-lg hover:scale-110 transition-transform flex items-center gap-2 font-bold text-sm"><Download size={18} /> הורדה</a>
                                            {connectedTools.photos && (
                                                <button onClick={(e) => { e.stopPropagation(); alert('התמונה נשמרה ב-Google Photos שלך'); }} className="p-3 bg-white/90 text-gray-900 rounded-full shadow-lg hover:scale-110 transition-transform flex items-center gap-2 font-bold text-sm">
                                                    <CloudUpload size={18} /> Photos
                                                </button>
                                            )}
                                         </div>
                                         <img src={msg.imageUrl} alt="Generated AI" className="w-full h-auto rounded-[20px] shadow-inner hover:brightness-110 transition-all duration-500" />
                                      </div>
                                    )}
                                    {msg.presentation && (
                                      <div className="mt-8 bg-gradient-to-br from-blue-600 to-indigo-700 p-8 rounded-[40px] shadow-2xl text-white w-full max-w-lg border border-white/20">
                                         <div className="flex items-center gap-5 mb-8">
                                            <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30"><PresentationIcon size={32}/></div>
                                            <div><h4 className="text-2xl font-bold google-sans">מצגת חדשה מוכנה!</h4><p className="text-white/70">{msg.presentation.length} שקופיות מקצועיות</p></div>
                                         </div>
                                         <div className="space-y-3">
                                            <button onClick={() => { setFullScreenPresentation(msg.presentation!); setActiveSlideIndex(0); }} className="w-full bg-white text-blue-700 py-4 rounded-2xl font-bold text-xl shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3"><Maximize size={24}/> פתח מצגת</button>
                                         </div>
                                      </div>
                                    )}
                                </div>
                                <span className="mt-2 text-[10px] text-gray-400 px-4">{new Date(msg.timestamp).toLocaleTimeString('he-IL', {hour:'2-digit', minute:'2-digit'})}</span>
                            </div>
                        </div>
                    ))}
                    {isTyping && (
                         <div className="flex gap-6 w-full items-center animate-pulse">
                            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center font-bold text-blue-500">A</div>
                            <span className="text-xl text-blue-600 font-medium google-sans">{THINKING_MESSAGES[thinkingMsgIndex]}</span>
                         </div>
                    )}
                </div>
            )}
        </main>

        <style>{`
          .input-glow-wrapper {
             background: linear-gradient(90deg, #4285f4, #9b72cb, #d96570);
             padding: 2px;
             border-radius: 9999px;
             transition: all 0.3s ease;
          }
          .input-glow-wrapper:hover, .input-glow-wrapper:focus-within {
             box-shadow: 0 0 15px rgba(155, 114, 203, 0.4);
          }
        `}</style>

        <div className="w-full px-8 pb-10 pt-4 bg-white/80 backdrop-blur-sm z-20">
            <div className="max-w-4xl mx-auto">
                <div className="input-glow-wrapper">
                    <div className="relative bg-white rounded-full flex items-center p-2 pr-6 border border-transparent">
                        <div className="relative" ref={plusMenuRef}>
                            <button onClick={() => setIsPlusMenuOpen(!isPlusMenuOpen)} disabled={isTyping} className="p-3 hover:bg-gray-100 rounded-full text-gray-500 transition-colors group">
                                <Plus size={24} />
                            </button>
                            {isPlusMenuOpen && (
                                <div className="absolute bottom-14 right-0 bg-white shadow-xl rounded-2xl border border-gray-100 p-3 w-48 animate-fadeIn z-50 flex flex-col gap-1">
                                    <div className="p-2 hover:bg-gray-50 rounded-lg text-sm text-gray-700 cursor-pointer flex items-center gap-3">
                                        <HardDrive size={18} className="text-blue-500"/>
                                        <span>Google Drive</span>
                                    </div>
                                    <div className="p-2 hover:bg-gray-50 rounded-lg text-sm text-gray-700 cursor-pointer flex items-center gap-3">
                                        <ImageIcon size={18} className="text-yellow-500"/>
                                        <span>Google Photos</span>
                                    </div>
                                    <div className="p-2 hover:bg-gray-50 rounded-lg text-sm text-gray-700 cursor-pointer flex items-center gap-3">
                                        <FileText size={18} className="text-blue-600"/>
                                        <span>העלה קובץ</span>
                                    </div>
                                </div>
                            )}
                        </div>
                        <input 
                          type="text" 
                          value={input} 
                          disabled={isTyping} 
                          onChange={(e) => setInput(e.target.value)} 
                          onKeyDown={(e) => e.key === 'Enter' && handleSend()} 
                          placeholder={isTyping ? "Aivan עובד על זה..." : "שאל אותי משהו, בקש תמונה או פשוט כתוב..."} 
                          className="flex-1 bg-transparent border-none outline-none text-xl text-gray-800 px-4 disabled:cursor-not-allowed placeholder:text-gray-400 font-medium" 
                        />
                        <div className="flex items-center gap-2">
                           <button className="p-3 text-gray-400 hover:text-gray-600" title="Google Lens"><ScanLine size={24}/></button>
                           <button className="p-3 text-gray-400 hover:text-gray-600 ml-1"><Paperclip size={24}/></button>
                           <button 
                            onClick={() => handleSend()} 
                            disabled={!input.trim() || isTyping} 
                            className={`w-14 h-14 rounded-full flex items-center justify-center text-white send-btn-glow ${input.trim() && !isTyping ? 'opacity-100' : 'opacity-40 grayscale pointer-events-none'}`}
                           >
                            <Send size={24} />
                           </button>
                        </div>
                    </div>
                </div>
                <p className="text-center text-[10px] text-gray-400 mt-4 tracking-tight">Aivan AI עשוי להציג מידע לא מדויק. גרסה {appConfig?.version ? `5.${appConfig.version}` : '5.0'}</p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default GmailLayout;
