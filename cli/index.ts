#!/usr/bin/env node

import { Command } from 'commander';
import { generateDemoData } from '../api/services/demoData.js';
import * as fs from 'fs';
import * as path from 'path';

const program = new Command();

program
  .name('grass-scraper')
  .description('电商商品种草文案图片自动化采集与对比工具')
  .version('1.0.0');

program
  .command('search')
  .description('搜索采集种草内容')
  .option('-k, --keyword <keyword>', '搜索关键词')
  .option('-p, --platforms <platforms>', '平台列表，逗号分隔 (dewu,xiaohongshu)', 'xiaohongshu,dewu')
  .option('-l, --limit <limit>', '采集数量限制', '50')
  .option('-o, --output <output>', '输出文件路径')
  .action(async (options) => {
    console.log('🚀 开始采集种草内容...');
    console.log(`关键词: ${options.keyword || '随机'}`);
    console.log(`平台: ${options.platforms}`);
    console.log(`数量限制: ${options.limit}`);

    const platforms = options.platforms.split(',');
    const limit = parseInt(options.limit);

    const data = generateDemoData(options.keyword, limit);
    
    console.log(`✅ 成功采集 ${data.length} 条内容`);
    console.log('\n📊 数据统计:');
    console.log(`   总点赞数: ${data.reduce((sum, item) => sum + item.likes, 0)}`);
    console.log(`   总评论数: ${data.reduce((sum, item) => sum + item.comments, 0)}`);
    console.log(`   总浏览数: ${data.reduce((sum, item) => sum + item.views, 0)}`);

    if (options.output) {
      const outputPath = path.resolve(options.output);
      fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
      console.log(`\n💾 数据已保存到: ${outputPath}`);
    } else {
      console.log('\n📋 采集结果 (按综合评分从低到高排序):');
      data.forEach((item, index) => {
        console.log(`\n${index + 1}. [${item.platform === 'dewu' ? '得物' : '小红书'}] ${item.brand} - ${item.title}`);
        console.log(`   综合评分: ${Math.round(item.compositeScore)} | 点赞: ${item.likes} | 评论: ${item.comments} | 浏览: ${item.views}`);
        console.log(`   文案: ${item.content.substring(0, 50)}...`);
      });
    }
  });

program
  .command('demo')
  .description('生成演示数据')
  .option('-o, --output <output>', '输出文件路径')
  .action(async (options) => {
    console.log('🎯 生成演示数据...');
    const data = generateDemoData('运动鞋', 15);
    console.log(`✅ 生成 ${data.length} 条演示数据`);

    if (options.output) {
      const outputPath = path.resolve(options.output);
      fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
      console.log(`💾 数据已保存到: ${outputPath}`);
    } else {
      console.log('\n📋 演示数据:');
      data.forEach((item, index) => {
        console.log(`${index + 1}. ${item.brand} - ${item.title} (评分: ${Math.round(item.compositeScore)})`);
      });
    }
  });

program.parse();
