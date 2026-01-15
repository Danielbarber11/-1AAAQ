
import React, { useState, useEffect } from 'react';
import { AppConfig } from '../types';
import { storageService } from '../services/storageService';
import { X, Save, UploadCloud, RotateCcw, History, AlertTriangle, CheckCircle, Eye } from 'lucide-react';

interface AdminPanelProps {
  userEmail: string;
  onClose: () => void;
  onConfigUpdate: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ userEmail, onClose, onConfigUpdate }) => {
  const [activeTab, setActiveTab] = useState<'editor' | 'history'>('editor');
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [history, setHistory] = useState<AppConfig[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{type: 'success'|'error', text: string} | null>(null);

  useEffect(() => {
    loadDraftOrCurrent();
  }, []);

  const loadDraftOrCurrent = async () => {
      setIsLoading(true);
      const draft = await storageService.getDraftConfig();
      if (draft) {
          setConfig(draft);
          setMessage({ type: 'success', text: 'טעינת טיוטה קיימת' });
      } else {
          const current = await storageService.getAppConfig();
          setConfig(current);
      }
      setIsLoading(false);
  };

  const loadHistory = async () => {
      setIsLoading(true);
      const h = await storageService.getConfigHistory();
      setHistory(h);
      setIsLoading(false);
  };

  const handleSaveDraft = async () => {
      if (!config) return;
      setIsLoading(true);
      await storageService.saveDraftConfig(config, userEmail);
      setMessage({ type: 'success', text: 'הטיוטה נשמרה בהצלחה. לחץ על תצוגה מקדימה כדי לראות את השינויים (רענן דף אחרי שמירה).' });
      setIsLoading(false);
  };

  const handlePublish = async () => {
      if (!config) return;
      if (!window.confirm("האם אתה בטוח שברצונך לפרסם גרסה זו לכל המשתמשים?")) return;
      
      setIsLoading(true);
      await storageService.publishConfig(config, userEmail);
      setMessage({ type: 'success', text: 'הגרסה פורסמה בהצלחה לכל המשתמשים!' });
      onConfigUpdate();
      setIsLoading(false);
  };

  const handleRevert = async (oldConfig: AppConfig) => {
      if (!window.confirm(`האם לשחזר לגרסה ${oldConfig.version}?`)) return;
      setConfig(oldConfig);
      setActiveTab('editor');
      setMessage({ type: 'success', text: 'הנתונים שוחזרו לטופס העריכה. לחץ על "פרסם" כדי להחיל אותם.' });
  };

  const updatePrompt = (index: number, value: string) => {
      if (!config) return;
      const newPrompts = [...config.prompts];
      newPrompts[index] = value;
      setConfig({ ...config, prompts: newPrompts });
  };

  if (!config) return <div className="fixed inset-0 bg-white z-[200] flex items-center justify-center">טוען...</div>;

  return (
    <div className="fixed inset-0 bg-gray-50 z-[200] flex flex-col font-sans" dir="rtl">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
                <div className="bg-red-500 text-white p-2 rounded-lg font-bold">Admin</div>
                <div>
                    <h1 className="text-xl font-bold text-gray-800">מערכת ניהול אתר</h1>
                    <p className="text-xs text-gray-500">עורך: {userEmail}</p>
                </div>
            </div>
            <div className="flex items-center gap-3">
                 <button onClick={() => { setActiveTab('editor'); }} className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'editor' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}>עורך</button>
                 <button onClick={() => { setActiveTab('history'); loadHistory(); }} className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'history' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}>היסטוריה ושחזור</button>
                 <div className="h-6 w-px bg-gray-300 mx-2"></div>
                 <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-500"><X /></button>
            </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8">
            <div className="max-w-4xl mx-auto">
                
                {message && (
                    <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                        {message.type === 'success' ? <CheckCircle size={20}/> : <AlertTriangle size={20}/>}
                        {message.text}
                    </div>
                )}

                {activeTab === 'editor' ? (
                    <div className="space-y-8 animate-fadeIn">
                        
                        {/* Hero Section */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
                            <h2 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">מסך הבית</h2>
                            <div className="grid gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">כותרת ראשית</label>
                                    <input type="text" value={config.homeTitle} onChange={e => setConfig({...config, homeTitle: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">כותרת משנית (אופציונלי)</label>
                                    <input type="text" value={config.homeSubtitle} onChange={e => setConfig({...config, homeSubtitle: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="למשל: שלום דני" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">הודעת מערכת עליונה</label>
                                    <div className="flex gap-2">
                                        <input type="text" value={config.systemAnnouncement} onChange={e => setConfig({...config, systemAnnouncement: e.target.value})} className="flex-1 border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="השאר ריק כדי להסתיר" />
                                        <div className="bg-yellow-100 text-yellow-800 px-3 py-2 rounded-lg text-xs flex items-center">יופיע כבאנר</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Prompts */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
                             <h2 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">כפתורי הצעות (פרומפטים)</h2>
                             <div className="space-y-3">
                                 {config.prompts.map((prompt, idx) => (
                                     <div key={idx} className="flex gap-2 items-center">
                                         <span className="text-gray-400 font-mono w-6">{idx + 1}.</span>
                                         <input type="text" value={prompt} onChange={e => updatePrompt(idx, e.target.value)} className="flex-1 border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none" />
                                     </div>
                                 ))}
                             </div>
                        </div>

                        {/* Actions */}
                        <div className="sticky bottom-6 bg-white/90 backdrop-blur border border-gray-200 p-4 rounded-2xl shadow-xl flex items-center justify-between gap-4">
                            <div className="text-sm text-gray-500">
                                <span>גרסה נוכחית: {config.version}</span>
                                <span className="mx-2">•</span>
                                <span>עודכן לאחרונה: {new Date(config.lastUpdated).toLocaleDateString('he-IL')}</span>
                            </div>
                            <div className="flex gap-3">
                                <button onClick={handleSaveDraft} disabled={isLoading} className="flex items-center gap-2 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-bold transition-colors">
                                    <Save size={18} /> שמור טיוטה
                                </button>
                                <button onClick={() => alert("השינויים נשמרו כטיוטה. כדי לראות אותם, סגור את החלון. הנתונים המקומיים שלך יעודכנו.")} className="flex items-center gap-2 px-6 py-3 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl font-bold transition-colors">
                                    <Eye size={18} /> תצוגה מקדימה
                                </button>
                                <button onClick={handlePublish} disabled={isLoading} className="flex items-center gap-2 px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg shadow-blue-200 transition-all transform hover:scale-105">
                                    <UploadCloud size={18} /> פרסם לכולם
                                </button>
                            </div>
                        </div>

                    </div>
                ) : (
                    <div className="space-y-4 animate-fadeIn">
                        <h2 className="text-2xl font-bold text-gray-800 mb-6">היסטוריית גרסאות</h2>
                        {history.map((ver) => (
                            <div key={ver.version} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                                <div>
                                    <div className="flex items-center gap-3 mb-1">
                                        <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-bold">v{ver.version}</span>
                                        <span className="text-gray-500 text-sm">{new Date(ver.lastUpdated).toLocaleString('he-IL')}</span>
                                    </div>
                                    <p className="text-gray-600 text-sm">עודכן ע"י: {ver.updatedBy}</p>
                                    <p className="text-gray-800 font-medium mt-2">"{ver.homeTitle}"</p>
                                </div>
                                <button onClick={() => handleRevert(ver)} className="flex items-center gap-2 text-blue-600 hover:bg-blue-50 px-4 py-2 rounded-lg font-medium transition-colors">
                                    <RotateCcw size={18} /> שחזר גרסה זו
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default AdminPanel;
