
import React, { useState, useRef, useEffect } from 'react';
import { AuthMode, ChatMessage } from '../types';
import { storageService } from '../services/storageService';
import { chatWithGemini } from '../services/geminiService';
import { Eye, EyeOff, AlertTriangle, ChevronDown, Check, ArrowRight, X, Send, RefreshCw, Bot, User as UserIcon, MessageCircle } from 'lucide-react';

interface AuthPageProps {
  mode: AuthMode;
  onSuccess: (email: string, name: string, isGoogleUser: boolean) => void;
  onSwitchMode: (mode: AuthMode) => void;
}

const TRANSLATIONS = {
  he: {
    signin_title: 'כניסה',
    signup_title: 'יצירת חשבון Aivan',
    complete_profile_title: 'השלמת פרטי חשבון',
    email_label: 'אימייל או טלפון',
    password_label: 'הזן את הסיסמה שלך',
    create_password_label: 'צור סיסמה (לכניסה רגילה בעתיד)',
    first_name_label: 'שם פרטי',
    last_name_label: 'שם משפחה',
    next: 'הבא',
    create_account: 'צור חשבון',
    signin_instead: 'כניסה',
    signup_instead: 'צור חשבון',
    working: 'עובד...',
    cancel: 'ביטול',
    agree_create: 'אני מאשר ויוצר חשבון',
    error_email: 'נא להזין כתובת אימייל תקינה',
    error_password_short: 'הסיסמה חייבת להכיל לפחות 4 תווים',
    error_names: 'נא להזין שם ושם משפחה',
    welcome_back: 'ברוכים הבאים',
    create_strong_pass: 'יצירת סיסמה חזקה',
    create_account_title: 'צור את חשבון Aivan שלך',
    privacy_terms_title: 'פרטיות ותנאים',
    terms_text_1: 'אנא אשר כי בעת יצירת החשבון, קראת את',
    terms_link: 'תנאי השימוש',
    privacy_link: 'מדיניות הפרטיות',
    terms_text_2: ', אתה מודע להם ומאשר אותם באופן מלא.',
    close_and_return: 'סגור וחזור',
    continue_with_google: 'המשך עם Google',
    or: 'או',
  },
  en: {
    signin_title: 'Sign in',
    signup_title: 'Create your Aivan Account',
    complete_profile_title: 'Complete Profile',
    email_label: 'Email or phone',
    password_label: 'Enter your password',
    create_password_label: 'Create password',
    first_name_label: 'First name',
    last_name_label: 'Last name',
    next: 'Next',
    create_account: 'Create account',
    signin_instead: 'Sign in',
    signup_instead: 'Create account',
    working: 'Working...',
    cancel: 'Cancel',
    agree_create: 'I agree & Create account',
    error_email: 'Please enter a valid email address',
    error_password_short: 'Password must be at least 4 characters',
    error_names: 'Please enter first and last name',
    welcome_back: 'Welcome',
    create_strong_pass: 'Create a strong password',
    create_account_title: 'Create your Aivan Account',
    privacy_terms_title: 'Privacy and Terms',
    terms_text_1: 'Please confirm that by creating an account, you have read the',
    terms_link: 'Terms of Use',
    privacy_link: 'Privacy Policy',
    terms_text_2: ', you are aware of them and fully approve them.',
    close_and_return: 'Close and Return',
    continue_with_google: 'Continue with Google',
    or: 'or',
  }
};

type AuthStep = 'email' | 'password' | 'terms' | 'names';
type LangCode = 'he' | 'en';

const GoogleIcon = () => (
    <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5 mr-3">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
        <path fill="#34A853" d="M24 48c6.48 0 12.23-2.13 16.51-6.09l-7.73-6c-2.15 1.45-4.92 2.3-8.78 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
    </svg>
);

