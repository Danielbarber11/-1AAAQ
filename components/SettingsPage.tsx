import React, { useState, useEffect } from 'react';
import { User, Moon, Globe, Shield, Accessibility, Type, Eye, MousePointer, Volume2, Bell, ArrowRight, Check, Search, ChevronLeft } from 'lucide-react';
import { User as UserType } from '../types';

interface SettingsPageProps {
  user: UserType;
  onLogout: () => void;
  onBack: () => void;
  initialTab?: 'general' | 'account' | 'accessibility' | 'privacy';
}

type SettingsTab = 'general' | 'account' | 'accessibility' | 'privacy';

const SettingsPage: React.FC<SettingsPageProps> = ({ user, onLogout, onBack, initialTab = 'general' }) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  
  // Accessibility State
  const [textSize, setTextSize] = useState<number>(100);
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (initialTab) {
        setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Load Settings on Mount
  useEffect(() => {
    const savedSize = localStorage.getItem('AIVAN_TEXT_SIZE');
    if (savedSize) setTextSize(Number(savedSize));

    const savedContrast = localStorage.getItem('AIVAN_CONTRAST') === 'true';
    setHighContrast(savedContrast);

    const savedMotion = localStorage.getItem('AIVAN_REDUCED_MOTION') === 'true';
    setReducedMotion(savedMotion);
  }, []);

  // Apply Text Size
  useEffect(() => {
    document.documentElement.style.fontSize = `${textSize}%`;
    localStorage.setItem('AIVAN_TEXT_SIZE', textSize.toString());
  }, [textSize]);

  // Apply High Contrast
  useEffect(() => {
    document.body.style.filter = highContrast ? 'contrast(1.25) saturate(1.2)' : 'none';
    localStorage.setItem('AIVAN_CONTRAST', highContrast.toString());
  }, [highContrast]);

  // Apply Reduced Motion
  useEffect(() => {
    const styleId = 'aivan-reduced-motion-style';
    let styleTag = document.getElementById(styleId);

    if (reducedMotion) {
        if (!styleTag) {
            styleTag = document.createElement('style');
            styleTag.id = styleId;
            styleTag.innerHTML = `
                *, *::before, *::after {
                    transition-duration: 0.01s !important;
                    animation-duration: 0.01s !important;
                    scroll-behavior: auto !important;
                }
            `;
            document.head.appendChild(styleTag);
        }
    } else {
        if (styleTag) styleTag.remove();
    }
    localStorage.setItem('AIVAN_REDUCED_MOTION', reducedMotion.toString());
  }, [reducedMotion]);

  const renderContent = () => {
    switch (activeTab) {
      case 'general':
        return (
          <div className="space-y-6 animate-fadeIn max-w-3xl mx-auto">
            <h2 className="text-2xl font-normal text-gray-800 mb-6 google-sans">כללי</h2>
            
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer">
                    <div className="flex items-center gap-4">
                        <div className="text-gray-500"><Globe size={24} /></div>
                        <div>
                            <div className="text-base text-gray-900 font-medium">שפה</div>
                            <div className="text-sm text-gray-500">עברית (ישראל)</div>
                        </div>
                    </div>
                    <ChevronLeft size={20} className="text-gray-400" />
                </div>
                
                <div className="p-4 border-b border-gray-100 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer">
                    <div className="flex items-center gap-4">
                        <div className="text-gray-500"><Moon size={24} /></div>
                        <div>
                            <div className="text-base text-gray-900 font-medium">מראה</div>
                            <div className="text-sm text-gray-500">בהיר</div>
                        </div>
                    </div>
                     <ChevronLeft size={20} className="text-gray-400" />
                </div>
                
                 <div className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer">
                    <div className="flex items-center gap-4">
                        <div className="text-gray-500"><Bell size={24} /></div>
                        <div>
                            <div className="text-base text-gray-900 font-medium">התראות</div>
                            <div className="text-sm text-gray-500">מופעל</div>
                        </div>
                    </div>
                     <ChevronLeft size={20} className="text-gray-400" />
                </div>
            </div>
          </div>
        );

      case 'account':
        return (
          <div className="space-y-6 animate-fadeIn max-w-3xl mx-auto">
             <h2 className="text-2xl font-normal text-gray-800 mb-6 google-sans">חשבון</h2>
             
             {/* Profile Card */}
             <div className="bg-white border border-gray-200 rounded-2xl p-6 flex flex-col md:flex-row items-center md:items-start gap-6 shadow-sm mb-6">
                 {/* Avatar with Gradient BG and White Text */}
                 <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-blue-600 via-purple-500 to-pink-500 text-white text-3xl flex items-center justify-center font-bold select-none shadow-md">
                     {user.name.charAt(0).toUpperCase()}
                 </div>
                 <div className="text-center md:text-right flex-1">
                     <h3 className="text-xl text-gray-900 font-medium">{user.name}</h3>
                     <p className="text-gray-500">{user.email}</p>
                     <button className="mt-4 text-blue-600 border border-gray-300 rounded-full px-6 py-1.5 text-sm font-medium hover:bg-blue-50 transition-colors">
                         ניהול חשבון Aivan
                     </button>
                 </div>
             </div>

             <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
                 <div className="p-5 border-b border-gray-100 flex items-center justify-between hover:bg-gray-50 cursor-pointer">
                     <div>
                         <div className="text-base font-medium text-gray-900">אבטחה</div>
                         <div className="text-sm text-gray-500">הגדרות לאימות דו-שלבי וסיסמה</div>
                     </div>
                     <ChevronLeft size={20} className="text-gray-400" />
                 </div>
                 <div className="p-5 flex items-center justify-between hover:bg-gray-50 cursor-pointer">
                     <div>
                         <div className="text-base font-medium text-gray-900">נתונים ופרטיות</div>
                         <div className="text-sm text-gray-500">אפשרויות לניהול הנתונים שלך</div>
                     </div>
                     <ChevronLeft size={20} className="text-gray-400" />
                 </div>
             </div>

             <div className="flex justify-start">
                 <button onClick={onLogout} className="text-red-600 font-medium px-4 py-2 hover:bg-red-50 rounded-lg transition-colors">
                     התנתק מהחשבון
                 </button>
             </div>
          </div>
        );

      case 'accessibility':
        return (
            <div className="space-y-6 animate-fadeIn max-w-3xl mx-auto">
                <h2 className="text-2xl font-normal text-gray-800 mb-6 google-sans">נגישות</h2>

                <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
                    {/* Header for Accessibility */}
                    <div className="bg-gray-50 p-4 border-b border-gray-200">
                        <p className="text-sm text-gray-600">הגדרות אלו חלות על השימוש ב-Aivan בדפדפן זה.</p>
                    </div>

                    {/* Text Size Slider */}
                    <div className="p-6 border-b border-gray-100">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <Type className="text-gray-600" size={24} />
                                <span className="text-base font-medium text-gray-900">גודל טקסט</span>
                            </div>
                            <span className="text-blue-600 font-bold bg-blue-50 px-2 py-1 rounded text-sm">{textSize}%</span>
                        </div>
                        
                        <div className="flex items-center gap-4">
                            <span className="text-xs text-gray-500">A</span>
                            <input 
                                type="range" 
                                min="25" 
                                max="500" 
                                step="5"
                                value={textSize} 
                                onChange={(e) => setTextSize(Number(e.target.value))}
                                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                            />
                            <span className="text-xl text-gray-900 font-bold">A</span>
                        </div>
                        <div className="flex justify-between text-xs text-gray-400 mt-2 px-1">
                            <span>25%</span>
                            <span>100%</span>
                            <span>500%</span>
                        </div>
                    </div>

                    {/* Contrast */}
                    <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <Eye className="text-gray-600" size={24} />
                            <div>
                                <div className="text-base font-medium text-gray-900">ניגודיות גבוהה</div>
                                <div className="text-sm text-gray-500">מגביר את חדות הצבעים</div>
                            </div>
                        </div>
                        <button 
                            onClick={() => setHighContrast(!highContrast)}
                            className={`w-12 h-7 rounded-full relative transition-all duration-300 ${highContrast ? 'bg-blue-600' : 'bg-gray-200'}`}
                        >
                            <span className={`block w-5 h-5 bg-white rounded-full absolute top-1 shadow-sm transition-all duration-300 ${highContrast ? 'left-1' : 'right-1'}`} />
                        </button>
                    </div>

                    {/* Motion */}
                    <div className="p-5 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <MousePointer className="text-gray-600" size={24} />
                            <div>
                                <div className="text-base font-medium text-gray-900">הפחתת תנועה</div>
                                <div className="text-sm text-gray-500">מבטל אנימציות ומעברים</div>
                            </div>
                        </div>
                        <button 
                            onClick={() => setReducedMotion(!reducedMotion)}
                            className={`w-12 h-7 rounded-full relative transition-all duration-300 ${reducedMotion ? 'bg-blue-600' : 'bg-gray-200'}`}
                        >
                            <span className={`block w-5 h-5 bg-white rounded-full absolute top-1 shadow-sm transition-all duration-300 ${reducedMotion ? 'left-1' : 'right-1'}`} />
                        </button>
                    </div>
                </div>

                <div className="text-center">
                    <button 
                        onClick={() => {
                            setTextSize(100);
                            setHighContrast(false);
                            setReducedMotion(false);
                        }}
                        className="text-sm text-red-500 hover:text-red-700 font-medium"
                    >
                        אפס הגדרות נגישות
                    </button>
                </div>
            </div>
        );
      
      case 'privacy':
        return (
             <div className="space-y-6 animate-fadeIn max-w-3xl mx-auto">
                <h2 className="text-2xl font-normal text-gray-800 mb-6 google-sans">פרטיות</h2>
                
                <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-sm">
                    <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
                         <Shield size={32} className="text-blue-600" />
                    </div>
                    <h3 className="text-xl font-medium text-gray-900 mb-2">הבטיחות שלך חשובה</h3>
                    <p className="text-gray-600 max-w-md mx-auto mb-6">
                        אנו משתמשים בטכנולוגיות מתקדמות כדי לשמור על המידע שלך בטוח. 
                        השיחות נשמרות באופן מקומי בדפדפן שלך.
                    </p>
                    <button className="text-blue-600 font-medium hover:bg-blue-50 px-6 py-2 rounded-full transition-colors">
                        קרא את הצהרת הפרטיות
                    </button>
                </div>
             </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex h-full w-full bg-[#f0f2f5] font-sans" dir="rtl">
        {/* Settings Sidebar - Google Style */}
        <aside className="w-72 bg-white flex flex-col h-full shrink-0 shadow-[1px_0_0_0_rgba(0,0,0,0.1)] z-10 pt-4 pb-4">
            <div className="px-6 mb-8 flex items-center gap-4">
                 <button onClick={onBack} className="p-2 -mr-2 hover:bg-gray-100 rounded-full text-gray-600 transition-colors">
                     <ArrowRight size={24} />
                 </button>
                 <span className="text-xl font-normal text-gray-600 google-sans">הגדרות</span>
            </div>
            
            <nav className="flex-1 overflow-y-auto px-2 space-y-1">
                <SettingsButton 
                    active={activeTab === 'general'} 
                    onClick={() => setActiveTab('general')} 
                    label="כללי" 
                />
                <SettingsButton 
                    active={activeTab === 'account'} 
                    onClick={() => setActiveTab('account')} 
                    label="חשבון" 
                />
                <SettingsButton 
                    active={activeTab === 'accessibility'} 
                    onClick={() => setActiveTab('accessibility')} 
                    label="נגישות" 
                />
                <SettingsButton 
                    active={activeTab === 'privacy'} 
                    onClick={() => setActiveTab('privacy')} 
                    label="פרטיות" 
                />
            </nav>
        </aside>

        {/* Settings Content Area */}
        <main className="flex-1 overflow-y-auto">
             <div className="p-8 md:p-12 w-full max-w-5xl mx-auto">
                 {/* Search Bar Placeholder */}
                 <div className="max-w-3xl mx-auto mb-10 relative hidden md:block">
                     <input 
                        type="text" 
                        placeholder="חיפוש בהגדרות" 
                        className="w-full bg-white border border-transparent shadow-sm rounded-lg py-3 px-12 focus:outline-none focus:shadow-md transition-shadow"
                     />
                     <Search className="absolute right-4 top-3.5 text-gray-400" size={20} />
                 </div>

                 {renderContent()}
             </div>
        </main>
    </div>
  );
};

// Helper Components
const SettingsButton = ({ active, onClick, label }: any) => (
    <button 
        onClick={onClick}
        className={`w-full text-right px-6 py-3 rounded-r-full text-sm font-medium transition-colors
        ${active 
            ? 'bg-blue-50 text-blue-700' 
            : 'text-gray-600 hover:bg-gray-50'}`}
    >
        {label}
    </button>
);

export default SettingsPage;