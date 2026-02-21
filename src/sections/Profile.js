import React, { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { 
  collection, query, where, onSnapshot, doc, getDoc, 
  deleteDoc, updateDoc, collectionGroup, getDocs, setDoc, increment 
} from 'firebase/firestore';
import { 
  User, Grid, Heart, Lock, Settings, LogOut, Bookmark, 
  Play, Trash2, X, Edit, Camera, Loader2, Check 
} from 'lucide-react';
import axios from 'axios';
import { formatCount } from '../lib/utils';

export default function Profile({ user, login, targetUserId, onBack }) {
  const [profileData, setProfileData] = useState(null);
  const [videos, setVideos] = useState([]);
  const [activeTab, setActiveTab] = useState('posts'); // posts, private, liked
  const [selectedVideo, setSelectedVideo] = useState(null);
  
  // Edit Profile States
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const isOwnProfile = !targetUserId || targetUserId === user?.uid;
  const uid = targetUserId || user?.uid;

  useEffect(() => {
    if (!uid) return;

    // 1. Fetch Profile Info
    const unsubProfile = onSnapshot(doc(db, "users", uid), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setProfileData(data);
        setEditName(data.fullName);
        setEditUsername(data.username);
      }
    });

    // 2. Fetch Videos based on Tab
    let q;
    if (activeTab === 'posts') {
      q = query(collection(db, "videos"), where("userId", "==", uid), where("isPrivate", "==", false));
    } else if (activeTab === 'private') {
      q = query(collection(db, "videos"), where("userId", "==", uid), where("isPrivate", "==", true));
    } else if (activeTab === 'liked') {
      // Fetch videos where this user's UID exists in the 'likes' sub-collection
      // Note: This requires a Collection Group Index in Firebase
      q = query(collectionGroup(db, "likes"), where("userId", "==", uid));
    }

    const unsubVideos = onSnapshot(q, async (snap) => {
      if (activeTab === 'liked') {
        // For liked videos, we get the parent video documents
        const videoPromises = snap.docs.map(likeDoc => getDoc(likeDoc.ref.parent.parent));
        const videoSnaps = await Promise.all(videoPromises);
        setVideos(videoSnaps.map(d => ({ id: d.id, ...d.data() })));
      } else {
        setVideos(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      }
    });

    return () => { unsubProfile(); unsubVideos(); };
  }, [uid, activeTab]);

  const handleUpdateProfile = async () => {
    if (!editUsername || !editName) return;
    setIsUpdating(true);

    try {
      // Check username uniqueness if changed
      if (editUsername !== profileData.username) {
        const q = query(collection(db, "users"), where("username", "==", editUsername.toLowerCase()));
        const snap = await getDocs(q);
        if (!snap.empty) {
          alert("Username already taken!");
          setIsUpdating(false);
          return;
        }
      }

      await updateDoc(doc(db, "users", user.uid), {
        fullName: editName,
        username: editUsername.toLowerCase().replace(/\s/g, '')
      });
      setIsEditing(false);
    } catch (e) {
      alert("Error updating profile.");
    }
    setIsUpdating(false);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsUpdating(true);
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET);

    try {
      const res = await axios.post(`https://api.cloudinary.com/v1_1/${process.env.REACT_APP_CLOUDINARY_CLOUD_NAME}/image/upload`, formData);
      await updateDoc(doc(db, "users", user.uid), { photo: res.data.secure_url });
    } catch (err) {
      alert("Photo upload failed");
    }
    setIsUpdating(false);
  };

  const deleteVideo = async (id) => {
    if (window.confirm("Delete this video?")) {
      await deleteDoc(doc(db, "videos", id));
      setSelectedVideo(null);
    }
  };

  if (!user && !targetUserId) return <LoginPrompt login={login} />;

  return (
    <div className="h-full bg-black text-white flex flex-col relative overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-black z-10">
        {onBack ? <X onClick={onBack} /> : <Settings className="text-zinc-500" />}
        <h1 className="font-black italic text-lg uppercase tracking-tighter">
            {profileData?.username || "Chautari"}
        </h1>
        {isOwnProfile ? <LogOut className="text-zinc-500" onClick={() => auth.signOut()} /> : <div className="w-6" />}
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {/* Profile Stats Section */}
        <div className="flex flex-col items-center pt-6 pb-6">
          <div className="relative mb-4 group">
              <img src={profileData?.photo} className="w-24 h-24 rounded-full border-2 border-white/10 object-cover" alt="p" />
              {isOwnProfile && (
                <label className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 cursor-pointer transition">
                  <Camera size={24} />
                  <input type="file" hidden accept="image/*" onChange={handlePhotoUpload} />
                </label>
              )}
          </div>
          
          <h2 className="font-bold text-lg">@{profileData?.username}</h2>
          <p className="text-zinc-500 text-sm mb-6">{profileData?.fullName}</p>
          
          <div className="flex gap-8 mb-6 text-center">
            <Stat n={formatCount(profileData?.following)} l="Following" />
            <Stat n={formatCount(profileData?.followers)} l="Followers" />
            <Stat n={formatCount(profileData?.likes)} l="Likes" />
          </div>

          {isOwnProfile && (
            <button onClick={() => setIsEditing(true)} className="flex items-center gap-2 border border-zinc-800 px-8 py-2 rounded-md font-bold text-sm bg-zinc-900/50 hover:bg-zinc-800 transition">
              <Edit size={14} /> Edit Profile
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/5 sticky top-0 bg-black z-10">
          <TabBtn Icon={Grid} act={activeTab === 'posts'} onClick={() => setActiveTab('posts')} />
          {isOwnProfile && <TabBtn Icon={Lock} act={activeTab === 'private'} onClick={() => setActiveTab('private')} />}
          <TabBtn Icon={Heart} act={activeTab === 'liked'} onClick={() => setActiveTab('liked')} />
        </div>

        {/* Video Grid */}
        <div className="grid grid-cols-3 gap-0.5 p-0.5">
          {videos.map(v => (
            <div key={v.id} onClick={() => setSelectedVideo(v)} className="aspect-[3/4] bg-zinc-900 relative group overflow-hidden">
              <video src={v.videoUrl?.replace('/upload/', '/upload/q_auto,so_0/')} className="w-full h-full object-cover opacity-80" muted />
              <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-white font-bold text-[10px]">
                  <Play size={10} fill="white" /> {formatCount(v.views)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- EDIT PROFILE MODAL --- */}
      {isEditing && (
        <div className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-md flex items-center justify-center p-6">
          <div className="w-full max-w-sm bg-zinc-900 rounded-3xl p-6 border border-white/10">
            <h3 className="text-xl font-black italic mb-6">EDIT PROFILE</h3>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-zinc-500 uppercase">Full Name</label>
                <input value={editName} onChange={e => setEditName(e.target.value)} className="w-full bg-black border border-zinc-800 rounded-xl p-3 mt-1 outline-none focus:border-[#fe2c55]" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-zinc-500 uppercase">Username</label>
                <input value={editUsername} onChange={e => setEditUsername(e.target.value)} className="w-full bg-black border border-zinc-800 rounded-xl p-3 mt-1 outline-none focus:border-[#fe2c55]" />
              </div>
              <div className="flex gap-3 pt-4">
                <button onClick={() => setIsEditing(false)} className="flex-1 py-3 font-bold text-zinc-500">Cancel</button>
                <button onClick={handleUpdateProfile} disabled={isUpdating} className="flex-1 bg-[#fe2c55] py-3 rounded-xl font-bold flex items-center justify-center">
                  {isUpdating ? <Loader2 className="animate-spin" /> : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- VIDEO VIEWER MODAL --- */}
      {selectedVideo && (
        <div className="fixed inset-0 z-[120] bg-black animate-in fade-in zoom-in duration-200">
          <div className="absolute top-6 inset-x-6 flex justify-between items-center z-[130]">
            <button onClick={() => setSelectedVideo(null)} className="bg-black/50 p-2 rounded-full"><X /></button>
            {isOwnProfile && activeTab !== 'liked' && (
              <button onClick={() => deleteVideo(selectedVideo.id)} className="bg-red-500/20 p-2 rounded-full text-red-500"><Trash2 /></button>
            )}
          </div>
          <video src={selectedVideo.videoUrl} autoPlay loop controls className="h-full w-full object-contain" />
        </div>
      )}
    </div>
  );
}

function Stat({ n, l }) {
  return (
    <div>
      <p className="font-black text-xl leading-none">{n || 0}</p>
      <p className="text-zinc-500 text-[10px] uppercase font-bold mt-1 tracking-tighter">{l}</p>
    </div>
  );
}

function TabBtn({ Icon, act, onClick }) {
  return (
    <button onClick={onClick} className={`flex-1 flex justify-center py-4 relative transition ${act ? 'text-white' : 'text-zinc-600'}`}>
      <Icon size={20} className={act ? "opacity-100" : "opacity-40"} />
      {act && <div className="absolute bottom-0 w-full h-[2px] bg-white" />}
    </button>
  );
}

function LoginPrompt({ login }) {
  return (
    <div className="h-full flex flex-col items-center justify-center bg-black text-white p-10 text-center">
      <User size={80} className="text-zinc-800 mb-6" />
      <h2 className="text-xl font-bold mb-2">Login to Chautari</h2>
      <p className="text-zinc-500 text-sm mb-8">Manage your profile, watch your likes, and share your stories.</p>
      <button onClick={login} className="bg-[#fe2c55] w-full py-4 rounded-xl font-bold shadow-lg shadow-[#fe2c55]/20">Login with Google</button>
    </div>
  );
}