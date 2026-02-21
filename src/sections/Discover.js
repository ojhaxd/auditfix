import React from 'react';
import { Search, TrendingUp } from 'lucide-react';

export default function Discover() {
  const categories = ["Comedy", "Gaming", "Food", "Dance", "Beauty", "Sports", "Tech"];

  return (
    <div className="h-full bg-black text-white p-4 overflow-y-auto">
      {/* Search Bar */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-3 text-gray-500 w-5 h-5" />
        <input 
          type="text" 
          placeholder="Search videos and users"
          className="w-full bg-gray-900 border-none rounded-md py-3 pl-12 pr-4 text-sm focus:ring-1 focus:ring-red-500"
        />
      </div>

      {/* Categories */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-8">
        {categories.map(cat => (
          <span key={cat} className="bg-gray-800 px-4 py-1 rounded-full text-xs font-semibold whitespace-nowrap">
            {cat}
          </span>
        ))}
      </div>

      {/* Trending Section */}
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-5 h-5 text-red-500" />
        <h3 className="font-bold">Trending Now</h3>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="aspect-video bg-gray-800 rounded-lg animate-pulse" />
        <div className="aspect-video bg-gray-800 rounded-lg animate-pulse" />
        <div className="aspect-video bg-gray-800 rounded-lg animate-pulse" />
        <div className="aspect-video bg-gray-800 rounded-lg animate-pulse" />
      </div>
    </div>
  );
}