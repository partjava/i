'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function OfflinePage() {
  const [isOnline, setIsOnline] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // 网络恢复时自动跳转回主页
      setTimeout(() => {
        router.push('/');
      }, 1000);
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // 初始检查网络状态
    setIsOnline(navigator.onLine);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [router]);

  return (
    <div className="min-h-[calc(100vh-70px)] bg-transparent flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white/85 dark:bg-[#151921]/85 backdrop-blur-md border border-line-subtle rounded-xl shadow-lg p-8 text-center">
          {/* 离线图标 */}
          <div className="w-24 h-24 mx-auto mb-6 bg-surface-muted rounded-full flex items-center justify-center">
            <svg className="w-12 h-12 text-content-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-12.728 12.728m0 0L5.636 18.364m12.728-12.728L18.364 18.364M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" />
            </svg>
          </div>

          <h1 className="text-2xl font-bold text-content-primary mb-4">
            网络连接中断
          </h1>
          
          <p className="text-content-secondary mb-6">
            看起来您的网络连接有问题。不过别担心，您仍然可以查看已缓存的内容！
          </p>

          {/* 网络状态指示 */}
          <div className="mb-6">
            <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
              isOnline ? 'bg-green-100 text-green-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-red-100 text-red-800 dark:bg-rose-950/60 dark:text-rose-300'
            }`}>
              <div className={`w-2 h-2 rounded-full mr-2 ${
                isOnline ? 'bg-green-500' : 'bg-red-500'
              }`}></div>
              {isOnline ? '网络已连接' : '网络未连接'}
            </div>
          </div>

          {/* 可用功能 */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-content-primary mb-4">
              离线可用功能
            </h3>
            <div className="space-y-3 text-left">
              <div className="flex items-center">
                <svg className="w-5 h-5 text-green-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-content-secondary">查看已缓存的笔记</span>
              </div>
              <div className="flex items-center">
                <svg className="w-5 h-5 text-green-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-content-secondary">阅读离线学习材料</span>
              </div>
              <div className="flex items-center">
                <svg className="w-5 h-5 text-green-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-content-secondary">编写笔记（稍后同步）</span>
              </div>
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="space-y-3">
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              重新连接
            </button>
            
            <button
              onClick={() => router.push('/notes')}
              className="w-full bg-surface-muted text-content-secondary py-3 px-4 rounded-lg font-medium hover:bg-brand-soft hover:text-content-primary transition-colors"
            >
              查看缓存笔记
            </button>
          </div>

          {/* 提示信息 */}
          <div className="mt-6 p-4 bg-blue-50 dark:bg-sky-950/40 rounded-lg">
            <p className="text-sm text-blue-800 dark:text-sky-200">
              💡 提示：您在离线时创建的内容会在网络恢复后自动同步
            </p>
          </div>
        </div>
      </div>
    </div>
  );
} 