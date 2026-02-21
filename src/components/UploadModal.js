import React, { useState } from 'react';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, doc, getDoc, setDoc } from 'firebase/firestore';

export default function UploadModal({ isOpen, onClose }) {
  const [file, setFile] = useState(null);
  const [desc, setDesc] = useState("");
  const [loading, setLoading] = useState(false);

  const handleUpload = async () => {
    if (!file || !desc) return alert("Please fill all fields!");
    setLoading(true);
    
    const token = localStorage.getItem('driveToken');
    if (!token) return alert("Please log in again!");

    try {
      // 1. Upload to Google Drive API
      const metadata = { name: `tiktok_${Date.now()}.mp4`, mimeType: 'video/mp4' };
      const formData = new FormData();
      formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      formData.append('file', file);

      const driveRes = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const driveData = await driveRes.json();

      // 2. Make video viewable
      await fetch(`https://www.googleapis.com/drive/v3/files/${driveData.id}/permissions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'reader', type: 'anyone' })
      });

      // 3. Save User Profile if not exists (Handle Unique Username)
      const userRef = doc(db, "users", auth.currentUser.uid);
      const userSnap = await getDoc(userRef);
      let username = auth.currentUser.displayName.replace(/\s+/g, '').toLowerCase();

      if (!userSnap.exists()) {
        await setDoc(userRef, { 
            username, 
            fullName: auth.currentUser.displayName,
            uid: auth.currentUser.uid 
        });
      } else {
        username = userSnap.data().username;
      }

      // 4. Save Video Meta to Firestore
      await addDoc(collection(db, "videos"), {
        driveId: driveData.id,
        description: desc,
        userId: auth.currentUser.uid,
        username: username,
        likes: 0,
        timestamp: serverTimestamp()
      });

      onClose();
      window.location.reload(); // Refresh feed
    } catch (err) {
      alert("Error uploading. Make sure you granted Drive permissions during login!");
    }
    setLoading(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md text-white">
        <h2 className="text-xl font-bold mb-6">Upload Video</h2>
        <input type="file" accept="video/*" className="mb-4 text-sm block w-full" onChange={e => setFile(e.target.files[0])} />
        <textarea 
          placeholder="Describe your video..." 
          className="w-full bg-black border border-gray-700 p-3 rounded-lg mb-4 text-sm"
          onChange={e => setDesc(e.target.value)}
        />
        <div className="flex gap-3">
          <button onClick={handleUpload} disabled={loading} className="bg-red-500 hover:bg-red-600 px-6 py-2 rounded-lg flex-1 font-bold disabled:bg-gray-600">
            {loading ? "Uploading..." : "Post"}
          </button>
          <button onClick={onClose} className="bg-gray-700 px-6 py-2 rounded-lg flex-1">Cancel</button>
        </div>
      </div>
    </div>
  );
}