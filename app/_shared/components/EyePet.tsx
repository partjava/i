'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface EyePetProps {
  /** 当前聚焦的表单字段：账号/邮箱、密码、或无 */
  focusField?: 'none' | 'account' | 'password' | 'confirm';
  /** 是否开启了明文显示密码（开启时猫咪悄悄挪开一只白手套偷看） */
  showPassword?: boolean;
  /** 是否处于报错状态 */
  hasError?: boolean;
  /** 是否处于成功/欢呼状态 */
  isSuccess?: boolean;
  /** 当前账号输入长度（用于让视线随打字进度轻微横向移动） */
  inputLength?: number;
  /** 自定义气泡文案 */
  customBubble?: string;
  /** 紧凑模式（用于手机端挂件） */
  compact?: boolean;
}

/**
 * 禾硙（Unolgy）高清矢量二头身奶牛猫互动组件
 * 零 SVG 噪点滤镜（平滑高精度贝塞尔曲线 + 琉璃琥珀金瞳 + 鎏金项圈小铃铛 + 呼吸微动 + 捂眼偷看交互）
 */
export default function EyePet({
  focusField = 'none',
  showPassword = false,
  hasError = false,
  isSuccess = false,
  inputLength = 0,
  customBubble,
  compact = false,
}: EyePetProps) {
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);
  const [bounce, setBounce] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [center, setCenter] = useState({ x: 0, y: 0 });

  const isCoveringEyes = focusField === 'password' || focusField === 'confirm';
  const isPeeking = isCoveringEyes && showPassword;

  // 鼠标全局追踪
  useEffect(() => {
    const onMove = (e: MouseEvent) => setMouse({ x: e.clientX, y: e.clientY });
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  // 更新组件屏幕中心坐标
  useEffect(() => {
    const update = () => {
      if (containerRef.current) {
        const r = containerRef.current.getBoundingClientRect();
        setCenter({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update);
    };
  }, []);

  // 随机自然眨眼
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let innerTimer: ReturnType<typeof setTimeout>;
    const blinkLoop = () => {
      const delay = 2600 + Math.random() * 2800;
      timer = setTimeout(() => {
        setBlink(true);
        innerTimer = setTimeout(() => setBlink(false), 140);
        blinkLoop();
      }, delay);
    };
    blinkLoop();
    return () => {
      clearTimeout(timer);
      clearTimeout(innerTimer);
    };
  }, []);

  // 计算琥珀虹膜与大瞳孔在眼眶内的平滑位移
  let irisX = 0;
  let irisY = 0;
  if (focusField === 'account') {
    const progress = Math.min(inputLength, 22) / 22;
    irisX = 2.4 + progress * 3.8;
    irisY = 1.6;
  } else if (center.x || center.y) {
    const dx = mouse.x - center.x;
    const dy = mouse.y - center.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const maxMove = 5.0;
    const move = (Math.min(dist, 240) / 240) * maxMove;
    irisX = (dx / dist) * move;
    irisY = (dy / dist) * move;
  }

  // 圆脑袋随视线轻微歪头
  const headTilt = isCoveringEyes
    ? isPeeking
      ? -3.5
      : 0
    : hasError
    ? -6.5
    : Math.max(-5, Math.min(5, irisX * 0.72));

  // 互动气泡文案
  const bubbleText =
    customBubble ||
    (hasError
      ? '哎呀，填写的信息好像有点小问题喵~'
      : isSuccess
      ? '太棒啦！欢迎来到禾硙 Unolgy 喵 ✨'
      : isPeeking
      ? '偷偷露只眼帮你检查密码有没有输错 🫣'
      : isCoveringEyes
      ? '非礼勿视！禾硙绝不偷看你的密码喵 🙈'
      : focusField === 'account'
      ? '正在认真核对你的账号信息喵~ ✍️'
      : '嗨！我是禾硙 Unolgy，动动鼠标看我大眼睛喵~');

  const scale = compact ? 0.56 : 1;

  return (
    <div
      ref={containerRef}
      onClick={() => {
        setBounce(true);
        setTimeout(() => setBounce(false), 620);
      }}
      className="relative inline-flex flex-col items-center select-none cursor-pointer group"
      style={{
        transform: `scale(${scale})`,
        transformOrigin: compact ? 'top right' : 'center center',
      }}
      title="点击摸摸禾硙的圆脑袋喵~"
    >
      {/* 顶部互动对话气泡 */}
      {!compact && (
        <div
          className={`mb-2 px-3.5 py-1.5 rounded-2xl text-xs font-medium shadow-sm border backdrop-blur-md transition-all duration-300 flex items-center gap-1.5 ${
            hasError
              ? 'bg-rose-50/95 border-rose-200 text-rose-700 dark:bg-rose-950/80 dark:border-rose-500/40 dark:text-rose-200'
              : isCoveringEyes
              ? 'bg-indigo-50/95 border-indigo-200 text-indigo-700 dark:bg-indigo-950/80 dark:border-indigo-500/40 dark:text-indigo-200'
              : 'bg-white/95 border-slate-200/90 text-slate-700 dark:bg-[#151921]/95 dark:border-[#D4AD72]/40 dark:text-[#F2EDE4]'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#D4AD72] animate-pulse shrink-0" />
          <span>{bubbleText}</span>
        </div>
      )}

      {/* 二头身奶牛猫「禾硙」高清 Studio 级矢量画布 */}
      <div
        className="relative transition-transform duration-300"
        style={{
          transform: bounce ? 'translateY(-11px) scale(1.03)' : 'translateY(0)',
          filter: 'drop-shadow(0 14px 24px rgba(15, 29, 51, 0.18))',
        }}
      >
        <svg
          width="180"
          height="190"
          viewBox="0 0 200 212"
          className="overflow-visible"
          aria-hidden="true"
        >
          <defs>
            {/* 丝绒玄黑皮毛渐变（立体光泽质感） */}
            <radialGradient id="hejuBlackCoat" cx="44%" cy="28%" r="68%">
              <stop offset="0%" stopColor="#343B4D" />
              <stop offset="46%" stopColor="#191D27" />
              <stop offset="100%" stopColor="#0C0E14" />
            </radialGradient>

            {/* 顶部高光月牙光泽 */}
            <linearGradient id="hejuCrownSheen" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.16)" />
              <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
            </linearGradient>

            {/* 奶霜白面具与胸围兜 */}
            <radialGradient id="hejuPearlWhite" cx="50%" cy="35%" r="64%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="70%" stopColor="#F5F7FA" />
              <stop offset="94%" stopColor="#E4E8F0" />
              <stop offset="100%" stopColor="#D1D7E4" />
            </radialGradient>

            {/* 粉嫩耳窝渐变 */}
            <linearGradient id="hejuEarPink" x1="15%" y1="0%" x2="40%" y2="100%">
              <stop offset="0%" stopColor="#FF9BB8" />
              <stop offset="55%" stopColor="#EB6287" />
              <stop offset="100%" stopColor="#A63455" />
            </linearGradient>

            {/* 腮红柔光 */}
            <radialGradient id="hejuBlush" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(255, 130, 162, 0.42)" />
              <stop offset="100%" stopColor="rgba(255, 130, 162, 0)" />
            </radialGradient>

            {/* 鎏金铃铛渐变 */}
            <radialGradient id="hejuGoldBell" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFF0B8" />
              <stop offset="45%" stopColor="#D4AD72" />
              <stop offset="100%" stopColor="#8F672B" />
            </radialGradient>

            {/* 桃粉鼻头 */}
            <radialGradient id="hejuNoseGrad" cx="38%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FFB0C8" />
              <stop offset="55%" stopColor="#EE658A" />
              <stop offset="100%" stopColor="#C43C61" />
            </radialGradient>

            {/* 金琥珀琉璃虹膜渐变 */}
            <radialGradient id="hejuAmberIris" cx="50%" cy="52%" r="50%">
              <stop offset="48%" stopColor="#B85D0B" />
              <stop offset="74%" stopColor="#F3A62E" />
              <stop offset="91%" stopColor="#FFE082" />
              <stop offset="100%" stopColor="#6D3604" />
            </radialGradient>

            {/* 浓醇咖啡黑大瞳孔 */}
            <radialGradient id="hejuPupilGrad" cx="50%" cy="40%" r="58%">
              <stop offset="0%" stopColor="#0E0806" />
              <stop offset="80%" stopColor="#1B100B" />
              <stop offset="100%" stopColor="#3B2114" />
            </radialGradient>

            <clipPath id="hejuLeftEyeClip">
              <ellipse cx="68" cy="85" rx="17.2" ry="15.8" transform="rotate(-3.5 68 85)" />
            </clipPath>
            <clipPath id="hejuRightEyeClip">
              <ellipse cx="132" cy="85" rx="17.2" ry="15.8" transform="rotate(3.5 132 85)" />
            </clipPath>
          </defs>

          {/* 地面柔和阴影 */}
          <ellipse cx="100" cy="198" rx="52" ry="7.5" fill="rgba(15, 29, 51, 0.13)" />

          {/* ================= 1. 身体、尾巴与项圈层 ================= */}
          <g
            style={{
              transformOrigin: '100px 188px',
              animation: 'hejuBreathe 3.4s ease-in-out infinite',
            }}
          >
            {/* 小短尾（带白色尾尖萌点） */}
            <g
              style={{
                transformOrigin: '134px 175px',
                animation: 'hejuTailWag 3.2s ease-in-out infinite',
              }}
            >
              <path
                d="M 133 177 C 152 178, 166 168, 162 155 C 159 146, 146 149, 136 161 Z"
                fill="url(#hejuBlackCoat)"
              />
              <path
                d="M 157 151 C 161 151, 163 155, 160 160 C 156 162, 152 156, 157 151 Z"
                fill="url(#hejuPearlWhite)"
                opacity="0.92"
              />
            </g>

            {/* 圆润小身体 */}
            <path
              d="M 62 128 C 52 150, 52 178, 59 192 Q 100 196 141 192 C 148 178, 148 150, 138 128 Z"
              fill="url(#hejuBlackCoat)"
            />

            {/* 胸前心形珍珠白围兜 */}
            <path
              d="M 72 132 Q 100 140 128 132 C 127 153, 114 172, 100 180 C 86 172, 73 153, 72 132 Z"
              fill="url(#hejuPearlWhite)"
            />

            {/* 两侧微露白后爪尖 */}
            <ellipse cx="63" cy="190" rx="8.5" ry="5.5" fill="url(#hejuPearlWhite)" />
            <ellipse cx="137" cy="190" rx="8.5" ry="5.5" fill="url(#hejuPearlWhite)" />

            {/* 乖巧坐姿时垂立在胸前的黑色袖管 */}
            {!isCoveringEyes && (
              <g>
                <path d="M 65 148 C 63 162, 63 176, 65 186 L 92 186 C 92 172, 91 160, 90 153 Z" fill="url(#hejuBlackCoat)" />
                <path d="M 110 153 C 109 160, 108 172, 108 186 L 135 186 C 137 176, 137 162, 135 148 Z" fill="url(#hejuBlackCoat)" />
              </g>
            )}

            {/* 禾硙深海蓝 × 鎏金项圈与金铃铛 */}
            <path
              d="M 67 128 Q 100 141 133 128 Q 134 134 131 137 Q 100 149 69 137 Q 66 134 67 128 Z"
              fill="#1B3B6F"
              stroke="#D4AD72"
              strokeWidth="1.3"
            />
            <g transform="translate(100, 144)">
              <circle cx="0" cy="0" r="6.8" fill="url(#hejuGoldBell)" stroke="#8F672B" strokeWidth="0.9" />
              <circle cx="-2.1" cy="-2.2" r="1.7" fill="rgba(255,255,255,0.85)" />
              <line x1="-4.5" y1="2.4" x2="4.5" y2="2.4" stroke="#6E4B19" strokeWidth="1.2" strokeLinecap="round" />
              <circle cx="0" cy="2.6" r="1.3" fill="#5A3B12" />
            </g>
          </g>

          {/* ================= 2. 头部轮廓、双耳、八字面具与琉璃大眼 ================= */}
          <g
            style={{
              transform: `rotate(${headTilt}deg) translate(${irisX * 0.28}px, ${irisY * 0.2}px)`,
              transformOrigin: '100px 92px',
              transition: 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* 左耳 */}
            <g
              style={{
                transformOrigin: '52px 54px',
                animation: 'hejuEarLeft 6s ease-in-out infinite',
              }}
            >
              <path
                d="M 39 70 C 28 45, 30 20, 41 15 C 51 11, 71 24, 83 41 Z"
                fill="url(#hejuBlackCoat)"
              />
              <path
                d="M 46 58 C 40 41, 41 26, 48 23 C 54 21, 67 31, 73 42 Z"
                fill="url(#hejuEarPink)"
              />
              <path
                d="M 45 55 Q 51 50 56 51 M 67 39 Q 62 43 60 47"
                stroke="#181C26"
                strokeWidth="1.8"
                strokeLinecap="round"
                fill="none"
                opacity="0.7"
              />
            </g>

            {/* 右耳 */}
            <g
              style={{
                transformOrigin: '148px 54px',
                animation: 'hejuEarRight 6.4s ease-in-out infinite',
              }}
            >
              <path
                d="M 161 70 C 172 45, 170 20, 159 15 C 149 11, 129 24, 117 41 Z"
                fill="url(#hejuBlackCoat)"
              />
              <path
                d="M 154 58 C 160 41, 159 26, 152 23 C 146 21, 133 31, 127 42 Z"
                fill="url(#hejuEarPink)"
              />
              <path
                d="M 155 55 Q 149 50 144 51 M 133 39 Q 138 43 140 47"
                stroke="#181C26"
                strokeWidth="1.8"
                strokeLinecap="round"
                fill="none"
                opacity="0.7"
              />
            </g>

            {/* 梨形大包子头轮廓（边缘微雕双颊绒毛弧度，纯净零锯齿） */}
            <path
              d="M 100 31
                 C 133 31, 155 48, 163 75
                 C 168 90, 169 102, 163 113
                 C 155 127, 132 136, 100 136
                 C 68 136, 45 127, 37 113
                 C 31 102, 32 90, 37 75
                 C 45 48, 67 31, 100 31 Z"
              fill="url(#hejuBlackCoat)"
            />

            {/* 头部柔和丝绒光晕 */}
            <ellipse cx="100" cy="49" rx="44" ry="15" fill="url(#hejuCrownSheen)" />

            {/* 经典八字奶霜白面具 */}
            <path
              d="M 100 50
                 C 104 62, 108 77, 117 88
                 C 129 97, 149 102, 159 109
                 C 150 126, 129 136, 100 136
                 C 71 136, 50 126, 41 109
                 C 51 102, 71 97, 83 88
                 C 92 77, 96 62, 100 50 Z"
              fill="url(#hejuPearlWhite)"
            />

            {/* 双颊柔粉腮红 */}
            <ellipse cx="55" cy="103" rx="11" ry="6" fill="url(#hejuBlush)" />
            <ellipse cx="145" cy="103" rx="11" ry="6" fill="url(#hejuBlush)" />

            {/* 下巴立体弧线阴影 */}
            <path
              d="M 65 125 Q 100 136 135 125"
              fill="none"
              stroke="rgba(166, 176, 196, 0.42)"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* ================= 3. 分层金琥珀琉璃大眼 ================= */}
            {isSuccess || bounce ? (
              <g>
                <path d="M 51 87 Q 68 69 85 87" fill="none" stroke="#F5A62E" strokeWidth="5.2" strokeLinecap="round" />
                <path d="M 51 85 Q 68 67 85 85" fill="none" stroke="#160C07" strokeWidth="3.4" strokeLinecap="round" />
                <path d="M 115 87 Q 132 69 149 87" fill="none" stroke="#F5A62E" strokeWidth="5.2" strokeLinecap="round" />
                <path d="M 115 85 Q 132 67 149 85" fill="none" stroke="#160C07" strokeWidth="3.4" strokeLinecap="round" />
              </g>
            ) : (
              <g>
                {/* 左眼 */}
                <g
                  style={{
                    transform: `scaleY(${blink ? 0.06 : 1})`,
                    transformOrigin: '68px 85px',
                    transition: 'transform 0.08s ease',
                  }}
                >
                  <ellipse cx="68" cy="85" rx="18.8" ry="17.2" transform="rotate(-3.5 68 85)" fill="#0B0D12" />
                  <g clipPath="url(#hejuLeftEyeClip)">
                    <rect x="46" y="65" width="44" height="40" fill="#D98A26" />
                    <g
                      style={{
                        transform: `translate(${irisX}px, ${irisY}px)`,
                        transition: 'transform 0.05s linear',
                      }}
                    >
                      <circle cx="68" cy="85" r="16.8" fill="url(#hejuAmberIris)" />
                      <circle cx="68" cy="85" r="12.2" fill="url(#hejuPupilGrad)" />
                      <path
                        d="M 60 92 Q 68 97 76 92"
                        fill="none"
                        stroke="rgba(243, 176, 62, 0.45)"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                      />
                      <ellipse cx="62" cy="78" rx="5" ry="3.2" transform="rotate(-26 62 78)" fill="rgba(255,255,255,0.96)" />
                      <circle cx="74" cy="79.5" r="2" fill="rgba(255,255,255,0.92)" />
                    </g>
                    <path d="M 46 73 Q 68 67 90 75 L 90 65 L 46 65 Z" fill="rgba(10, 12, 18, 0.34)" />
                  </g>
                </g>

                {/* 右眼 */}
                <g
                  style={{
                    transform: `scaleY(${blink ? 0.06 : isPeeking ? 0.72 : 1})`,
                    transformOrigin: '132px 85px',
                    transition: 'transform 0.08s ease',
                  }}
                >
                  <ellipse cx="132" cy="85" rx="18.8" ry="17.2" transform="rotate(3.5 132 85)" fill="#0B0D12" />
                  <g clipPath="url(#hejuRightEyeClip)">
                    <rect x="110" y="65" width="44" height="40" fill="#D98A26" />
                    <g
                      style={{
                        transform: `translate(${irisX}px, ${irisY}px)`,
                        transition: 'transform 0.05s linear',
                      }}
                    >
                      <circle cx="132" cy="85" r="16.8" fill="url(#hejuAmberIris)" />
                      <circle cx="132" cy="85" r="12.2" fill="url(#hejuPupilGrad)" />
                      <path
                        d="M 124 92 Q 132 97 140 92"
                        fill="none"
                        stroke="rgba(243, 176, 62, 0.45)"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                      />
                      <ellipse cx="126" cy="78" rx="5" ry="3.2" transform="rotate(-26 126 78)" fill="rgba(255,255,255,0.96)" />
                      <circle cx="138" cy="79.5" r="2" fill="rgba(255,255,255,0.92)" />
                    </g>
                    <path d="M 110 75 Q 132 67 154 73 L 154 65 L 110 65 Z" fill="rgba(10, 12, 18, 0.34)" />
                  </g>
                </g>
              </g>
            )}

            {/* ================= 4. 花生吻部 + 粉鼻头 + 胡须 ================= */}
            <g>
              <ellipse cx="91" cy="100" rx="10.8" ry="7.8" transform="rotate(-7 91 100)" fill="#FFFFFF" />
              <ellipse cx="109" cy="100" rx="10.8" ry="7.8" transform="rotate(7 109 100)" fill="#FFFFFF" />

              <path
                d="M 83 104 Q 91.5 111 100 102 Q 108.5 111 117 104"
                fill="none"
                stroke="#4B5262"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <line x1="100" y1="96" x2="100" y2="102.5" stroke="#4B5262" strokeWidth="1.8" strokeLinecap="round" />

              {hasError && <ellipse cx="100" cy="107.5" rx="3.6" ry="3" fill="#E05275" />}

              <path
                d="M 94 92.2 C 94 89.2, 106 89.2, 106 92.2 C 106 95, 102.2 98, 100 98.8 C 97.8 98, 94 95, 94 92.2 Z"
                fill="url(#hejuNoseGrad)"
              />
              <ellipse cx="98.4" cy="91.6" rx="2.3" ry="1" fill="rgba(255, 255, 255, 0.72)" />

              <g
                fill="none"
                stroke="rgba(255, 255, 255, 0.9)"
                strokeWidth="1.25"
                strokeLinecap="round"
                style={{ filter: 'drop-shadow(0 1px 1.5px rgba(15,23,42,0.22))' }}
              >
                <path d="M 78 96.5 Q 58 93 43 95" />
                <path d="M 79 100 Q 59 99.5 41 103.5" />
                <path d="M 81 103.5 Q 62 105.5 47 111" />
                <path d="M 122 96.5 Q 142 93 157 95" />
                <path d="M 121 100 Q 141 99.5 159 103.5" />
                <path d="M 119 103.5 Q 138 105.5 153 111" />
              </g>
            </g>
          </g>

          {/* ================= 5. 山竹白手套前爪（支持捂眼与明文偷看） ================= */}
          <g
            style={{
              transform: isCoveringEyes
                ? 'translate(-12px, -96px) rotate(22deg)'
                : 'translate(0px, 0px) rotate(0deg)',
              transformOrigin: '80px 186px',
              transition: 'transform 0.34s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            {isCoveringEyes && (
              <path d="M 55 206 L 65 177 L 92 179 L 86 208 Z" fill="url(#hejuBlackCoat)" />
            )}
            <ellipse cx="80" cy="186" rx="15" ry="10.2" fill="url(#hejuPearlWhite)" stroke="#D5DBE7" strokeWidth="0.8" />
            {isCoveringEyes && (
              <ellipse cx="80" cy="187" rx="4.5" ry="3.2" fill="#F8A5BC" opacity="0.65" />
            )}
            <path
              d="M 73.5 182 Q 72.5 188 73.5 193 M 80 181 Q 80 188 80 194 M 86.5 182 Q 87.5 188 86.5 193"
              fill="none"
              stroke="#C5CCDA"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>

          <g
            style={{
              transform: isCoveringEyes
                ? isPeeking
                  ? 'translate(16px, -64px) rotate(-8deg)'
                  : 'translate(12px, -96px) rotate(-22deg)'
                : 'translate(0px, 0px) rotate(0deg)',
              transformOrigin: '120px 186px',
              transition: 'transform 0.34s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          >
            {isCoveringEyes && (
              <path d="M 114 208 L 108 179 L 135 177 L 145 206 Z" fill="url(#hejuBlackCoat)" />
            )}
            <ellipse cx="120" cy="186" rx="15" ry="10.2" fill="url(#hejuPearlWhite)" stroke="#D5DBE7" strokeWidth="0.8" />
            {isCoveringEyes && (
              <ellipse cx="120" cy="187" rx="4.5" ry="3.2" fill="#F8A5BC" opacity="0.65" />
            )}
            <path
              d="M 113.5 182 Q 112.5 188 113.5 193 M 120 181 Q 120 188 120 194 M 126.5 182 Q 127.5 188 126.5 193"
              fill="none"
              stroke="#C5CCDA"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>

      <style>{`
        @keyframes hejuTailWag {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(10deg); }
        }
        @keyframes hejuBreathe {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(1.018); }
        }
        @keyframes hejuEarLeft {
          0%, 88%, 100% { transform: rotate(0deg); }
          92% { transform: rotate(-6deg); }
          96% { transform: rotate(2deg); }
        }
        @keyframes hejuEarRight {
          0%, 82%, 100% { transform: rotate(0deg); }
          87% { transform: rotate(6deg); }
          91% { transform: rotate(-2deg); }
        }
      `}</style>
    </div>
  );
}
