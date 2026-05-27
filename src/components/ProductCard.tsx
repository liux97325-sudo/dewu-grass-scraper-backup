import React from 'react';
import { Eye, Heart, MessageCircle, TrendingUp } from 'lucide-react';
import type { ProductItem } from '../../shared/types';

interface ProductCardProps {
  product: ProductItem;
  onClick: () => void;
}

export default function ProductCard({ product, onClick }: ProductCardProps) {
  const maxScore = 10000 * 0.7 + 1000 * 0.3; // 理论最大值
  const scorePercentage = Math.min((product.compositeScore / maxScore) * 100, 100);
  
  const getPlatformLabel = (platform: string) => {
    return platform === 'dewu' ? '得物' : '小红书';
  };
  
  const getPlatformColor = (platform: string) => {
    return platform === 'dewu' ? 'bg-blue-500' : 'bg-red-500';
  };

  return (
    <div 
      onClick={onClick}
      className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1"
    >
      <div className="relative">
        <img 
          src={product.images[0]} 
          alt={product.title}
          className="w-full h-48 object-cover"
        />
        <div className={`absolute top-3 right-3 ${getPlatformColor(product.platform)} text-white text-xs px-2 py-1 rounded-full`}>
          {getPlatformLabel(product.platform)}
        </div>
        <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur px-2 py-1 rounded-full text-sm font-semibold text-[#165DFF]">
          {product.brand}
        </div>
      </div>
      
      <div className="p-4">
        <h3 className="font-bold text-gray-800 mb-2 line-clamp-2 h-12">
          {product.title}
        </h3>
        
        <p className="text-gray-500 text-sm mb-4 line-clamp-2">
          {product.content}
        </p>
        
        <div className="flex items-center justify-between text-sm text-gray-600 mb-3">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <Eye className="w-4 h-4" />
              <span>{product.views.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1">
              <Heart className="w-4 h-4" />
              <span>{product.likes.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageCircle className="w-4 h-4" />
              <span>{product.comments.toLocaleString()}</span>
            </div>
          </div>
        </div>
        
        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-1 text-[#FF7D00]">
              <TrendingUp className="w-4 h-4" />
              <span className="font-semibold">综合评分</span>
            </div>
            <span className="font-bold text-[#FF7D00]">
              {Math.round(product.compositeScore)}
            </span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-[#165DFF] to-[#FF7D00] transition-all duration-500"
              style={{ width: `${scorePercentage}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
