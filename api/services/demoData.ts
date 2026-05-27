import { v4 as uuidv4 } from 'uuid';
import type { ProductItem } from '../../shared/types.js';

const brands = ['Nike', 'Adidas', '李宁', '安踏', 'New Balance', 'Converse', 'Vans', 'Under Armour'];
const products = ['运动鞋', '篮球鞋', '跑步鞋', '板鞋', '休闲鞋', '老爹鞋', '帆布鞋', '足球鞋'];
const platforms: Array<'dewu' | 'xiaohongshu'> = ['dewu', 'xiaohongshu'];

const contents = [
  '这双鞋真的太好看了！上脚效果超棒，舒适度满分，强烈推荐给大家～',
  '终于等到了这款，实物比图片还好看，配色很高级，搭配什么衣服都好看！',
  '穿了一个月来评价，质量真的没话说，缓震效果很好，每天跑步都穿它',
  '朋友推荐入手的，确实很不错，性价比很高，已经又买了一双换着穿',
  '这款真的是百搭神器！不管是运动风还是休闲风都能轻松驾驭',
  '开箱测评！细节做工都很到位，包装也很精美，送人自用都很合适',
  '穿上它立刻增高5cm，而且完全不累脚，小个子姐妹必入！',
  '最近的心头好，每天都想穿，脚感很软很舒服，走路久了也不会痛'
];

export function generateDemoData(keyword?: string, count: number = 20): ProductItem[] {
  const items: ProductItem[] = [];
  
  for (let i = 0; i < count; i++) {
    const brand = brands[Math.floor(Math.random() * brands.length)];
    const product = products[Math.floor(Math.random() * products.length)];
    const platform = platforms[Math.floor(Math.random() * platforms.length)];
    
    const likes = Math.floor(Math.random() * 10000) + 100;
    const comments = Math.floor(Math.random() * 1000) + 50;
    const views = Math.floor(Math.random() * 100000) + 1000;
    
    const title = keyword 
      ? `${brand} ${keyword} 真的绝了！` 
      : `${brand} ${product} 种草分享`;
    
    const compositeScore = likes * 0.7 + comments * 0.3;
    
    items.push({
      id: uuidv4(),
      title,
      brand,
      content: contents[Math.floor(Math.random() * contents.length)],
      images: [
        `https://picsum.photos/seed/${uuidv4()}/400/400`,
        `https://picsum.photos/seed/${uuidv4()}/400/400`,
        `https://picsum.photos/seed/${uuidv4()}/400/400`
      ],
      views,
      likes,
      comments,
      url: `https://example.com/${platform}/${uuidv4()}`,
      platform,
      createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      compositeScore
    });
  }
  
  // 按综合评分从低到高排序
  return items.sort((a, b) => a.compositeScore - b.compositeScore);
}

export function getDemoData(): ProductItem[] {
  return generateDemoData('运动鞋', 15);
}
