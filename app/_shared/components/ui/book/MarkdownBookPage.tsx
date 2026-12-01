'use client';

import React, { ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import {
  PageTitle,
  SectionTitle,
  BookParagraph,
  InlineCode,
  BookCode,
  BookAlert,
  BookDivider,
} from './BookContent';

function extractText(children: ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.map(extractText).join('');
  }
  if (React.isValidElement(children)) {
    return extractText((children.props as { children?: ReactNode })?.children);
  }
  return '';
}

function sanitizeHref(href?: string): string | undefined {
  if (!href) return undefined;
  const trimmed = href.trim();
  if (!trimmed) return undefined;
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('../')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
      return trimmed;
    }
  } catch {
    // Reject malformed or dangerous pseudo-protocol URLs
  }
  return undefined;
}

export default function MarkdownBookPage({ markdown }: { markdown: string }) {
  const source = (markdown || '').trim();
  if (!source) {
    return (
      <div className="py-12 text-center text-xs text-ink-lighter">
        本页暂无内容，可在「课程创作工坊」中使用 Markdown 补充讲义。
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children }) => <PageTitle>{children}</PageTitle>,
          h2: ({ children }) => <PageTitle>{children}</PageTitle>,
          h3: ({ children }) => <SectionTitle>{children}</SectionTitle>,
          h4: ({ children }) => (
            <h4 className="text-xs font-semibold text-ink mt-3 mb-1.5">{children}</h4>
          ),
          p: ({ children }) => <BookParagraph>{children}</BookParagraph>,
          blockquote: ({ children }) => (
            <BookAlert type="info">{children}</BookAlert>
          ),
          hr: () => <BookDivider />,
          ul: ({ children }) => (
            <ul className="space-y-1 text-sm text-ink-light pl-5 list-disc leading-[1.7] my-2">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="space-y-1 text-sm text-ink-light pl-5 list-decimal leading-[1.7] my-2">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="leading-[1.7] marker:text-amber/60">{children}</li>
          ),
          a: ({ href, children }) => {
            const safeHref = sanitizeHref(href);
            if (!safeHref) {
              return <span className="text-ink-light underline decoration-dotted">{children}</span>;
            }
            const isInternal = safeHref.startsWith('/') || safeHref.startsWith('#');
            return (
              <a
                href={safeHref}
                target={isInternal ? undefined : '_blank'}
                rel={isInternal ? undefined : 'noopener noreferrer'}
                className="text-azure underline underline-offset-2 hover-accent"
              >
                {children}
              </a>
            );
          },
          strong: ({ children }) => (
            <strong className="font-semibold text-ink">{children}</strong>
          ),
          pre: ({ children }) => {
            const child = React.Children.toArray(children)[0];
            if (React.isValidElement(child)) {
              const childProps = child.props as { className?: string; children?: ReactNode };
              const cls = String(childProps?.className || '');
              const langMatch = cls.match(/language-([\w-]+)/);
              const rawCode = extractText(childProps?.children).replace(/\n$/, '');
              return (
                <BookCode
                  language={langMatch ? langMatch[1] : undefined}
                  code={rawCode}
                  showLineNumbers
                />
              );
            }
            return <BookCode code={extractText(children).replace(/\n$/, '')} showLineNumbers />;
          },
          code: ({ className, children, ...props }) => {
            const txt = extractText(children);
            const isBlock = Boolean(className && /language-/.test(className));
            if (isBlock) {
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            }
            return <InlineCode>{txt}</InlineCode>;
          },
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-md border border-paper-300/80">
              <table className="w-full text-left text-xs border-collapse">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="px-3 py-2 font-semibold border-b border-paper-300/70">{children}</th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 border-b border-paper-300/40">{children}</td>
          ),
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
