import React, { useState, useRef, useEffect } from 'react';
import { Heart, MessageCircle, Share2, Music, Play, Volume2, VolumeX } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { db, auth } from '../lib/firebase';
import { doc, setDoc, deleteDoc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { formatCount } from '../lib/utils'; // Make sure this utility exists
import CommentSection from './CommentSection';

export default function VideoCard({ video, onSwipeRight }) {
  const [liked, setLiked] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [showHeartAnim, setShowHeartAnim] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const videoRef = useRef(null);
  const clickTimer = useRef(null);

  // Cloudinary Optimization: Auto-format, Auto-quality, H265 codec for smooth mobile play
  const optimizedUrl = video.videoUrl.replace('/upload/', '/upload/q_auto,f_auto,vc_h265,w_720/');

  // Check if user liked this video on load
  useEffect(() => {
    if (auth.currentUser) {
      const likeRef = doc(db, 'videos', video.id, 'likes', auth.currentUser.uid);
      getDoc(likeRef).then(docSnap => setLiked(docSnap.exists()));
    }
  }, [video.id]);

  // TikTok "Smooth" Logic: Only play when the video is 80% visible on screen
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            videoRef.current?.play().catch(() => {}); 
            setPlaying(true);
          } else {
            videoRef.current?.pause();
            setPlaying(false);
          }
        });
      },
      { threshold: 0.8 }
    );

    if (videoRef.current) observer.observe(videoRef.current);
    return () => observer.disconnect();
  }, []);

  // Handle Single Tap (Pause/Play/Unmute) vs Double Tap (Like)
  const handleInteraction = (e) => {
    if (clickTimer.current) {
      // --- DOUBLE TAP ---
      clearTimeout(clickTimer.current);
      clickTimer.current = null;
      handleDoubleTap(e);
    } else {
      // --- POTENTIAL SINGLE TAP ---
      clickTimer.current = setTimeout(() => {
        handleSingleTap();
        clickTimer.current = null;
      }, 250);
    }
  };

  const handleSingleTap = () => {
    if (videoRef.current.paused) {
      videoRef.current.play();
      setPlaying(true);
    } else {
      videoRef.current.pause();
      setPlaying(false);
    }
    // Enable sound on first interaction
    if (isMuted) setIsMuted(false);
  };

  const handleDoubleTap = async () => {
    setShowHeartAnim(true);
    setTimeout(() => setShowHeartAnim(false), 800);
    if (!liked) handleLikeLogic(); // Only trigger like if not already liked
  };

  const handleLikeLogic = async () => {
    if (!auth.currentUser) return alert("Please Login to Chautari");
    
    const likeRef = doc(db, 'videos', video.id, 'likes', auth.currentUser.uid);
    const videoDoc = doc(db, 'videos', video.id);

    if (liked) {
      setLiked(false);
      await deleteDoc(likeRef);
      await updateDoc(videoDoc, { likes: increment(-1) });
    } else {
      setLiked(true);
      await setDoc(likeRef, { uid: auth.currentUser.uid });
      await updateDoc(videoDoc, { likes: increment(1) });
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({ title: 'Check this on Chautari', url: window.location.href });
    } catch (e) {
      navigator.clipboard.writeText(window.location.href);
      alert("Link copied to clipboard!");
    }
  };

  return (
    <motion.div 
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(e, info) => {
        // SWIPE RIGHT TO VIEW PROFILE
        if (info.offset.x > 120) onSwipeRight(video.userId);
      }}
      className="relative h-full w-full snap-start bg-black flex items-center justify-center overflow-hidden"
    >
      {/* Video Content */}
      <video
        ref={videoRef}
        src={optimizedUrl}
        loop
        playsInline
        muted={isMuted}
        className="w-full h-full object-cover"
        onClick={handleInteraction}
      />

      {/* Double Tap Heart Animation */}
      <AnimatePresence>
        {showHeartAnim && (
          <motion.div 
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1.5, opacity: 1, rotate: -15 }}
            exit={{ scale: 2.5, opacity: 0 }}
            className="absolute z-50 pointer-events-none"
          >
            <Heart className="w-32 h-32 text-[#fe2c55] fill-[#fe2c55] drop-shadow-[0_0_15px_rgba(254,44,85,0.8)]" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Play Icon (Shows when paused) */}
      {!playing && (
        <div className="absolute pointer-events-none z-20">
          <Play className="w-16 h-16 text-white/40 fill-white/40" />
        </div>
      )}

      {/* Sound Indicator (Top Right) */}
      <div className="absolute top-6 right-6 z-20 bg-black/20 p-2 rounded-full backdrop-blur-sm opacity-60">
        {isMuted ? <VolumeX className="text-white w-4 h-4" /> : <Volume2 className="text-white w-4 h-4" />}
      </div>

      {/* Sidebar Controls */}
      <div className="absolute right-3 bottom-24 flex flex-col items-center gap-6 z-40">
        {/* User Profile + Follow Icon */}
        <div className="relative mb-2" onClick={() => onSwipeRight(video.userId)}>
          <img 
            src={video.userPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${video.username}`} 
            className="w-12 h-12 rounded-full border-2 border-white object-cover" 
            alt="profile"
          />
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-[#fe2c55] rounded-full p-0.5 text-white flex items-center justify-center">
            <Play className="w-3 h-3 fill-current rotate-90" />
          </div>
        </div>

        {/* Like Button */}
        <div className="flex flex-col items-center gap-1 cursor-pointer pointer-events-auto" onClick={handleLikeLogic}>
           <div className="bg-zinc-800/40 p-3 rounded-full backdrop-blur-lg border border-white/5 active:scale-75 transition-all">
              <Heart className={`w-7 h-7 ${liked ? 'text-[#fe2c55] fill-[#fe2c55]' : 'text-white'}`} />
           </div>
           <span className="text-white text-[11px] font-bold drop-shadow-md">{formatCount(video.likes)}</span>
        </div>
        
        {/* Comment Button */}
        <div className="flex flex-col items-center gap-1 cursor-pointer pointer-events-auto" onClick={() => setShowComments(true)}>
           <div className="bg-zinc-800/40 p-3 rounded-full backdrop-blur-lg border border-white/5">
              <MessageCircle className="w-7 h-7 text-white" />
           </div>
           <span className="text-white text-[11px] font-bold drop-shadow-md">{formatCount(video.commentCount)}</span>
        </div>
        
        {/* Share Button */}
        <div className="flex flex-col items-center gap-1 cursor-pointer pointer-events-auto" onClick={handleShare}>
           <div className="bg-zinc-800/40 p-3 rounded-full backdrop-blur-lg border border-white/5">
              <Share2 className="w-7 h-7 text-white" />
           </div>
           <span className="text-white text-[11px] font-bold drop-shadow-md">Share</span>
        </div>
      </div>

      {/* Bottom Text Information */}
      <div className="absolute left-0 bottom-0 w-full p-5 pb-10 bg-gradient-to-t from-black/90 to-transparent text-white z-30 pointer-events-none">
        <h3 className="font-bold text-lg pointer-events-auto cursor-pointer flex items-center gap-1" onClick={() => onSwipeRight(video.userId)}>
          @{video.username}
        </h3>
        <p className="text-sm opacity-90 mt-1 max-w-[85%] leading-snug drop-shadow-md">
          {video.description}
        </p>
        
        {/* Music Marquee */}
        <div className="flex items-center gap-2 mt-4 bg-white/10 w-fit p-1 px-3 rounded-full backdrop-blur-md">
          <Music className="w-3 h-3 animate-spin-slow" />
          <div className="w-32 overflow-hidden whitespace-nowrap relative">
            <p className="animate-scroll text-[10px] font-bold tracking-wider uppercase inline-block">
              Original Audio - {video.username} — {video.description}
            </p>
          </div>
        </div>
      </div>

      {/* Comment Section Sheet */}
      <AnimatePresence>
        {showComments && <CommentSection videoId={video.id} onClose={() => setShowComments(false)} />}
      </AnimatePresence>
    </motion.div>
  );
}