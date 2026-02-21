import React, { useState, useRef } from 'react';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { 
  X, CheckCircle2, Loader2, UploadCloud, 
  ChevronRight, Globe, Lock, Hash, Film 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

export default function Upload({ onComplete }) {
  const [step, setStep] = useState(1); // 1: Select, 2: Details
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState("Entertainment");
  const [isPrivate, setIsPrivate] = useState(false);
  
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState(""); // Uploading, Processing, Finalizing
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const fileInputRef = useRef();

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.size > 50 * 1024 * 1024) {
        return alert("File too large! Keep it under 50MB for Chautari.");
      }
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setStep(2);
    }
  };

  const uploadToChautari = async () => {
    if (!file || !caption) return;
    setLoading(true);
    setStatus("Uploading to Cloud...");

    const fd = new FormData();
    fd.append('file', file);
    fd.append('upload_preset', process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET);

    try {
      // 1. Upload to Cloudinary
      const res = await axios.post(
        `https://api.cloudinary.com/v1_1/${process.env.REACT_APP_CLOUDINARY_CLOUD_NAME}/video/upload`, 
        fd, 
        {
          onUploadProgress: (e) => {
            const p = Math.round((e.loaded * 100) / e.total);
            setProgress(p);
            if (p === 100) setStatus("Finalizing Post...");
          }
        }
      );

      // 2. Save to Firestore with Professional Metadata
      await addDoc(collection(db, "videos"), {
        videoUrl: res.data.secure_url,
        description: caption,
        category: category,
        isPrivate: isPrivate,
        userId: auth.currentUser.uid,
        username: auth.currentUser.displayName.replace(/\s+/g, '').toLowerCase(),
        userPhoto: auth.currentUser.photoURL,
        timestamp: serverTimestamp(),
        likes: 0,
        commentCount: 0,
        views: 0,
        duration: res.data.duration
      });

      setDone(true);
      setTimeout(onComplete, 2000);
    } catch (e) {
      console.error(e);
      alert("Post failed. Check your connection.");
      setLoading(false);
    }
  };

  if (done) return (
    <div className="h-full bg-black flex flex-col items-center justify-center text-white">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
        <CheckCircle2 size={80} className="text-green-500 mb-4 drop-shadow-[0_0_15px_rgba(34,197,94,0.5)]" />
      </motion.div>
      <h2 className="text-2xl font-black italic tracking-tighter">POST LIVE!</h2>
      <p className="text-zinc-500 text-sm mt-2 font-medium uppercase tracking-widest">Shared to Chautari</p>
    </div>
  );

  return (
    <div className="h-full bg-black text-white flex flex-col relative overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center p-5 border-b border-white/5 bg-black/50 backdrop-blur-md z-10">
        <button onClick={onComplete} className="p-2 hover:bg-zinc-900 rounded-full transition">
          <X size={24} />
        </button>
        <h2 className="font-black text-lg tracking-tight uppercase italic">Creator Studio</h2>
        <div className="w-10" />
      </div>

      <div className="flex-1 overflow-y-auto pb-24 scrollbar-hide">
        <AnimatePresence mode="wait">
          {step === 1 ? (
            /* STEP 1: SELECT MEDIA */
            <motion.div 
              key="step1"
              initial={{ opacity: 0, x: -20 }} 
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="p-6 flex flex-col items-center justify-center h-full"
            >
              <div 
                onClick={() => fileInputRef.current.click()}
                className="w-full aspect-[3/4] border-2 border-dashed border-zinc-800 rounded-[2rem] flex flex-col items-center justify-center gap-4 bg-zinc-950/50 hover:border-[#fe2c55]/50 transition-all group cursor-pointer"
              >
                <div className="bg-zinc-900 p-6 rounded-full group-hover:scale-110 transition duration-300">
                  <UploadCloud size={48} className="text-zinc-500 group-hover:text-[#fe2c55]" />
                </div>
                <div className="text-center">
                  <p className="font-bold text-lg">Select Video</p>
                  <p className="text-zinc-500 text-xs mt-1 font-medium">MP4 or MOV preferred (Max 50MB)</p>
                </div>
              </div>
              <input type="file" ref={fileInputRef} hidden accept="video/*" onChange={handleFileSelect} />
            </motion.div>
          ) : (
            /* STEP 2: ADD DETAILS */
            <motion.div 
              key="step2"
              initial={{ opacity: 0, x: 20 }} 
              animate={{ opacity: 1, x: 0 }}
              className="p-6 space-y-8"
            >
              {/* Mini Preview Card */}
              <div className="flex gap-4 items-start bg-zinc-900/30 p-4 rounded-3xl border border-white/5">
                <div className="w-24 aspect-[3/4] bg-zinc-800 rounded-xl overflow-hidden relative shadow-xl">
                  <video src={preview} className="w-full h-full object-cover" muted />
                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                    <Film size={16} className="text-white opacity-50" />
                  </div>
                </div>
                <div className="flex-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Caption</label>
                  <textarea 
                    autoFocus
                    placeholder="Tell your story..." 
                    className="w-full bg-transparent text-sm h-20 outline-none resize-none mt-1" 
                    onChange={e => setCaption(e.target.value)}
                    maxLength={150}
                  />
                  <p className="text-[10px] text-right text-zinc-600 font-bold">{caption.length}/150</p>
                </div>
              </div>

              {/* Settings Group */}
              <div className="space-y-4">
                <div className="bg-zinc-900/50 rounded-2xl p-1">
                  <SettingRow 
                    Icon={Hash} 
                    label="Category" 
                    value={
                      <select 
                        className="bg-transparent text-sm font-bold outline-none text-[#fe2c55] text-right"
                        value={category}
                        onChange={e => setCategory(e.target.value)}
                      >
                        <option>Comedy</option>
                        <option>Music</option>
                        <option>Dance</option>
                        <option>Lifestyle</option>
                        <option>Education</option>
                      </select>
                    } 
                  />
                  <div className="h-[1px] bg-white/5 mx-4" />
                  <SettingRow 
                    Icon={isPrivate ? Lock : Globe} 
                    label="Privacy" 
                    value={
                      <div className="flex bg-zinc-800 rounded-lg p-1 scale-90 origin-right">
                        <button 
                          onClick={() => setIsPrivate(false)}
                          className={`px-3 py-1 rounded-md text-[10px] font-bold transition ${!isPrivate ? 'bg-zinc-700 text-white' : 'text-zinc-500'}`}
                        >PUBLIC</button>
                        <button 
                          onClick={() => setIsPrivate(true)}
                          className={`px-3 py-1 rounded-md text-[10px] font-bold transition ${isPrivate ? 'bg-zinc-700 text-white' : 'text-zinc-500'}`}
                        >PRIVATE</button>
                      </div>
                    } 
                  />
                </div>
              </div>

              {/* Guidelines */}
              <p className="text-[10px] text-zinc-600 font-medium px-4">
                By posting to Chautari, you agree to our Community Guidelines. Ensure you have the rights to use any music or media in your post.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Persistent Bottom Button */}
      {step === 2 && (
        <div className="absolute bottom-0 left-0 w-full p-6 bg-gradient-to-t from-black via-black to-transparent">
          <button 
            onClick={uploadToChautari} 
            disabled={loading || !caption} 
            className="w-full bg-[#fe2c55] py-4 rounded-2xl font-black text-lg tracking-tight shadow-[0_10px_30px_rgba(254,44,85,0.3)] disabled:bg-zinc-800 disabled:shadow-none transition-all active:scale-95 flex items-center justify-center gap-3 overflow-hidden relative"
          >
            {loading ? (
              <>
                <div className="absolute inset-0 bg-white/10" style={{ width: `${progress}%`, transition: 'width 0.3s ease' }} />
                <Loader2 size={20} className="animate-spin relative z-10" />
                <span className="relative z-10 uppercase italic">{status}</span>
              </>
            ) : (
              <>
                <span>POST TO CHAUTARI</span>
                <ChevronRight size={20} />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

function SettingRow({ Icon, label, value }) {
  return (
    <div className="flex items-center justify-between p-4">
      <div className="flex items-center gap-3">
        <div className="bg-zinc-800 p-2 rounded-lg text-zinc-400">
          <Icon size={18} />
        </div>
        <span className="text-sm font-bold text-zinc-200">{label}</span>
      </div>
      {value}
    </div>
  );
}