const AuthPage: React.FC<AuthPageProps> = ({ mode, onSuccess, onSwitchMode }) => {
  const [step, setStep] = useState<AuthStep>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentLang, setCurrentLang] = useState<LangCode>('he');
  const [isCompletingIncompleteProfile, setIsCompletingIncompleteProfile] = useState(false);
  const [isGoogleFlow, setIsGoogleFlow] = useState(false);

  const t = TRANSLATIONS[currentLang];
  const isRtl = currentLang === 'he';

  const handleGoogleSignIn = async () => {
      setLoading(true);
      const googleUser = await storageService.googleSignInStart();
      setLoading(false);

      if (!googleUser) {
          setError('Google sign in failed');
          return;
      }

      setEmail(googleUser.email);
      const names = googleUser.name.split(' ');
      setFirstName(names[0] || '');
      setLastName(names.slice(1).join(' ') || '');
      setIsGoogleFlow(true);

      if (mode === 'signup') {
          // Signup flow with Google: Go to Terms -> (Optional Names) -> Password Creation
          setStep('terms');
      } else {
          // Signin flow: Check if user exists fully
          if (googleUser.isNewUser) {
             // If trying to sign in but user is new, redirect to signup flow
             onSwitchMode('signup');
             setStep('terms');
          } else {
             // Login success
             await storageService.authenticate('signin', googleUser.email, undefined, undefined, true);
             onSuccess(googleUser.email, googleUser.name, true);
          }
      }
  };

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (step === 'email') {
      if (!email.includes('@')) {
        setError(t.error_email);
        return;
      }
      setLoading(true);
      const exists = await storageService.userExists(email);
      if (mode === 'signup' && exists) {
          const isComplete = await storageService.isProfileComplete(email);
          if (!isComplete) {
              setLoading(false);
              setStep('password');
              setIsCompletingIncompleteProfile(true);
              return;
          }
          setLoading(false);
          onSwitchMode('signin');
          setStep('password');
          setError(isRtl ? 'חשבון זה כבר קיים. הועברת להתחברות.' : 'Account exists. Switched to login.');
          return;
      }
      setLoading(false);
      setStep('password');
      return;
    } 

    if (step === 'password') {
      if (password.length < 4 && !isCompletingIncompleteProfile && !isGoogleFlow) {
         setError(t.error_password_short);
         return;
      }
      
      if (mode === 'signin' && !isGoogleFlow) {
        setLoading(true);
        const result = await storageService.authenticate('signin', email, password);
        setLoading(false);
        if (result.success) {
          onSuccess(email, result.name || '', false); 
        } else {
          if (result.message === 'PROFILE_INCOMPLETE') {
              setIsCompletingIncompleteProfile(true);
              setStep('terms');
          } else {
              setError(result.message || 'Error');
          }
        }
      } else {
        // Continue to terms (SignUp flow or Password creation for Google flow)
        setStep('terms');
      }
      return;
    }

    if (step === 'terms') {
       // If Google flow, we go to Names (editable) then Password (create)
       setStep('names');
       return;
    }

    if (step === 'names') {
       if (!firstName.trim()) {
         setError(t.error_names);
         return;
       }
       
       // If Google flow, we now ask for password creation to allow standard login later
       if (isGoogleFlow && !password) {
           setStep('password'); // Use password step for creation
           return;
       }

       setLoading(true);
       const fullName = `${firstName} ${lastName}`.trim();
       const result = await storageService.authenticate('signup', email, password, fullName, isGoogleFlow);
       setLoading(false);
       if (result.success) {
         onSuccess(email, result.name || fullName, isGoogleFlow);
       } else {
         setError(result.message || 'Registration failed');
       }
    }
  };

  const toggleMode = () => {
    onSwitchMode(mode === 'signin' ? 'signup' : 'signin');
    setStep('email');
    setError('');
    setIsGoogleFlow(false);
    setPassword('');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white sm:bg-gray-100 relative py-8" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="w-full max-w-[450px] bg-white p-10 sm:rounded-2xl sm:shadow-md sm:border sm:border-gray-200 flex flex-col items-center text-center transition-all relative z-0 min-h-[580px]">
        <div className="w-16 h-16 flex items-center justify-center mx-auto mb-4 flex-shrink-0">
            <span className="text-6xl font-bold bg-gradient-to-tr from-blue-600 to-pink-500 bg-clip-text text-transparent google-sans">A</span>
        </div>
        <div className="space-y-2 w-full mb-6 flex-shrink-0">
          <h2 className="text-2xl text-gray-900 font-normal google-sans">
            {isCompletingIncompleteProfile ? t.complete_profile_title : (step === 'email' ? (mode === 'signin' ? t.signin_title : t.signup_title) : step === 'terms' ? t.privacy_terms_title : step === 'names' ? t.create_account_title : (mode === 'signin' && !isGoogleFlow ? t.welcome_back : t.create_strong_pass))}
          </h2>
          {(step !== 'email' && step !== 'terms' && !isCompletingIncompleteProfile) && (
            <div className="flex items-center justify-center gap-2 border border-gray-200 rounded-full py-1 px-3 w-fit mx-auto cursor-pointer hover:bg-gray-50 transition-colors mt-2 bg-white" onClick={() => !isGoogleFlow && setStep('email')}>
                <div className="w-5 h-5 bg-purple-600 rounded-full text-white text-xs flex items-center justify-center font-bold">{email.charAt(0).toUpperCase()}</div>
                <span className="text-sm font-medium text-gray-700">{email}</span>
            </div>
          )}
        </div>
        
        <div className="w-full min-h-[30px] flex-shrink-0 mb-2">
            {error && <span className="text-red-700 text-sm font-medium leading-tight">{error}</span>}
        </div>
        
        {step === 'terms' ? (
          <div className="w-full text-start h-full flex flex-col">
            <div className="mb-4 text-gray-800 text-sm leading-relaxed border-b border-gray-100 pb-4 flex-grow overflow-y-auto max-h-[250px]">
                {t.terms_text_1} <button className="text-blue-600 font-bold hover:underline inline mx-1">{t.terms_link}</button> 
                {isRtl ? 'ואת' : 'and'} <button className="text-blue-600 font-bold hover:underline inline mx-1">{t.privacy_link}</button>
                {t.terms_text_2}
            </div>
            <div className="flex justify-end gap-4 mt-auto pt-4 flex-shrink-0">
                <button onClick={() => setStep(isGoogleFlow ? 'email' : 'password')} className="text-blue-600 font-medium text-sm hover:bg-blue-50 px-4 py-2 rounded transition-colors">{t.cancel}</button>
                <button onClick={handleNext} className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2 rounded-full transition-colors shadow-sm">{t.agree_create}</button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleNext} className="w-full h-full flex flex-col">
            <div className="space-y-4 text-start flex-grow">
              {step === 'email' && (
                <div className="relative">
                  <input type="text" value={email} onChange={(e) => setEmail(e.target.value)} className="peer w-full h-14 rounded-full border border-gray-300 px-6 pt-1 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder-transparent text-gray-900 bg-white" placeholder={t.email_label} autoFocus />
                  <label className={`absolute ${isRtl ? 'right-6' : 'left-6'} px-1 transition-all pointer-events-none bg-white ${email ? '-top-2.5 text-xs text-blue-600' : 'top-3.5 text-gray-500'}`}>{t.email_label}</label>
                </div>
              )}
              {step === 'password' && (
                <div className="relative">
                  <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="peer w-full h-14 rounded-full border border-gray-300 px-6 pt-1 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder-transparent text-gray-900 bg-white" placeholder={isGoogleFlow ? t.create_password_label : t.password_label} autoFocus />
                  <label className={`absolute ${isRtl ? 'right-6' : 'left-6'} px-1 transition-all pointer-events-none bg-white ${password ? '-top-2.5 text-xs text-blue-600' : 'top-3.5 text-gray-500'}`}>{isGoogleFlow ? t.create_password_label : t.password_label}</label>
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className={`absolute ${isRtl ? 'left-4' : 'right-4'} top-4 text-gray-600`}>{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
                </div>
              )}
              {step === 'names' && (
                <div className="flex gap-4">
                  <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-1/2 h-14 rounded-full border border-gray-300 px-6 outline-none focus:border-blue-500 transition-all text-gray-900" placeholder={t.first_name_label} autoFocus />
                  <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-1/2 h-14 rounded-full border border-gray-300 px-6 outline-none focus:border-blue-500 transition-all text-gray-900" placeholder={t.last_name_label} />
                </div>
              )}
            </div>
            
            <div className="flex justify-between items-center pt-8 mt-auto flex-shrink-0">
              <button type="button" onClick={toggleMode} className="text-blue-600 font-medium text-sm hover:text-blue-700 hover:bg-blue-50 px-3 py-1.5 rounded transition-colors">
                  {mode === 'signin' ? t.signup_instead : t.signin_instead}
              </button>
              <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-8 py-2 rounded-full transition-colors disabled:opacity-70">
                  {loading ? t.working : (step === 'names' && isGoogleFlow ? t.next : step === 'password' && isGoogleFlow ? t.create_account : t.next)}
              </button>
            </div>
            
            {step === 'email' && (
                <div className="w-full mt-6">
                     <div className="flex items-center mb-6">
                        <div className="flex-grow border-t border-gray-200"></div>
                        <span className="mx-4 text-gray-500 text-sm">{t.or}</span>
                        <div className="flex-grow border-t border-gray-200"></div>
                     </div>
                     <button type="button" onClick={handleGoogleSignIn} className="w-full flex items-center justify-center bg-white border border-gray-300 hover:bg-gray-50 hover:border-gray-400 text-gray-700 font-medium py-2.5 rounded-full transition-all">
                        <GoogleIcon />
                        {t.continue_with_google}
                     </button>
                </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthPage;
