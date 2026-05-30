import React, { useEffect, useState } from 'react';
import { Search, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '../store';
import {
  createSearchTask,
  fetchTaskStatus,
  fetchTaskResults,
  fetchXiaohongshuSession,
} from '../services/api';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import type { XiaohongshuSessionStatus } from '../../shared/types';

export default function SearchPage() {
  const { 
    setCurrentPage, 
    currentTask, 
    setCurrentTask, 
    setTaskId, 
    searchResults, 
    setSearchResults,
    selectedProduct, 
    setSelectedProduct,
    sortBy,
    setSortBy
  } = useAppStore();
  
  const [keyword, setKeyword] = useState('');
  const [platforms, setPlatforms] = useState<string[]>(['xiaohongshu']);
  const [isSearching, setIsSearching] = useState(false);
  const [searchComplete, setSearchComplete] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [xiaohongshuSession, setXiaohongshuSession] = useState<XiaohongshuSessionStatus | null>(null);

  useEffect(() => {
    if (!xiaohongshuSession?.loginRequired) return;
    const interval = window.setInterval(() => {
      fetchXiaohongshuSession(true)
        .then(status => {
          setXiaohongshuSession(status);
          if (!status.loginRequired) setSearchError('');
        })
        .catch(error => console.error('刷新小红书登录状态失败:', error));
    }, 3000);
    return () => window.clearInterval(interval);
  }, [xiaohongshuSession?.loginRequired]);

  const loadXiaohongshuSession = async () => {
    try {
      setXiaohongshuSession(await fetchXiaohongshuSession());
    } catch (error) {
      console.error('获取小红书登录状态失败:', error);
    }
  };

  const togglePlatform = (platform: string) => {
    if (platform === 'dewu') return;
    setPlatforms(prev => 
      prev.includes(platform) 
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    );
  };

  const handleSearch = async () => {
    if (!keyword.trim()) return;
    
    setIsSearching(true);
    setSearchComplete(false);
    setSearchError('');
    
    try {
      const response = await createSearchTask({
        keyword: keyword.trim(),
        platforms: platforms as Array<'xiaohongshu' | 'dewu'>,
      });
      
      setTaskId(response.taskId);
      
      const pollTask = async () => {
        const task = await fetchTaskStatus(response.taskId);
        setCurrentTask(task);
        
        if (task.status === 'completed') {
          const results = await fetchTaskResults(response.taskId, sortBy);
          setSearchResults(results);
          setSearchComplete(true);
          setKeyword('');
          setIsSearching(false);
        } else if (task.status === 'error') {
          setSearchError(task.error || '采集失败，请检查平台配置后重试');
          setIsSearching(false);
          await loadXiaohongshuSession();
        } else {
          if (task.results && task.results.length > 0) {
            setSearchResults(task.results);
          }
          setTimeout(pollTask, 500);
        }
      };
      
      pollTask();
    } catch (error) {
      console.error('搜索失败:', error);
      setSearchError(error instanceof Error ? error.message : '搜索失败，请稍后重试');
      setIsSearching(false);
      await loadXiaohongshuSession();
    }
  };

  const handleSortChange = async (newSort: 'compositeScore' | 'likes' | 'comments' | 'views') => {
    setSortBy(newSort);
    const taskId = useAppStore.getState().taskId;
    if (taskId) {
      const results = await fetchTaskResults(taskId, newSort);
      setSearchResults(results);
    }
  };

  const resetSearch = () => {
    setKeyword('');
    setSearchResults([]);
    setCurrentTask(null);
    setTaskId(null);
    setSearchComplete(false);
    setSearchError('');
  };

  const getPlatformLabel = (platform: string) => {
    return platform === 'dewu' ? '得物' : '小红书';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <button
            onClick={() => setCurrentPage('demo')}
            className="flex items-center gap-2 text-gray-600 hover:text-[#165DFF] transition-colors mb-4"
          >
            <ArrowLeft className="w-5 h-5" />
            返回演示
          </button>
          
          <h1 className="text-3xl font-bold text-gray-800 mb-2">内容采集</h1>
          <p className="text-gray-600">输入关键词，从多个平台批量采集种草内容</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 mb-8">
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                搜索关键词
              </label>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="输入商品名称或关键词..."
                  className="w-full pl-12 pr-4 py-4 text-lg border-2 border-gray-200 rounded-xl focus:border-[#165DFF] focus:outline-none transition-colors"
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                选择平台
              </label>
              <div className="flex gap-4">
                {['xiaohongshu', 'dewu'].map((platform) => (
                  <button
                    key={platform}
                    onClick={() => togglePlatform(platform)}
                    disabled={platform === 'dewu'}
                    className={`flex items-center gap-2 px-6 py-3 rounded-xl border-2 transition-all ${
                      platforms.includes(platform)
                        ? 'border-[#165DFF] bg-[#165DFF]/10 text-[#165DFF]'
                        : platform === 'dewu'
                          ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      platforms.includes(platform) ? 'border-[#165DFF] bg-[#165DFF]' : 'border-gray-300'
                    }`}>
                      {platforms.includes(platform) && <CheckCircle2 className="w-3 h-3 text-white" />}
                    </div>
                    {getPlatformLabel(platform)}
                    {platform === 'dewu' && <span className="text-xs">待手机配置</span>}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleSearch}
              disabled={isSearching || !keyword.trim() || platforms.length === 0}
              className="w-full bg-gradient-to-r from-[#165DFF] to-[#FF7D00] text-white py-4 rounded-xl font-bold text-lg hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSearching ? '采集中...' : '开始采集'}
            </button>
        </div>

        {searchError && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-5 py-4 mb-8">
            {searchError}
          </div>
        )}

        {xiaohongshuSession?.loginRequired && xiaohongshuSession.qrCodeUrl && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-5 mb-8">
            <h3 className="font-bold text-amber-900 mb-2">小红书登录已失效</h3>
            <p className="text-amber-800 mb-4">请使用小红书 App 扫码登录。扫码成功后页面会自动恢复，登录状态会保存到服务器。</p>
            <img
              src={xiaohongshuSession.qrCodeUrl}
              alt="小红书登录二维码"
              className="max-w-sm w-full rounded-lg border border-amber-200 bg-white"
            />
          </div>
        )}

        {isSearching && currentTask && (
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 mb-8">
            <div className="text-center mb-6">
              <div className="inline-block w-16 h-16 border-4 border-[#165DFF] border-t-transparent rounded-full animate-spin mb-4" />
              <h3 className="text-xl font-bold text-gray-800 mb-2">正在采集中...</h3>
              <p className="text-gray-600">已采集 {currentTask.collected} 条内容</p>
            </div>
            
            <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-[#165DFF] to-[#FF7D00] transition-all duration-300"
                style={{ width: `${currentTask.progress}%` }}
              />
            </div>
            <div className="text-center mt-2 text-sm text-gray-600">
              {Math.round(currentTask.progress)}%
            </div>
          </div>
        )}

        {searchComplete && searchResults.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">采集结果</h2>
                <p className="text-gray-600">共找到 {searchResults.length} 条内容（按综合评分从高到低）</p>
              </div>
              <div className="flex items-center gap-4">
                <select
                  value={sortBy}
                  onChange={(e) => handleSortChange(e.target.value as typeof sortBy)}
                  className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#165DFF]"
                >
                  <option value="compositeScore">综合评分</option>
                  <option value="likes">点赞数</option>
                  <option value="comments">评论数</option>
                  <option value="views">浏览量</option>
                </select>
                <button
                  onClick={resetSearch}
                  className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg hover:border-[#165DFF] hover:text-[#165DFF] transition-colors"
                >
                  新的搜索
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {searchResults.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onClick={() => setSelectedProduct(product)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}
