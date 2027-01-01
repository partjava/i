'use client';

import { watchSession } from '@shared/lib/auth-client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Navbar from './Navbar';
import mobileStyles from './MobileLayout.module.css';
import chromeTheme from './ChromeTheme.module.css';
import Sidebar, { SidebarProvider, SidebarSpacer } from './Sidebar';
import BottomNavigation from './BottomNavigation';
import MobileGestureHandler from './MobileGestureHandler';
import NextAuthSessionProvider from '../providers/SessionProvider';
import { UserProvider } from '../providers/UserProvider';
import PWAProvider from './PWAProvider';
import DevTools from './DevTools';
import AiChat from './AiChat';
import CommandPalette from './CommandPalette';
import FetchInterceptor from './FetchInterceptor';
import HomeIntroSplashHost from './HomeIntroSplashHost';
import { StudyContentPageProvider } from './StudyContentPageContext';
import MansionWorldHost from './MansionWorldHost';
import VisitorBeacon from './VisitorBeacon';

interface RootLayoutClientProps {
  children: React.ReactNode;
}

export default function RootLayoutClient({ children }: RootLayoutClientProps) {
  const [identityVersion, setIdentityVersion] = useState(0);
  useEffect(() => watchSession(() => setIdentityVersion(version => version + 1)), []);
  const [ambientFlow, setAmbientFlow] = useState(true);
  const [worldMounted, setWorldMounted] = useState(false);
  const pathname = usePathname() || '/';
  const router = useRouter();
  const isWorldFullscreen = pathname === '/world';

  useEffect(() => {
    if (isWorldFullscreen) {
      setWorldMounted(true);
      return;
    }
    if (pathname === '/') {
      try {
        const host = window.location.hostname;
        const isChallengeDomain = host === 'pyigpt.com' || host === 'www.pyigpt.com';
        const params = new URLSearchParams(window.location.search);
        const bypass = params.get('classic') === '1' || params.get('intro') === '1';
        if (!isChallengeDomain && !bypass && localStorage.getItem('hewei_default_world_home') === 'true') {
          setWorldMounted(true);
          router.replace('/world');
        }
      } catch {}
    }
  }, [isWorldFullscreen, pathname, router]);
  const isReadingFocusPage =
    (pathname.startsWith('/study/') &&
      pathname !== '/study/library' &&
      !pathname.startsWith('/study/manage')) ||
    pathname.startsWith('/notes/');
  const ambientScene = isReadingFocusPage ? 'focus' : 'showcase';

  // 初始化主题 - 只在客户端执行
  useEffect(() => {
    // 全局快捷键：Ctrl+K / Cmd+K 零延迟唤起全栈命令面板
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('open-command-palette'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    
    // 应用全站字号设置
    const applyFontSizeSetting = (size: string | null) => {
      const root = document.documentElement;
      if (size === 'small') {
        root.style.fontSize = '14px';
      } else if (size === 'large') {
        root.style.fontSize = '18px';
      } else {
        root.style.fontSize = '16px';
      }
    };
    applyFontSizeSetting(localStorage.getItem('fontSize'));
    setAmbientFlow(localStorage.getItem('ambientFlow') !== 'false');

    // 从 localStorage 读取主题设置
    const savedTheme = localStorage.getItem('theme');
    
    if (savedTheme === 'dark') {
      document.body.classList.add('dark');
    } else if (savedTheme === 'light') {
      document.body.classList.remove('dark');
    } else {
      // 如果没有保存的主题，使用系统偏好
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (prefersDark) {
        document.body.classList.add('dark');
        localStorage.setItem('theme', 'dark');
      } else {
        localStorage.setItem('theme', 'light');
      }
    }

    // 监听设置页实时变更广播与跨标签页 storage 同步
    const handleSettingsChange = (event: Event) => {
      const detail = (event as CustomEvent<Record<string, unknown>>).detail || {};
      if (detail.theme === 'dark') {
        document.body.classList.add('dark');
      } else if (detail.theme === 'light') {
        document.body.classList.remove('dark');
      }
      if (typeof detail.fontSize === 'string') {
        applyFontSizeSetting(detail.fontSize);
      }
      if (typeof detail.ambientFlow === 'boolean') {
        setAmbientFlow(detail.ambientFlow);
      }
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === 'theme') {
        if (event.newValue === 'dark') document.body.classList.add('dark');
        else document.body.classList.remove('dark');
      } else if (event.key === 'fontSize') {
        applyFontSizeSetting(event.newValue);
      } else if (event.key === 'ambientFlow') {
        setAmbientFlow(event.newValue !== 'false');
      }
    };

    window.addEventListener('partjava-settings-change', handleSettingsChange);
    window.addEventListener('storage', handleStorageChange);
    
    // 监听系统主题变化
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      // 只有在用户没有手动设置主题时才跟随系统
      const savedTheme = localStorage.getItem('theme');
      if (!savedTheme) {
        if (e.matches) {
          document.body.classList.add('dark');
        } else {
          document.body.classList.remove('dark');
        }
      }
    };
    
    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('partjava-settings-change', handleSettingsChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  return (
    <NextAuthSessionProvider>
      <StudyContentPageProvider>
        <FetchInterceptor />
        <UserProvider key={identityVersion}>
          <PWAProvider />
          <VisitorBeacon />
          <DevTools />
          <SidebarProvider>
            <MobileGestureHandler disabled={isWorldFullscreen}>
              <div data-theme-shell className={`${chromeTheme.shell} ${mobileStyles.layout} relative flex flex-col h-screen bg-surface-page overflow-hidden`}>
                {/* 禾硙晴空青岚 + 粉橙极光流光背景层（8层：2极光缎带 + 6独立光球，阅读页自动降噪） */}
                <div
                  data-ambient-light
                  data-ambient-scene={ambientScene}
                  data-chat-surface={pathname === '/tools/ai-assistant' ? 'true' : undefined}
                  data-ambient-enabled={ambientFlow ? 'true' : 'false'}
                  className={chromeTheme.ambientLayer}
                  aria-hidden="true"
                >
                  <div className={`${chromeTheme.ambientOrb} ${chromeTheme.ribbonSky}`} />
                  <div className={`${chromeTheme.ambientOrb} ${chromeTheme.ribbonMint}`} />
                  <div className={`${chromeTheme.ambientOrb} ${chromeTheme.orbSky}`} />
                  <div className={`${chromeTheme.ambientOrb} ${chromeTheme.orbAzure}`} />
                  <div className={`${chromeTheme.ambientOrb} ${chromeTheme.orbMint}`} />
                  <div className={`${chromeTheme.ambientOrb} ${chromeTheme.orbGold}`} />
                  <div className={`${chromeTheme.ambientOrb} ${chromeTheme.orbPink}`} />
                  <div className={`${chromeTheme.ambientOrb} ${chromeTheme.orbOrange}`} />
                  <div className={chromeTheme.ambientSheen} />
                </div>
                {worldMounted && <MansionWorldHost active={isWorldFullscreen} />}
                {isWorldFullscreen ? (
                  <>
                    <main className="relative flex-1 w-full h-full overflow-hidden">
                      {children}
                    </main>
                    <CommandPalette />
                  </>
                ) : (
                  <>
                    <Navbar />
                    <div className="relative flex flex-1 overflow-hidden">
                      <SidebarSpacer position="left" />
                      <Sidebar />
                      <main className={`${mobileStyles.main} relative flex-1 overflow-auto transition-all duration-300`}>
                        <div className={`${mobileStyles.content} min-h-full pb-16 lg:pb-0`}>
                          {children}
                        </div>
                      </main>
                      <SidebarSpacer position="right" />
                    </div>
                    <AiChat />
                    <CommandPalette />
                    <BottomNavigation />
                    <HomeIntroSplashHost />
                  </>
                )}
              </div>
            </MobileGestureHandler>
          </SidebarProvider>
        </UserProvider>
      </StudyContentPageProvider>
    </NextAuthSessionProvider>
  );
}