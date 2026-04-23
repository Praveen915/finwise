'use client';

import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Send, Bot, User, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

const SUGGESTIONS = [
  'How can I save more money?',
  'Am I overspending this month?',
  'Best investments for a beginner?',
  'Create a monthly budget plan for me',
  'Analyze my biggest expense categories',
  'How do I build an emergency fund?',
];

const INITIAL_MESSAGE = {
  role:    'assistant',
  content: `👋 Hi! I'm your **FinWise AI Advisor**, powered by Claude.\n\nI have access to your real financial data — your income, expenses, and spending patterns — and can give you **genuinely personalized advice**.\n\nWhat would you like to work on today?`,
};

export default function AdvisorPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input,    setInput]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const messagesEndRef = useRef(null);
  const textareaRef    = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function sendMessage(text) {
    const userText = (text || input).trim();
    if (!userText || loading) return;

    setInput('');
    setError('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const newMessages = [...messages, { role: 'user', content: userText }];
    setMessages(newMessages);
    setLoading(true);

    try {
      // Only send the actual conversation (not the initial greeting)
      const apiMessages = newMessages
        .filter(m => m !== INITIAL_MESSAGE)
        .map(m => ({ role: m.role, content: m.content }));

      const res  = await fetch('/api/chat', {
        method:      'POST',
        credentials: 'include',
        headers:     { 'Content-Type': 'application/json' },
        body:        JSON.stringify({ messages: apiMessages }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Failed to get response');

      setMessages(prev => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      setError(err.message);
      setMessages(prev => [...prev, {
        role:    'assistant',
        content: `⚠️ Sorry, I ran into an issue: ${err.message}. Please try again.`,
        isError: true,
      }]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function autoResize(e) {
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
  }

  // Render message content with basic markdown (bold, line breaks)
  function renderContent(content) {
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br/>');
  }

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] min-h-[500px]">
      <div className="card flex flex-col flex-1 overflow-hidden p-0">

        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-700/50">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-400 to-blue-500 flex items-center justify-center flex-shrink-0">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="font-display font-bold text-base">FinWise AI Advisor</h3>
            <div className="flex items-center gap-1.5 text-xs text-emerald-500 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Online · Powered by Claude · Using your real data
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 bg-brand-500/10 rounded-full">
            <Sparkles className="w-3 h-3 text-brand-500" />
            <span className="text-xs font-bold text-brand-600 dark:text-brand-400">AI</span>
          </div>
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && (
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700/50 flex flex-wrap gap-2">
            {SUGGESTIONS.map(s => (
              <button
                key={s}
                onClick={() => sendMessage(s)}
                className="text-xs px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-brand-500 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/10 transition-all font-medium"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={cn('flex gap-3 max-w-[85%] animate-fade-in', msg.role === 'user' ? 'flex-row-reverse ml-auto' : '')}
            >
              {/* Avatar */}
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0',
                msg.role === 'user'
                  ? 'bg-gradient-to-br from-purple-500 to-blue-500'
                  : 'bg-gradient-to-br from-brand-400 to-blue-500'
              )}>
                {msg.role === 'user'
                  ? (user?.name?.[0] || 'U').toUpperCase()
                  : <Bot className="w-4 h-4" />
                }
              </div>

              {/* Bubble */}
              <div className={cn(
                'px-4 py-3 rounded-2xl text-sm leading-relaxed',
                msg.role === 'user'
                  ? 'bg-gradient-to-br from-navy-700 to-navy-800 text-white rounded-tr-sm'
                  : cn(
                      'border rounded-tl-sm',
                      msg.isError
                        ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                        : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                    )
              )}>
                <span dangerouslySetInnerHTML={{ __html: renderContent(msg.content) }} />
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {loading && (
            <div className="flex gap-3 max-w-[85%] animate-fade-in">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-400 to-blue-500 flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="px-4 py-3.5 rounded-2xl rounded-tl-sm bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center gap-1.5">
                {[0, 150, 300].map(delay => (
                  <span
                    key={delay}
                    className="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500"
                    style={{ animation: `bounceSm 1.2s ease infinite`, animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="border-t border-slate-100 dark:border-slate-700/50 p-4">
          {error && (
            <p className="text-xs text-red-500 mb-2 px-1">{error}</p>
          )}
          <div className="flex items-end gap-3">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => { setInput(e.target.value); autoResize(e); }}
              onKeyDown={handleKeyDown}
              placeholder="Ask me about your finances… (Enter to send, Shift+Enter for new line)"
              rows={1}
              disabled={loading}
              className={cn(
                'flex-1 resize-none rounded-xl border border-slate-200 dark:border-slate-700',
                'bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100',
                'placeholder-slate-400 dark:placeholder-slate-500',
                'px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500',
                'transition-all',
                loading && 'opacity-60'
              )}
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              className={cn(
                'w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0',
                'bg-gradient-to-br from-brand-500 to-brand-600 text-white',
                'hover:from-brand-400 hover:to-brand-500 active:scale-95',
                'transition-all shadow-lg shadow-brand-500/25',
                'disabled:opacity-50 disabled:pointer-events-none'
              )}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-600 mt-2 px-1">
            AI responses are for informational purposes only and do not constitute financial advice.
          </p>
        </div>
      </div>
    </div>
  );
}
