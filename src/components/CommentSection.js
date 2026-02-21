import React, { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, onSnapshot, query, orderBy, deleteDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { X, Send, Trash2, Edit3 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function CommentSection({ videoId, onClose }) {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");

  useEffect(() => {
    const q = query(collection(db, 'videos', videoId, 'comments'), orderBy('timestamp', 'desc'));
    return onSnapshot(q, (s) => setComments(s.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [videoId]);

  const postComment = async () => {
    if (!newComment.trim() || !auth.currentUser) return;
    await addDoc(collection(db, 'videos', videoId, 'comments'), {
      text: newComment,
      username: auth.currentUser.displayName,
      userId: auth.currentUser.uid,
      userPhoto: auth.currentUser.photoURL,
      timestamp: serverTimestamp()
    });
    setNewComment("");
  };

  const deleteComment = async (id) => {
    await deleteDoc(doc(db, 'videos', videoId, 'comments', id));
  };

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        className="absolute inset-x-0 bottom-0 h-[70%] bg-zinc-900 rounded-t-3xl z-50 flex flex-col p-4 shadow-2xl"
      >
        <div className="flex justify-between items-center mb-4 px-2">
          <span className="font-bold text-sm text-zinc-400">{comments.length} Comments</span>
          <X onClick={onClose} className="text-white cursor-pointer" />
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-hide">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-3 group">
              <img src={c.userPhoto} className="w-8 h-8 rounded-full" />
              <div className="flex-1">
                <p className="text-xs font-bold text-zinc-400">@{c.username.toLowerCase()}</p>
                <p className="text-sm text-white">{c.text}</p>
              </div>
              {c.userId === auth.currentUser?.uid && (
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition">
                  <Trash2 onClick={() => deleteComment(c.id)} className="w-4 h-4 text-red-500 cursor-pointer" />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-zinc-800 pt-4">
          <input 
            value={newComment} 
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add comment..." 
            className="flex-1 bg-zinc-800 rounded-full px-4 py-2 text-white text-sm outline-none" 
          />
          <button onClick={postComment} className="bg-[#fe2c55] p-2 rounded-full"><Send className="w-4 h-4 text-white" /></button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}