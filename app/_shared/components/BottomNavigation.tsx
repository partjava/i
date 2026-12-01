'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@shared/hooks/useAuth';
import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import {
  HomeOutlined,
  BookOutlined,
  EditOutlined,
  CodeOutlined,
  UserOutlined,
  SearchOutlined,
  AppstoreOutlined,
  CloseOutlined,
  ReadOutlined,
  BranchesOutlined,
  RocketOutlined
} from '@ant-design/icons';
import { Badge, Drawer } from 'antd';

const AI3DRobot = dynamic(() => import('./AI3DRobot'), { ssr: false });

interface NavItem {
  key: string;
  icon: React.ReactNode;
  label: string;
  href: string;
  requireAuth?: boolean;
  badge?: number;
  primary?: boolean;
}

export default function BottomNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const [showRobot, setShowRobot] = useState(false);
  const [isPyiGpt, setIsPyiGpt] = useState(false);
  const [introActive, setIntroActive] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsPyiGpt(window.location.hostname.includes('pyigpt.com'));
      setIntroActive(document.documentElement.hasAttribute('data-hewei-intro-active'));
    }
    const onIntroVisibility = (event: Event) => setIntroActive(Boolean((event as CustomEvent<boolean>).detail));
    window.addEventListener('hewei-intro-visibility', onIntroVisibility);
    return () => window.removeEventListener('hewei-intro-visibility', onIntroVisibility);
  }, []);

  // 主要导航项（显示在底部栏）
  const primaryNavItems: NavItem[] = [
    {
      key: 'home',
      icon: <HomeOutlined />,
      label: '首页',
      href: isPyiGpt ? '/home' : '/',
      primary: true,
    },
    {
      key: 'study',
      icon: <BookOutlined />,
      label: '学习',
      href: '/study',
      primary: true,
    },
    {
      key: 'notes',
      icon: <EditOutlined />,
      label: '笔记',
      href: '/notes',
      requireAuth: true,
      primary: true,
    },
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: session ? '我的' : '数据',
      href: '/profile',
      primary: true,
    },
  ];

  // 更多导航项（在抽屉中显示）
  const moreNavItems: NavItem[] = [
    {
      key: 'library',
      icon: <ReadOutlined />,
      label: '我的书架',
      href: '/study/library',
    },
    {
      key: 'knowledge-graph',
      icon: <BranchesOutlined />,
      label: '知识图谱',
      href: '/knowledge-graph',
    },
    {
      key: 'game',
      icon: <RocketOutlined />,
      label: '极客小游戏',
      href: '/tools/game',
    },
    {
      key: 'search',
      icon: <SearchOutlined />,
      label: '全局搜索',
      href: '/tools/search',
    },
    {
      key: 'code',
      icon: <CodeOutlined />,
      label: '代码编辑器',
      href: '/code/editor',
    },
    {
      key: 'challenges',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      label: '编程挑战',
      href: '/challenges',
    },
  ];

  const handleNavClick = (item: NavItem) => {
    // 添加触摸反馈
    if (navigator.vibrate) {
      navigator.vibrate(10);
    }

    setMoreOpen(false);
    router.push(item.href);
  };

  const isActive = (href: string) => {
    if (href === '/' || href === '/home') {
      return isPyiGpt ? pathname === '/home' : (pathname === '/' || pathname === '/home');
    }
    return pathname.startsWith(href);
  };

  if (introActive) {
    return showRobot ? <AI3DRobot onClose={() => setShowRobot(false)} /> : null;
  }

  return (
    <>
      {/* 底部导航栏 */}
      <div className="fixed bottom-0 left-0 right-0 bg-surface-raised border-t border-line-subtle z-50 lg:hidden shadow-lg">
        <div className="flex items-center justify-around px-1 py-2 pb-safe">
          {primaryNavItems.map((item) => {
            const active = isActive(item.href);

            return (
              <button
                key={item.key}
                onClick={() => handleNavClick(item)}
                className={`
                  flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-200
                  ${active
                    ? 'text-brand-primary bg-brand-soft scale-105'
                    : 'text-content-secondary hover:text-content-primary hover:bg-control-fill-hover active:bg-surface-muted active:scale-95'
                  }
                  min-w-0 flex-1 relative touch-manipulation
                `}
                style={{ minHeight: '60px', minWidth: '60px' }}
              >
                <div className="relative">
                  {item.badge ? (
                    <Badge count={item.badge} size="small" offset={[4, -4]}>
                      <div className={`text-xl ${active ? 'scale-110' : ''} transition-transform`}>
                        {item.icon}
                      </div>
                    </Badge>
                  ) : (
                    <div className={`text-xl ${active ? 'scale-110' : ''} transition-transform`}>
                      {item.icon}
                    </div>
                  )}
                </div>
                <span className={`text-xs mt-1 font-medium ${active ? 'text-brand-primary' : 'text-content-secondary'}`}>
                  {item.label}
                </span>

                {/* 活动指示器 */}
                {active && (
                  <div className="absolute top-1 left-1/2 transform -translate-x-1/2 w-8 h-1 bg-brand-primary rounded-full"></div>
                )}
              </button>
            );
          })}

          {/* 禾硙 AI 按钮 - 居中轻拱起（不遮挡上方页面输入区与工具栏） */}
          <div className="relative flex flex-col items-center justify-center shrink-0" style={{ minWidth: '58px' }}>
            <button
              onClick={() => {
                if (navigator.vibrate) navigator.vibrate(10);
                setShowRobot(true);
              }}
              className="flex flex-col items-center justify-center -mt-3 touch-manipulation"
            >
              <div
                className="w-11 h-11 rounded-full bg-gradient-to-br from-brand-primary to-content-link flex items-center justify-center shadow-lg border-2 border-surface-raised"
                style={{ boxShadow: '0 4px 14px rgba(27,59,111,0.35)' }}
              >
                <span className="text-xl">🤖</span>
              </div>
              <span className="text-[11px] mt-0.5 font-medium text-brand-primary">禾硙</span>
            </button>
          </div>

          {/* 更多按钮 */}
          <button
            onClick={() => {
              if (navigator.vibrate) navigator.vibrate(10);
              setMoreOpen(true);
            }}
            className="flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-200 text-content-secondary hover:text-content-primary hover:bg-control-fill-hover active:bg-surface-muted active:scale-95 min-w-0 flex-1 touch-manipulation"
            style={{ minHeight: '60px', minWidth: '60px' }}
          >
            <div className="text-xl">
              <AppstoreOutlined />
            </div>
            <span className="text-xs mt-1 font-medium text-content-secondary">
              更多
            </span>
          </button>
        </div>
      </div>

      {/* 更多功能抽屉 */}
      <Drawer
        title={
          <div className="flex items-center justify-between">
            <span className="text-lg font-semibold">更多功能</span>
            <button
              onClick={() => setMoreOpen(false)}
              className="btn btn-ghost btn-icon transition-colors"
            >
              <CloseOutlined />
            </button>
          </div>
        }
        placement="bottom"
        onClose={() => setMoreOpen(false)}
        open={moreOpen}
        height="auto"
        closable={false}
        className="mobile-drawer"
        styles={{
          header: { background: 'var(--surface-raised)', color: 'var(--content-primary)', borderColor: 'var(--line-subtle)' },
          body: { padding: '16px', background: 'var(--surface-raised)', color: 'var(--content-primary)' }
        }}
      >
        <div className="grid grid-cols-3 gap-3 pb-4">
          {moreNavItems.map((item) => {
            const active = isActive(item.href);

            return (
              <button
                key={item.key}
                onClick={() => handleNavClick(item)}
                className={`
                  flex flex-col items-center justify-center p-4 rounded-2xl transition-all duration-200
                  ${active
                    ? 'text-brand-primary bg-brand-soft shadow-md'
                    : 'text-content-secondary bg-surface-muted hover:bg-control-fill-hover active:bg-surface-muted active:scale-95'
                  }
                  touch-manipulation
                `}
                style={{ minHeight: '90px' }}
              >
                <div className={`text-2xl mb-2 ${active ? 'scale-110' : ''} transition-transform`}>
                  {item.icon}
                </div>
                <span className={`text-xs font-medium text-center ${active ? 'text-brand-primary' : 'text-content-secondary'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* 快捷操作 */}
        <div className="mt-4 pt-4 border-t border-line-subtle">
          <div className="text-sm font-semibold text-content-muted mb-3">快捷操作</div>
          <div className="space-y-2">
            <button
              onClick={() => {
                setMoreOpen(false);
                router.push('/notes/new');
              }}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-brand-primary text-content-inverse hover:bg-brand-hover active:scale-98 transition-all touch-manipulation"
            >
              <span className="font-medium">创建新笔记</span>
              <EditOutlined className="text-lg" />
            </button>

            {session && (
              <button
                onClick={() => {
                  setMoreOpen(false);
                  router.push('/profile');
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-surface-muted text-content-primary hover:bg-control-fill-hover active:scale-98 transition-all touch-manipulation"
              >
                <span className="font-medium">查看学习统计</span>
                <UserOutlined className="text-lg" />
              </button>
            )}
          </div>
        </div>
      </Drawer>

      {/* 禾硙 AI 机器人弹窗 */}
      {showRobot && <AI3DRobot onClose={() => setShowRobot(false)} />}

      <style jsx global>{`
        .pb-safe {
          padding-bottom: env(safe-area-inset-bottom);
        }

        .mobile-drawer .ant-drawer-content { background: var(--surface-raised); color: var(--content-primary); }

        .mobile-drawer .ant-drawer-body {
          padding-bottom: calc(16px + env(safe-area-inset-bottom));
        }

        .touch-manipulation {
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        .active\\:scale-95:active {
          transform: scale(0.95);
        }

        .active\\:scale-98:active {
          transform: scale(0.98);
        }
      `}</style>
    </>
  );
}
