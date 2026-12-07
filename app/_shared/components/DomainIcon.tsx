import React from 'react';
import {
  ArrowUpDown,
  Bot,
  BrainCircuit,
  Code2,
  Cpu,
  GitBranch,
  Layers,
  Network,
  Search,
  ShieldCheck,
  Sigma,
  Sparkles,
} from 'lucide-react';

interface DomainIconProps {
  domainKey: string;
  className?: string;
}

/**
 * 统一将领域 ID / 中文领域名 / 学习路线 ID 映射为 crisp lucide-react 矢量图标，
 * 避免跨系统 Emoji 渲染风格割裂。
 */
export function DomainIcon({ domainKey, className = 'w-4 h-4' }: DomainIconProps) {
  const key = domainKey.toLowerCase();

  if (key === 'ai' || key === '人工智能' || key.includes('ai-algo') || key.includes('ml')) {
    return <BrainCircuit className={className} aria-hidden="true" />;
  }
  if (key === 'systems' || key === '计算机' || key === '计算机系统') {
    return <Cpu className={className} aria-hidden="true" />;
  }
  if (key === 'distributed' || key === '软件工程' || key === '分布式架构') {
    return <Network className={className} aria-hidden="true" />;
  }
  if (key === 'security' || key === '网络安全' || key === '密码与安全') {
    return <ShieldCheck className={className} aria-hidden="true" />;
  }
  if (key.includes('agent')) {
    return <Bot className={className} aria-hidden="true" />;
  }
  if (key.includes('java')) {
    return <Code2 className={className} aria-hidden="true" />;
  }
  return <Layers className={className} aria-hidden="true" />;
}

interface AlgorithmCategoryIconProps {
  category?: string;
  className?: string;
}

/**
 * 将 3D 算法演示分类映射为统一的矢量图标。
 */
export function AlgorithmCategoryIcon({
  category = '',
  className = 'w-4 h-4',
}: AlgorithmCategoryIconProps) {
  switch (category) {
    case '排序算法':
      return <ArrowUpDown className={className} aria-hidden="true" />;
    case '查找算法':
      return <Search className={className} aria-hidden="true" />;
    case '数据结构':
      return <GitBranch className={className} aria-hidden="true" />;
    case '数学可视化':
      return <Sigma className={className} aria-hidden="true" />;
    case '机器学习':
      return <BrainCircuit className={className} aria-hidden="true" />;
    case '大模型与 Agent':
      return <Bot className={className} aria-hidden="true" />;
    case '系统与并发':
      return <Network className={className} aria-hidden="true" />;
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}
