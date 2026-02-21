import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, orderBy, limit, startAfter, getDocs } from 'firebase/firestore';
import VideoCard from '../components/VideoCard';

export default function Feed({ onProfileClick }) {
  const [videos, setVideos] = useState([]);
  const [lastDoc, setLastDoc] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchVideos = async () => {
    if (loading) return;
    setLoading(true);
    
    let q = query(collection(db, "videos"), orderBy("timestamp", "desc"), limit(5));
    if (lastDoc) q = query(collection(db, "videos"), orderBy("timestamp", "desc"), startAfter(lastDoc), limit(5));

    const snapshot = await getDocs(q);
    const newVideos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    setVideos(prev => [...prev, ...newVideos]);
    setLastDoc(snapshot.docs[snapshot.docs.length - 1]);
    setLoading(false);
  };

  useEffect(() => { fetchVideos(); }, []);

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    if (scrollHeight - scrollTop <= clientHeight + 100) {
      fetchVideos(); // Fetch more when near bottom
    }
  };

  return (
    <div 
      onScroll={handleScroll}
      className="h-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide bg-black"
    >
      {videos.map(v => (
        <VideoCard key={v.id} video={v} onSwipeRight={onProfileClick} />
      ))}
    </div>
  );
}