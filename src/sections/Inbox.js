import React from 'react';
import { MessageSquare, Send } from 'lucide-react';

export default function Inbox({ user, login }) {
  if (!user) return (
    <div className="h-full flex flex-col items-center justify-center text-white p-10 text-center">
      <MessageSquare className="w-16 h-16 text-gray-800 mb-4" />
      <h2 className="text-xl font-bold">Messages</h2>
      <p className="text-gray-500 text-sm mb-6">Log in to see your messages and chats with friends.</p>
      <button onClick={login} className="bg-red-500 w-full py-3 rounded-md font-bold text-white">Log In</button>
    </div>
  );

  return (
    <div className="h-full bg-black text-white flex flex-col">
      <div className="p-4 border-b border-white/10 flex justify-between items-center">
        <h2 className="text-lg font-bold">Inbox</h2>
        <Send className="w-5 h-5" />
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Placeholder Chat List */}
        <div className="p-4 flex items-center gap-4 hover:bg-gray-900 transition cursor-pointer">
          <div className="w-14 h-14 bg-red-500 rounded-full flex items-center justify-center font-bold">T</div>
          <div className="flex-1 border-b border-white/5 pb-4">
            <h4 className="font-bold text-sm">Chautari</h4>
            <p className="text-gray-500 text-xs truncate italic">Welcome to Chautari</p>
          </div>
          <span className="text-[10px] text-gray-600">Now</span>
        </div>
      </div>
    </div>
  );
}