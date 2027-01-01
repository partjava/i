'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@shared/hooks/useAuth';
import { Input, Dropdown, Tag, Spin, Empty, Button, message } from 'antd';
import type { InputRef } from 'antd';
import { 
  SearchOutlined, 
  BookOutlined, 
  ToolOutlined, 
  FileTextOutlined,
  ClockCircleOutlined,
  DeleteOutlined,
  ClearOutlined
} from '@ant-design/icons';

const { Search } = Input;

interface SearchResult {
  id: string;
  title: string;
  description: string;
  category: string;
  type: 'course' | 'tool' | 'note';
  path?: string;
  url?: string;
  score: number;
}

interface SearchHistoryItem {
  id: string;
  query: string;
  searchType: string;
  category: string;
  resultCount: number;
  createdAt: string;
  updatedAt: string;
}

interface RawSearchNote {
  id: string | number;
  title: string;
  content?: string;
  category?: string;
}

interface RawSearchChallenge {
  id: string | number;
  title: string;
  topicName?: string;
}

interface GlobalSearchProps {
  className?: string;
  placeholder?: string;
  size?: 'small' | 'middle' | 'large';
  placement?: 'bottomLeft' | 'bottomRight' | 'topLeft' | 'topRight';
}

export default function GlobalSearch({ 
  className = '', 
  placeholder = '搜索课程、工具、笔记...',
  size = 'middle',
  placement = 'bottomLeft'
}: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  
  const { data: session, status } = useAuth();
  const owner = session?.user?.id;
  const router = useRouter();
  const searchRef = useRef<InputRef | null>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  // 加载搜索历史与全局快捷键 (Ctrl+K / Cmd+K)
  useEffect(() => {
    const onFocusSearch = () => {
      if (searchRef.current) {
        searchRef.current.focus();
        setShowDropdown(true);
      }
    };
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowDropdown(false);
        window.dispatchEvent(new CustomEvent('open-command-palette'));
      }
    };
    window.addEventListener('global-search-focus', onFocusSearch);
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => {
      window.removeEventListener('global-search-focus', onFocusSearch);
      window.removeEventListener('keydown', onGlobalKeyDown);
    };
  }, []);

  const historyVersion = useRef(0);
  useEffect(() => {
    const version = ++historyVersion.current;
    setSearchHistory([]);
    setResults([]);
    setQuery('');
    setLoading(false);
    setHistoryLoading(false);
    if (status === 'loading') return;
    if (!owner) {
      try {
        const entries: unknown = JSON.parse(localStorage.getItem('search_history') || '[]');
        if (Array.isArray(entries)) setSearchHistory(entries.filter(q => typeof q === 'string').slice(0, 10)
          .map((query, i) => ({ id: 'local_' + i, query, searchType: 'all', category: '',
            resultCount: 0, createdAt: '', updatedAt: '' })));
      } catch {}
      return;
    }
    const controller = new AbortController();
    setHistoryLoading(true);
    fetch('/api/search/history', { signal: controller.signal, cache: 'no-store' })
      .then(response => response.json())
      .then(json => {
        if (version === historyVersion.current && json.success && Array.isArray(json.data))
          setSearchHistory(json.data);
      })
      .catch(() => {})
      .finally(() => { if (version === historyVersion.current) setHistoryLoading(false); });
    return () => { controller.abort(); historyVersion.current++; };
  }, [owner, status]);

  // 保存搜索历史
  const saveToHistory = async (searchQuery: string, resultCount: number = 0) => {
    if (!searchQuery.trim()) return;
    
    historyVersion.current++;
    setHistoryLoading(false);
    const localHistory = searchHistory.map(h => h.query);
    const newHistory = [searchQuery, ...localHistory.filter(h => h !== searchQuery)].slice(0, 10);
    if (!owner) localStorage.setItem('search_history', JSON.stringify(newHistory));
    
    const formatted = newHistory.map((item, index) => ({
      id: `local_${index}`,
      query: item,
      searchType: 'all',
      category: '',
      resultCount: index === 0 ? resultCount : 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }));
    setSearchHistory(formatted);
  };

  const removeHistory = async (term?: string) => {
    const version = historyVersion.current;
    if (owner) {
      try {
        const url = term === undefined ? '/api/search/history' : '/api/search/history/item?query=' + encodeURIComponent(term);
        const response = await fetch(url, { method: 'DELETE' });
        if (!response.ok || !(await response.json()).success) throw new Error();
      } catch {
        if (version === historyVersion.current) message.error('搜索历史删除失败，请重试');
        return;
      }
    }
    if (version !== historyVersion.current) return;
    if (!owner) {
      const remaining = term === undefined ? [] : searchHistory.filter(h => h.query !== term);
      localStorage.setItem('search_history', JSON.stringify(remaining.map(h => h.query)));
    }
    setSearchHistory(items => term === undefined ? [] : items.filter(h => h.query !== term));
    message.success(term === undefined ? '已清空所有搜索历史' : '已删除搜索历史');
  };

  // 防抖搜索
  const searchRequest = useRef<AbortController | null>(null);
  useEffect(() => () => {
    searchRequest.current?.abort();
    if (debounceRef.current) clearTimeout(debounceRef.current);
  }, [owner]);
  const performSearch = async (searchQuery: string) => {
    searchRequest.current?.abort();
    const controller = new AbortController();
    searchRequest.current = controller;
    if (!searchQuery || searchQuery.length < 2) {
      setResults([]);
      setSuggestions([]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/search/global?preview=true&size=6&query=${encodeURIComponent(searchQuery)}`, { signal: controller.signal });
      const json = await response.json();
      if (controller.signal.aborted) return;

      if (json.success && json.data) {
        const items: SearchResult[] = [];
        (json.data.notes || []).forEach((note: RawSearchNote) => {
          items.push({ id: String(note.id), title: note.title, description: (note.content || '').slice(0, 120), category: note.category || '', type: 'note', path: `/notes/${note.id}`, score: 0.9 });
        });
        (json.data.challenges || []).forEach((ch: RawSearchChallenge) => {
          items.push({ id: String(ch.id), title: ch.title, description: ch.topicName || '', category: ch.topicName || '', type: 'course', path: '/challenges', score: 0.8 });
        });
        setResults(items.slice(0, 6));
      }
    } catch (error) {
      if (!controller.signal.aborted) console.error('搜索失败:', error);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    setShowDropdown(true);

    searchRequest.current?.abort();
    setLoading(false);
    // 清除之前的防抖定时器
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // 设置新的防抖定时器
    debounceRef.current = setTimeout(() => {
      performSearch(value);
    }, 300);
  };

  const handleSearch = (searchQuery: string) => {
    const trimmedQuery = searchQuery.trim();
    if (!trimmedQuery) return;

    if (debounceRef.current) clearTimeout(debounceRef.current);
    searchRequest.current?.abort();
    setLoading(false);
    saveToHistory(trimmedQuery, results.length);
    setShowDropdown(false);
    setQuery('');
    
    if (window.location.pathname === '/tools/search'
        && new URLSearchParams(window.location.search).get('query') === trimmedQuery) {
      window.dispatchEvent(new Event('global-search-repeat'));
      return;
    }
    // 跳转到搜索结果页面
    router.push(`/tools/search?query=${encodeURIComponent(trimmedQuery)}`);
  };

  const handleResultClick = (result: SearchResult) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    searchRequest.current?.abort();
    setLoading(false);
    saveToHistory(query, results.length);
    if (owner && query.trim()) {
      void fetch('/api/search/history', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim() }), keepalive: true,
      }).catch(() => {});
    }
    setShowDropdown(false);
    setQuery('');
    
    if (result.path) {
      router.push(result.path);
    } else if (result.url) {
      window.open(result.url, '_blank');
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    handleSearch(suggestion);
  };

  const handleHistoryClick = (historyItem: SearchHistoryItem) => {
    setQuery(historyItem.query);
    handleSearch(historyItem.query);
  };

  const getResultIcon = (type: string) => {
    switch (type) {
      case 'course':
        return <BookOutlined className="text-blue-500" />;
      case 'tool':
        return <ToolOutlined className="text-green-500" />;
      case 'note':
        return <FileTextOutlined className="text-purple-500" />;
      default:
        return <SearchOutlined />;
    }
  };

  const getResultTypeText = (type: string) => {
    switch (type) {
      case 'course':
        return '课程';
      case 'tool':
        return '工具';
      case 'note':
        return '笔记';
      default:
        return '';
    }
  };

  // 构建下拉菜单内容
  const dropdownContent = (
    <div className="w-96 max-h-96 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg">
      {loading ? (
        <div className="p-4 text-center">
          <Spin size="small" />
          <span className="ml-2 text-gray-500">搜索中...</span>
        </div>
      ) : query.length >= 2 ? (
        <>
          {/* 搜索结果 */}
          {results.length > 0 && (
            <div className="p-2">
              <div className="text-xs font-medium text-gray-500 px-2 py-1 mb-1">搜索结果</div>
              {results.map((result) => (
                <div
                  key={result.id}
                  className="p-2 hover:bg-gray-50 cursor-pointer rounded"
                  onClick={() => handleResultClick(result)}
                >
                  <div className="flex items-start space-x-2">
                    <div className="flex-shrink-0 mt-0.5">
                      {getResultIcon(result.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-1 mb-1">
                        <Tag color={
                          result.type === 'course' ? 'blue' : 
                          result.type === 'tool' ? 'green' : 'purple'
                        }>
                          {getResultTypeText(result.type)}
                        </Tag>
                        <span className="text-xs text-gray-400">{result.category}</span>
                      </div>
                      <div className="font-medium text-sm text-gray-900 truncate">
                        {result.title}
                      </div>
                      <div className="text-xs text-gray-500 truncate">
                        {result.description}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {/* 查看更多结果 */}
              <div className="border-t border-gray-100 mt-2 pt-2">
                <div
                  className="p-2 hover:bg-gray-50 cursor-pointer rounded text-center text-sm text-blue-600"
                  onClick={() => handleSearch(query)}
                >
                  查看所有 &ldquo;{query}&rdquo; 的搜索结果 →
                </div>
              </div>
            </div>
          )}

          {/* 搜索建议 */}
          {suggestions.length > 0 && (
            <div className="border-t border-gray-100 p-2">
              <div className="text-xs font-medium text-gray-500 px-2 py-1 mb-1">相关搜索</div>
              <div className="flex flex-wrap gap-1">
                {suggestions.slice(0, 8).map((suggestion, index) => (
                  <Tag
                    key={index}
                    className="cursor-pointer text-xs"
                    onClick={() => handleSuggestionClick(suggestion)}
                  >
                    {suggestion}
                  </Tag>
                ))}
              </div>
            </div>
          )}

          {/* 无结果 */}
          {results.length === 0 && !loading && query.length >= 2 && (
            <div className="p-4 text-center">
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={<span className="text-sm">没有找到相关内容</span>}
              />
            </div>
          )}
        </>
      ) : (
        <>
          {/* 搜索历史 */}
          {searchHistory.length > 0 && (
            <div className="p-2">
              <div className="text-xs font-medium text-gray-500 px-2 py-1 mb-1 flex items-center justify-between">
                <span className="flex items-center">
                  <ClockCircleOutlined className="mr-1" />
                  最近搜索
                </span>
                <Button
                  type="text"
                  size="small"
                  icon={<ClearOutlined />}
                  onClick={() => void removeHistory()}
                  className="text-xs text-gray-400 hover:text-red-500"
                >
                  清空
                </Button>
              </div>
              {historyLoading ? (
                <div className="p-2 text-center">
                  <Spin size="small" />
                </div>
              ) : (
                searchHistory.slice(0, 5).map((historyItem) => (
                  <div
                    key={historyItem.id}
                    className="p-2 hover:bg-gray-50 cursor-pointer rounded text-sm text-gray-700 flex items-center justify-between group"
                  >
                    <span
                      className="flex-1 truncate"
                      onClick={() => handleHistoryClick(historyItem)}
                    >
                      {historyItem.query}
                    </span>
                    <Button
                      type="text"
                      size="small"
                      icon={<DeleteOutlined />}
                      onClick={(e) => {
                        e.stopPropagation();
                        void removeHistory(historyItem.query);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-xs text-gray-400 hover:text-red-500"
                    />
                  </div>
                ))
              )}
            </div>
          )}

          {/* 热门搜索 */}
          <div className="border-t border-gray-100 p-2">
            <div className="text-xs font-medium text-gray-500 px-2 py-1 mb-1 flex items-center">
              <SearchOutlined className="mr-1" />
              热门搜索
            </div>
            <div className="flex flex-wrap gap-1">
              {['Python', 'Java', 'React', 'Vue', 'MySQL', '算法', '数据结构', '机器学习'].map((hotSearch, index) => (
                <Tag
                  key={index}
                  className="cursor-pointer text-xs"
                  onClick={() => handleSuggestionClick(hotSearch)}
                >
                  {hotSearch}
                </Tag>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className={`relative ${className}`}>
      <Dropdown
        popupRender={() => dropdownContent}
        trigger={['click']}
        open={showDropdown}
        onOpenChange={setShowDropdown}
        placement={placement}
        overlayClassName="!z-[2147483647]"
      >
        <div>
          <Search
            ref={searchRef}
            placeholder={placeholder}
            value={query}
            onChange={handleInputChange}
            onSearch={handleSearch}
            onFocus={() => setShowDropdown(true)}
            size={size}
            allowClear
            enterButton={<SearchOutlined />}
            className="global-search"
          />
        </div>
      </Dropdown>

      {/* 点击外部关闭下拉菜单 */}
      {showDropdown && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowDropdown(false)}
        />
      )}
    </div>
  );
} 