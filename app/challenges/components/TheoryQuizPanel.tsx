'use client';

import React from 'react';
import { BookOpen, HelpCircle, MessageSquare, Send, AlertCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeHighlight from 'rehype-highlight';
import rehypeKatex from 'rehype-katex';
import { SubtopicDetail } from './data';

// 智能格式化单项参数值：短数组/基础值单行显示，复杂对象紧凑显示
function formatParamValue(val: any): string {
  if (val === undefined) return '';
  if (typeof val === 'string') return JSON.stringify(val);
  if (typeof val === 'number' || typeof val === 'boolean' || val === null) return String(val);
  if (Array.isArray(val)) {
    const compact = JSON.stringify(val);
    if (compact.length <= 80 || val.every(v => typeof v === 'number' || typeof v === 'string')) {
      return compact;
    }
    return JSON.stringify(val, null, 2);
  }
  return JSON.stringify(val, null, 2);
}

// 从初始代码中提取形参名称
function getParamNames(starterCode?: string, fnName?: string): string[] {
  if (!starterCode) return [];
  const regex = new RegExp(`def\\s+${fnName || '[a-zA-Z0-9_]+'}\\s*\\(([^)]*)\\)`);
  const match = starterCode.match(regex);
  if (!match || !match[1]) return [];
  return match[1]
    .split(',')
    .map(p => p.trim())
    .filter(p => p && p !== 'self')
    .map(p => p.split(':')[0].trim());
}

interface TheoryQuizPanelProps {
  activeTab: 'theory' | 'conceptual' | 'thinking';
  onTabChange: (tab: 'theory' | 'conceptual' | 'thinking') => void;
  detail: SubtopicDetail | null;
  isAuthenticated: boolean;
  selectedQuizAnswers: Record<number, number>;
  showQuizExplains: Record<number, boolean>;
  onSelectQuiz: (quizIdx: number, optionIdx: number) => void;
  onToggleExplain?: (quizIdx: number) => void;
  thinkingAnswer: string;
  onThinkingChange: (val: string) => void;
  onSubmitThinking: () => void;
  aiLoading: boolean;
  className?: string;
}

export function TheoryQuizPanel({
  activeTab, onTabChange, detail, isAuthenticated,
  selectedQuizAnswers, showQuizExplains, onSelectQuiz, onToggleExplain,
  thinkingAnswer, onThinkingChange, onSubmitThinking, aiLoading, className = ''
}: TheoryQuizPanelProps) {
  if (!detail) return null;

  const renderMarkdown = (text: string) => (
    <div className="prose prose-invert prose-xs max-w-none text-slate-300 space-y-3 leading-relaxed">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeHighlight, rehypeKatex]}>{text}</ReactMarkdown>
    </div>
  );

  return (
    <div className={`w-full lg:w-[30%] flex-1 lg:flex-none min-h-0 lg:border-r border-slate-900 bg-slate-950/70 backdrop-blur-md flex flex-col overflow-hidden ${className}`}>
      {/* 游客提示 */}
      {!isAuthenticated && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 flex items-center gap-2 text-amber-400 text-[10px] tracking-wide shrink-0">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>您正以游客身份体验，答题记录将不会被云端保存</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-900 bg-slate-950/90 shrink-0 text-xs">
        {[
          { key: 'theory' as const, icon: '📕', label: '理论讲解' },
          { key: 'conceptual' as const, icon: '🧪', label: '理解测试' },
          { key: 'thinking' as const, icon: '🧠', label: '思考答疑' },
        ].map(tab => (
          <button key={tab.key} onClick={() => onTabChange(tab.key)}
            className={`flex-1 py-3 text-center font-bold border-b-2 transition ${activeTab === tab.key ? 'border-indigo-500 text-indigo-400 bg-indigo-950/10' : 'border-transparent text-slate-400 hover:text-slate-200'}`}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-5 scrollbar-thin">
        {activeTab === 'theory' && (
          <div className="space-y-4 text-xs leading-relaxed text-slate-300">
            <h3 className="text-lg font-bold text-white flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-indigo-400" /> 理论基础与推导
            </h3>
            {detail.authorId && (
              <span className="px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/30 text-purple-400 text-[9px] font-mono">VIP 创作者出题</span>
            )}
            <div className="border-b border-slate-900 pb-4 mb-4">{renderMarkdown(detail.theory)}</div>
            {!!detail.publicSamples?.length && (
              <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/40 p-4">
                <h4 className="font-bold text-cyan-400">公开样例</h4>
                <p className="text-slate-400 text-xs">按编辑器中的函数签名实现，参考下面的输入和预期结果。</p>
                {detail.publicSamples.map((sample, index) => {
                  const entry = sample.function || sample.entryPoint;
                  const expected = sample.expected !== undefined ? sample.expected : sample.expectedOutput;
                  const paramNames = getParamNames(detail.starterCode, entry);
                  const isStdin = sample.stdin !== undefined;
                  const argsList = Array.isArray(sample.args) ? (sample.args as any[]) : null;

                  return (
                    <div key={index} className="space-y-2.5 rounded-lg bg-slate-950/70 p-3 border border-slate-850">
                      <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
                        <h5 className="font-semibold text-slate-200 text-xs">
                          样例 {index + 1}
                        </h5>
                        {entry && (
                          <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-800/40">
                            {entry}
                          </span>
                        )}
                      </div>

                      {isStdin ? (
                        <div>
                          <p className="mb-1 text-slate-400 text-[11px]">标准输入 (stdin)</p>
                          <pre className="whitespace-pre-wrap break-words text-indigo-200 font-mono text-xs bg-slate-900/60 p-2 rounded">{String(sample.stdin)}</pre>
                        </div>
                      ) : argsList ? (
                        <div>
                          <p className="mb-1 text-slate-400 text-[11px]">输入参数</p>
                          <div className="bg-slate-900/60 p-2.5 rounded font-mono text-xs space-y-1.5">
                            {argsList.map((argVal: any, aIdx: number) => {
                              const pName = paramNames[aIdx] || (argsList.length === 1 ? 'input' : `arg${aIdx + 1}`);
                              return (
                                <div key={aIdx} className="text-slate-300 flex flex-wrap gap-1 items-baseline">
                                  <span className="text-indigo-400 font-bold">{pName}</span>
                                  <span className="text-slate-500">=</span>
                                  <span className="text-cyan-200 whitespace-pre-wrap break-all">{formatParamValue(argVal)}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        sample.input !== undefined && (
                          <div>
                            <p className="mb-1 text-slate-400 text-[11px]">输入</p>
                            <pre className="whitespace-pre-wrap break-words text-indigo-200 font-mono text-xs bg-slate-900/60 p-2 rounded">
                              {formatParamValue(sample.input)}
                            </pre>
                          </div>
                        )
                      )}

                      {sample.kwargs && Object.keys(sample.kwargs).length > 0 && (
                        <div>
                          <p className="mb-1 text-slate-400 text-[11px]">关键字参数</p>
                          <pre className="whitespace-pre-wrap break-words text-indigo-200 font-mono text-xs bg-slate-900/60 p-2 rounded">
                            {JSON.stringify(sample.kwargs, null, 2)}
                          </pre>
                        </div>
                      )}

                      <div>
                        <p className="mb-1 text-slate-400 text-[11px]">{sample.expectedException ? '预期异常' : '预期结果'}</p>
                        <pre className="whitespace-pre-wrap break-words text-emerald-300 font-mono text-xs bg-slate-900/60 p-2 rounded">
                          {sample.expectedException || formatParamValue(expected)}
                        </pre>
                      </div>
                    </div>
                  );
                })}
              </section>
            )}
          </div>
        )}

        {activeTab === 'conceptual' && (
          <div className="space-y-6">
            <h3 className="text-base font-bold text-white flex items-center gap-1.5"><HelpCircle className="w-4.5 h-4.5 text-indigo-400" /> 基础理解题 (Quiz)</h3>
            {detail.conceptualQuizzes.length === 0 ? (
              <div className="text-center text-slate-500 text-xs py-8">本话题暂无官方选择题。</div>
            ) : (
              detail.conceptualQuizzes.map((quiz, qIdx) => {
                const userSelection = selectedQuizAnswers[qIdx];
                const showExplain = showQuizExplains[qIdx];
                const correctAnswer = quiz.answer !== undefined ? quiz.answer : (quiz as any).correctIndex;
                return (
                  <div key={qIdx} className="bg-slate-900/30 border border-slate-850 rounded-xl p-4 space-y-3">
                    <p className="text-xs font-semibold text-slate-200">{qIdx + 1}. {quiz.question}</p>
                    <div className="space-y-2">
                      {quiz.options.map((opt, oIdx) => {
                        const isSelected = userSelection === oIdx;
                        const isCorrect = correctAnswer === oIdx;
                        let clr = "border-slate-800 hover:bg-slate-900/50 text-slate-400";
                        if (userSelection !== undefined) {
                          if (isCorrect) clr = "border-emerald-500/40 bg-emerald-950/20 text-emerald-400 font-medium";
                          else if (isSelected) clr = "border-red-500/40 bg-red-950/20 text-red-400";
                        }
                        return (
                          <button key={oIdx} disabled={userSelection !== undefined}
                            onClick={() => onSelectQuiz(qIdx, oIdx)}
                            className={`w-full text-left px-3 py-2 border rounded-xl text-xs transition ${clr}`}>{opt}</button>
                        );
                      })}
                    </div>
                    {showExplain && (
                      <div className="mt-3 p-3 bg-indigo-950/20 border border-indigo-950/60 rounded-lg text-[11px] text-slate-300 space-y-1">
                        {userSelection !== undefined && (
                          <strong className="text-indigo-300 font-bold block mb-1">
                            {userSelection === correctAnswer ? "🎉 回答正确！" : "❌ 回答错误。"}
                          </strong>
                        )}
                        {correctAnswer !== undefined && (
                          <div className="text-emerald-400 font-semibold mb-0.5">
                            【正确答案】选项 {String.fromCharCode(65 + Number(correctAnswer))}
                          </div>
                        )}
                        <div className="text-slate-400 leading-relaxed">{quiz.explanation || "暂无详细解析"}</div>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/40 text-[11px]">
                      <span className="text-slate-500">
                        {userSelection !== undefined ? (userSelection === correctAnswer ? '✅ 判定正确' : '❌ 判定错误') : '请点击选项作答'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleExplain ? onToggleExplain(qIdx) : onSelectQuiz(qIdx, userSelection ?? -1)}
                        className="text-indigo-400 hover:text-indigo-300 text-[11px] underline underline-offset-2 transition"
                      >
                        {showExplain ? '收起题目解析' : '查看题目解析'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'thinking' && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-1.5"><MessageSquare className="w-4.5 h-4.5 text-indigo-400" /> 思考题（AI 自动打分）</h3>
            <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/30 border border-slate-850 p-4 rounded-xl">
              {typeof detail.thinkingQuestion === 'object' ? (detail.thinkingQuestion as any).question : detail.thinkingQuestion}
            </p>
            <textarea value={thinkingAnswer} onChange={(e) => onThinkingChange(e.target.value)}
              placeholder="请阐述你的见解..." className="w-full h-32 bg-slate-950 border border-slate-850 rounded-xl p-3 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition resize-none" />
            <button onClick={onSubmitThinking} disabled={!thinkingAnswer.trim() || aiLoading}
              className="w-full py-2 text-xs font-bold text-white rounded-xl bg-indigo-600 hover:bg-indigo-700 transition flex items-center justify-center gap-1 shadow-lg shadow-indigo-600/20">
              <Send className="w-3.5 h-3.5" /> 提交答案给 AI
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
