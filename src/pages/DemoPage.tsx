import React, { useEffect } from 'react';
import { Sparkles, ArrowRight, BarChart3, Search, Database } from 'lucide-react';
import { useAppStore } from '../store';
import { fetchDemoData } from '../services/api';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from 'chart.js';
import { Radar } from 'react-chartjs-2';
import type { ProductItem } from '../../shared/types';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

export default function DemoPage() {
  const { demoData, setDemoData, setCurrentPage, selectedProduct, setSelectedProduct } = useAppStore();

  useEffect(() => {
    const loadDemoData = async () => {
      try {
        const data = await fetchDemoData();
        setDemoData(data);
      } catch (error) {
        console.error('加载演示数据失败:', error);
      }
    };
    loadDemoData();
  }, [setDemoData]);

  const getChartData = () => {
    if (demoData.length === 0) return null;
    
    const topProducts = [...demoData].reverse().slice(0, 3);
    
    return {
      labels: ['点赞数', '评论数', '浏览量', '综合评分'],
      datasets: topProducts.map((product, index) => {
        const colors = [
          { bg: 'rgba(22, 93, 255, 0.2)', border: 'rgba(22, 93, 255, 1)' },
          { bg: 'rgba(255, 125, 0, 0.2)', border: 'rgba(255, 125, 0, 1)' },
          { bg: 'rgba(34, 197, 94, 0.2)', border: 'rgba(34, 197, 94, 1)' },
        ];
        
        const maxLikes = Math.max(...demoData.map(p => p.likes));
        const maxComments = Math.max(...demoData.map(p => p.comments));
        const maxViews = Math.max(...demoData.map(p => p.views));
        const maxScore = Math.max(...demoData.map(p => p.compositeScore));
        
        return {
          label: product.brand,
          data: [
            (product.likes / maxLikes) * 100,
            (product.comments / maxComments) * 100,
            (product.views / maxViews) * 100,
            (product.compositeScore / maxScore) * 100,
          ],
          backgroundColor: colors[index].bg,
          borderColor: colors[index].border,
          borderWidth: 2,
        };
      }),
    };
  };

  const chartData = getChartData();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-[#165DFF]/10 text-[#165DFF] px-4 py-2 rounded-full mb-4">
            <Sparkles className="w-5 h-5" />
            <span className="font-medium">演示模式</span>
          </div>
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            电商种草文案图片采集工具
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            从得物、小红书等平台批量采集商品种草内容，智能分析排序，助你发现爆款！
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <div className="w-12 h-12 bg-[#165DFF]/10 rounded-xl flex items-center justify-center mb-4">
              <Search className="w-6 h-6 text-[#165DFF]" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">多平台采集</h3>
            <p className="text-gray-600">支持得物、小红书等主流种草平台，关键词或图片搜索</p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <div className="w-12 h-12 bg-[#FF7D00]/10 rounded-xl flex items-center justify-center mb-4">
              <Database className="w-6 h-6 text-[#FF7D00]" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">智能去重</h3>
            <p className="text-gray-600">自动清洗数据，去除重复内容，保证数据质量</p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
            <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center mb-4">
              <BarChart3 className="w-6 h-6 text-green-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">综合排序</h3>
            <p className="text-gray-600">点赞70% + 评论30%权重，智能计算综合评分</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-[#165DFF]" />
              数据分析展示
            </h2>
            <button
              onClick={() => setCurrentPage('search')}
              className="flex items-center gap-2 bg-gradient-to-r from-[#165DFF] to-[#FF7D00] text-white px-6 py-3 rounded-xl font-medium hover:shadow-lg transition-all"
            >
              开始使用
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {chartData && (
              <div className="bg-gray-50 rounded-xl p-6">
                <h3 className="text-lg font-bold text-gray-800 mb-4">TOP 3 产品对比</h3>
                <div className="h-80">
                  <Radar 
                    data={chartData} 
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        r: {
                          beginAtZero: true,
                          max: 100,
                        },
                      },
                    }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-4">
              <h3 className="text-lg font-bold text-gray-800">数据统计</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gradient-to-br from-[#165DFF] to-[#165DFF]/80 rounded-xl p-6 text-white">
                  <div className="text-3xl font-bold mb-1">{demoData.length}</div>
                  <div className="text-white/80">采集内容</div>
                </div>
                <div className="bg-gradient-to-br from-[#FF7D00] to-[#FF7D00]/80 rounded-xl p-6 text-white">
                  <div className="text-3xl font-bold mb-1">2</div>
                  <div className="text-white/80">平台覆盖</div>
                </div>
                <div className="bg-gradient-to-br from-green-500 to-green-500/80 rounded-xl p-6 text-white">
                  <div className="text-3xl font-bold mb-1">
                    {demoData.length > 0 ? Math.round(demoData.reduce((sum, p) => sum + p.likes, 0) / demoData.length) : 0}
                  </div>
                  <div className="text-white/80">平均点赞</div>
                </div>
                <div className="bg-gradient-to-br from-purple-500 to-purple-500/80 rounded-xl p-6 text-white">
                  <div className="text-3xl font-bold mb-1">
                    {demoData.length > 0 ? Math.round(demoData.reduce((sum, p) => sum + p.comments, 0) / demoData.length) : 0}
                  </div>
                  <div className="text-white/80">平均评论</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-6">采集结果展示（按综合评分从低到高）</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {demoData.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onClick={() => setSelectedProduct(product)}
              />
            ))}
          </div>
        </div>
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
