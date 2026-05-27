import React, { useState } from 'react';
import { X, Eye, Heart, MessageCircle, TrendingUp, ExternalLink } from 'lucide-react';
import type { ProductItem } from '../../shared/types';

interface ProductModalProps {
  product: ProductItem;
  onClose: () => void;
}

export default function ProductModal({ product, onClose }: ProductModalProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  const getPlatformLabel = (platform: string) => {
    return platform === 'dewu' ? '得物' : '小红书';
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 bg-white/90 backdrop-blur p-2 rounded-full hover:bg-white transition-colors"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
          
          <div className="relative bg-gray-100">
            <img 
              src={product.images[currentImageIndex]} 
              alt={product.title}
              className="w-full h-96 object-contain"
            />
            
            {product.images.length > 1 && (
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2">
                {product.images.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      index === currentImageIndex ? 'bg-[#165DFF]' : 'bg-white/50'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
          
          {product.images.length > 1 && (
            <div className="flex gap-2 p-4 overflow-x-auto">
              {product.images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentImageIndex(index)}
                  className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors ${
                    index === currentImageIndex ? 'border-[#165DFF]' : 'border-transparent'
                  }`}
                >
                  <img src={image} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <span className="inline-block bg-[#165DFF] text-white text-sm px-3 py-1 rounded-full mb-2">
                {product.brand}
              </span>
              <h2 className="text-2xl font-bold text-gray-800">{product.title}</h2>
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              product.platform === 'dewu' ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-600'
            }`}>
              {getPlatformLabel(product.platform)}
            </span>
          </div>
          
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-50 rounded-xl p-4 text-center">
              <Eye className="w-6 h-6 text-gray-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-800">{product.views.toLocaleString()}</div>
              <div className="text-sm text-gray-500">浏览量</div>
            </div>
            <div className="bg-gray-50 rounded-xl p-4 text-center">
              <Heart className="w-6 h-6 text-gray-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-800">{product.likes.toLocaleString()}</div>
              <div className="text-sm text-gray-500">点赞数</div>
            </div>
            <div className="bg-gray-50 rounded-xl p-4 text-center">
              <MessageCircle className="w-6 h-6 text-gray-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-800">{product.comments.toLocaleString()}</div>
              <div className="text-sm text-gray-500">评论数</div>
            </div>
            <div className="bg-gradient-to-br from-[#165DFF] to-[#FF7D00] rounded-xl p-4 text-center">
              <TrendingUp className="w-6 h-6 text-white mx-auto mb-2" />
              <div className="text-2xl font-bold text-white">{Math.round(product.compositeScore)}</div>
              <div className="text-sm text-white/80">综合评分</div>
            </div>
          </div>
          
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">种草文案</h3>
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-gray-600 leading-relaxed">{product.content}</p>
            </div>
          </div>
          
          <div className="flex items-center justify-between pt-4 border-t border-gray-100">
            <div className="text-sm text-gray-500">
              发布于 {new Date(product.createdAt).toLocaleDateString('zh-CN')}
            </div>
            <a
              href={product.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 bg-[#165DFF] text-white px-4 py-2 rounded-lg hover:bg-[#0d47cc] transition-colors"
            >
              查看原文
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
