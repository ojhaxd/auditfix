import React, { useState, useEffect } from 'react';
import { auth, googleProvider, db } from './lib/firebase';
import { signInWithPopup, onAuthStateChanged, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Home, Search, PlusSquare, MessageCircle, User, Loader2 } from 'lucide-react';

// Import our custom sections
import Feed from './sections/Feed';
import Discover from './sections/Discover';
import Upload from './sections/Upload';
import Inbox from './sections/Inbox';
import Profile from './sections/Profile';

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('feed');
  const [loading, setLoading] = useState(true);
  
  // This state allows us to view someone else's profile when we swipe right on a video
  const [viewingUserId, setViewingUserId] = useState(null);

  useEffect(() => {
    // 1. Fix for Mobile Browser Viewport (iOS Safari bottom bar bug)
    const setVh = () => {
      let vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--vh', `${vh}px`);
    };
    setVh();
    window.addEventListener('resize', setVh);

    // 2. Firebase Auth Listener
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        // Create user profile in Firestore if it doesn't exist
        const userRef = doc(db, "users", u.uid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, {
            uid: u.uid,
            username: u.displayName.split(' ')[0].toLowerCase() + Math.floor(Math.random() * 1000),
            fullName: u.displayName,
            photo: u.photoURL,
            bio: "New to Chautari",
            followers: 0,
            following: 0,
            likes: 0
          });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      unsub();
      window.removeEventListener('resize', setVh);
    };
  }, []);

  const login = async () => {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      // We don't need the drive token anymore since we use Cloudinary
      console.log("Logged in as:", res.user.displayName);
    } catch (err) {
      alert("Login failed. Please try again.");
    }
  };

  // Helper to change tabs and reset deep-linked profiles
  const navigateTo = (tab) => {
    setViewingUserId(null); // Reset any specific profile view
    setActiveTab(tab);
  };

  if (loading) return (
    <div className="h-screen bg-black flex items-center justify-center">
      <Loader2 className="w-12 h-12 text-[#fe2c55] animate-spin" />
    </div>
  );

  return (
    <div className="flex justify-center bg-zinc-950 min-h-screen font-sans antialiased select-none">
      {/* Container: Max width for Desktop, Full width for Mobile */}
      <div className="w-full max-w-md bg-black h-[calc(var(--vh,1vh)*100)] relative flex flex-col overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)]">
        
        {/* Main Viewport */}
        <main className="flex-1 overflow-hidden relative">
          
          {/* HOME FEED TAB */}
          {activeTab === 'feed' && (
            viewingUserId ? (
              // If we swiped right on a video, show that user's profile
              <Profile 
                user={user} 
                login={login} 
                targetUserId={viewingUserId} 
                onBack={() => setViewingUserId(null)} 
              />
            ) : (
              // Otherwise show the main video feed
              <Feed onProfileClick={(uid) => setViewingUserId(uid)} />
            )
          )}

          {/* DISCOVER TAB */}
          {activeTab === 'search' && <Discover />}

          {/* UPLOAD TAB (Fullscreen Overlay) */}
          {activeTab === 'upload' && (
            <Upload onComplete={() => navigateTo('feed')} />
          )}

          {/* INBOX TAB */}
          {activeTab === 'inbox' && <Inbox user={user} login={login} />}

          {/* MY PROFILE TAB */}
          {activeTab === 'profile' && (
            <Profile 
              user={user} 
              login={login} 
              targetUserId={user?.uid} // Pass my own UID to see my profile
            />
          )}

        </main>

        {/* PRO BOTTOM NAVIGATION BAR */}
        {/* We hide the nav bar when the upload screen is open for a cleaner look */}
        {activeTab !== 'upload' && (
          <nav className="h-[64px] bg-black border-t border-white/10 flex items-center justify-around z-50 px-2 pb-safe">
            
            <NavButton 
              Icon={Home} 
              label="Home" 
              active={activeTab === 'feed'} 
              onClick={() => navigateTo('feed')} 
            />
            
            <NavButton 
              Icon={Search} 
              label="Discover" 
              active={activeTab === 'search'} 
              onClick={() => navigateTo('search')} 
            />

            {/* Special Upload Button */}
            <button 
              onClick={() => user ? setActiveTab('upload') : login()}
              className="flex flex-col items-center justify-center transform active:scale-90 transition duration-200"
            >
              <div className="w-[45px] h-[30px] relative">
                <div className="absolute inset-0 bg-cyan-400 rounded-lg translate-x-[-3px]"></div>
                <div className="absolute inset-0 bg-red-500 rounded-lg translate-x-[3px]"></div>
                <div className="absolute inset-0 bg-white rounded-lg flex items-center justify-center">
                  <PlusSquare className="w-6 h-6 text-black stroke-[2.5px]" />
                </div>
              </div>
            </button>

            <NavButton 
              Icon={MessageCircle} 
              label="Inbox" 
              active={activeTab === 'inbox'} 
              onClick={() => navigateTo('inbox')} 
            />

            <NavButton 
              Icon={User} 
              label="Profile" 
              active={activeTab === 'profile'} 
              onClick={() => navigateTo('profile')} 
            />

          </nav>
        )}
      </div>
    </div>
  );
}

/**
 * Professional Navigation Button Component
 */
function NavButton({ Icon, label, active, onClick }) {
  return (
    <button 
      onClick={onClick} 
      className={`flex flex-col items-center justify-center gap-1 w-16 transition-colors duration-200 
        ${active ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
    >
      <Icon className={`w-6 h-6 ${active ? 'stroke-[2.5px]' : 'stroke-[2px]'}`} />
      <span className={`text-[10px] font-medium tracking-tight ${active ? 'font-bold' : ''}`}>
        {label}
      </span>
    </button>
  );
}