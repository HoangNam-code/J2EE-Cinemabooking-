import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  Clock,
  ChevronRight,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  Popcorn
} from 'lucide-react';
import { aiApi } from '../../api';

const INITIAL_MESSAGE = {
  sender: 'ai',
  text: 'Xin chào! Tôi là **CineAI Assistant** của cụm rạp **CinePrime**.\nTôi có thể tra cứu **lịch chiếu trực tiếp**, gợi ý phim theo tâm trạng, xem **menu bắp nước** và **ưu đãi giá vé** ngay cho bạn!',
  movies: [],
  foods: []
};

const DEFAULT_PROMPTS = [
  '📅 Lịch chiếu hôm nay',
  '🍿 Menu bắp nước & Combo',
  '💥 Phim hành động hay',
  '🎟️ Giá vé & Ưu đãi'
];

const formatVND = (price) =>
  new Intl.NumberFormat('vi-VN').format(Number(price || 0)) + 'đ';

/** Render văn bản hỗ trợ **in đậm**, `mã code` và xuống dòng gọn gàng */
const FormattedMessage = ({ text }) => {
  if (!text) return null;
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, idx) => {
        if (!line.trim()) return <div key={idx} className="h-1" />;
        const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
        return (
          <p key={idx} className="leading-relaxed">
            {parts.map((part, pIdx) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return (
                  <strong key={pIdx} className="font-bold text-white">
                    {part.slice(2, -2)}
                  </strong>
                );
              }
              if (part.startsWith('`') && part.endsWith('`')) {
                return (
                  <code
                    key={pIdx}
                    className="px-1.5 py-0.5 mx-0.5 rounded bg-amber-400/20 text-amber-300 font-mono text-[11px] font-bold"
                  >
                    {part.slice(1, -1)}
                  </code>
                );
              }
              return <span key={pIdx}>{part}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
};

export const CineAiWidget = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [quickPrompts, setQuickPrompts] = useState(DEFAULT_PROMPTS);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
    setQuickPrompts(DEFAULT_PROMPTS);
    setInput('');
  };

  const handleSend = async (messageText) => {
    const textToSend = (messageText || input).trim();
    if (!textToSend || loading) return;

    const newMessages = [...messages, { sender: 'user', text: textToSend }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const response = await aiApi.chat(textToSend);
      setMessages([
        ...newMessages,
        {
          sender: 'ai',
          text: response.message,
          movies: response.suggestedMovies || [],
          foods: response.suggestedFoods || []
        }
      ]);
      if (Array.isArray(response.followUpPrompts) && response.followUpPrompts.length > 0) {
        setQuickPrompts(response.followUpPrompts);
      }
    } catch (err) {
      setMessages([
        ...newMessages,
        {
          sender: 'ai',
          text: 'Xin lỗi, tôi đang bận cập nhật dữ liệu phòng chiếu. Bạn vui lòng thử lại sau ít giây nhé!',
          movies: [],
          foods: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleMovieClick = (movieId) => {
    setIsOpen(false);
    navigate(`/movie/${movieId}`);
  };

  const handleShowtimeClick = (e, showtimeId) => {
    e.stopPropagation();
    setIsOpen(false);
    navigate(`/booking/seats/${showtimeId}`);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 select-none">
      {/* Nút bong bóng mở Chatbot */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="relative group p-4 rounded-full bg-gradient-to-tr from-amber-500 to-amber-300 text-neutral-950 font-bold shadow-[0_0_30px_rgba(251,191,36,0.55)] hover:scale-110 active:scale-95 transition-all duration-300 flex items-center justify-center cursor-pointer"
          title="Trò chuyện với Trợ lý CineAI"
        >
          <Sparkles className="w-6 h-6 animate-pulse" />
          <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-[10px] font-mono text-white font-extrabold uppercase shadow-sm">
            AI
          </span>
          <span className="absolute right-full mr-3 px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-700 text-neutral-200 text-xs font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl">
            Tư vấn phim & suất chiếu ✨
          </span>
        </button>
      )}

      {/* Cửa sổ chatbox CineAI v2.0 */}
      {isOpen && (
        <div
          className={`${
            isExpanded
              ? 'w-[92vw] sm:w-[540px] h-[660px]'
              : 'w-[360px] sm:w-[430px] h-[580px]'
          } max-h-[86vh] bg-[#0d1017] border border-neutral-800 rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden backdrop-blur-2xl transition-all duration-300`}
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-neutral-950 via-[#141824] to-neutral-950 border-b border-neutral-800/90 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-400/15 border border-amber-400/40 text-amber-400 flex items-center justify-center shadow-inner">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="text-sm font-bold font-display text-white flex items-center gap-1.5">
                  CineAI Assistant
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-400 text-[10px] font-mono font-bold">
                    2.0 PRO
                  </span>
                </h3>
                <span className="text-[11px] text-emerald-400 flex items-center gap-1.5 font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Kết nối dữ liệu rạp Real-time
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleReset}
                title="Cuộc trò chuyện mới"
                className="p-2 text-neutral-400 hover:text-amber-400 rounded-xl hover:bg-neutral-800/80 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                title={isExpanded ? 'Thu gọn' : 'Mở rộng'}
                className="hidden sm:flex p-2 text-neutral-400 hover:text-white rounded-xl hover:bg-neutral-800/80 transition-colors cursor-pointer"
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                title="Đóng"
                className="p-2 text-neutral-400 hover:text-white rounded-xl hover:bg-neutral-800/80 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Vùng tin nhắn */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-neutral-800 [&::-webkit-scrollbar-thumb]:rounded-full">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'ai' && (
                  <div className="w-7 h-7 rounded-xl bg-amber-400/10 border border-amber-400/25 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div className="space-y-2.5 max-w-[86%]">
                  <div
                    className={`p-3.5 rounded-2xl text-xs sm:text-[13px] ${
                      msg.sender === 'user'
                        ? 'bg-amber-400 text-neutral-950 font-semibold rounded-tr-xs shadow-md shadow-amber-400/10'
                        : 'bg-neutral-900/90 border border-neutral-800 text-neutral-200 rounded-tl-xs'
                    }`}
                  >
                    {msg.sender === 'ai' ? <FormattedMessage text={msg.text} /> : msg.text}
                  </div>

                  {/* Thẻ gợi ý phim kèm Suất chiếu trực tiếp */}
                  {msg.movies && msg.movies.length > 0 && (
                    <div className="space-y-2 pt-0.5">
                      {msg.movies.map((m) => (
                        <div
                          key={m.movieId}
                          onClick={() => handleMovieClick(m.movieId)}
                          className="p-2.5 rounded-2xl bg-neutral-950/90 border border-neutral-800 hover:border-amber-400/60 transition-all cursor-pointer group space-y-2.5"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={m.posterUrl}
                              alt={m.movieName}
                              className="w-12 h-16 object-cover rounded-xl shrink-0 border border-neutral-800"
                              onError={(e) => {
                                e.target.src =
                                  'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400';
                              }}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <h4 className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors truncate">
                                  {m.movieName}
                                </h4>
                              </div>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-[10px] text-neutral-400 font-mono">
                                  {m.duration} phút · {m.categories?.[0] || 'Phim rạp'}
                                </span>
                                {m.status === 'COMING_SOON' && (
                                  <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[9px] font-bold">
                                    Sắp chiếu
                                  </span>
                                )}
                              </div>
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400 mt-1">
                                <span>Xem chi tiết & Đặt vé</span>
                                <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                              </span>
                            </div>
                          </div>

                          {/* Suất chiếu khả dụng (bấm vào đi thẳng tới chọn ghế) */}
                          {Array.isArray(m.showtimes) && m.showtimes.length > 0 && (
                            <div className="pt-2 border-t border-neutral-800/80 flex flex-wrap gap-1.5">
                              {m.showtimes.map((st) => (
                                <button
                                  key={st.showtimeId}
                                  type="button"
                                  onClick={(e) => handleShowtimeClick(e, st.showtimeId)}
                                  className="px-2 py-1 rounded-lg bg-neutral-900 hover:bg-amber-400 text-neutral-200 hover:text-neutral-950 border border-neutral-700/80 hover:border-amber-400 text-[10px] font-mono font-bold flex items-center gap-1 transition-all cursor-pointer"
                                  title={`${st.cinemaName} • ${formatVND(st.price)}`}
                                >
                                  <Clock className="w-2.5 h-2.5" />
                                  <span>{st.startTime}</span>
                                  <span className="opacity-70">• {st.format}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Thẻ gợi ý Combo Bắp Nước */}
                  {msg.foods && msg.foods.length > 0 && (
                    <div className="grid grid-cols-1 gap-2 pt-0.5">
                      {msg.foods.map((f) => (
                        <div
                          key={f.foodId}
                          className="p-2.5 rounded-2xl bg-neutral-950/90 border border-neutral-800 flex items-center gap-3"
                        >
                          <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/20 text-amber-400 flex items-center justify-center shrink-0">
                            <Popcorn className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-xs font-bold text-white truncate">{f.foodName}</h4>
                              <span className="text-xs font-mono font-bold text-amber-400 shrink-0">
                                {formatVND(f.price)}
                              </span>
                            </div>
                            {f.description && (
                              <p className="text-[11px] text-neutral-400 truncate mt-0.5">
                                {f.description}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {msg.sender === 'user' && (
                  <div className="w-7 h-7 rounded-xl bg-neutral-800 text-neutral-300 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-2.5 items-center text-neutral-400 text-xs font-mono pl-1">
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                <span>CineAI đang tra cứu dữ liệu rạp...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Prompts (Gọn gàng, không bị cắt hay hiện thanh cuộn xám) */}
          <div className="px-3 py-2.5 bg-neutral-950/80 border-t border-neutral-800/80 flex flex-wrap gap-1.5">
            {quickPrompts.map((prompt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSend(prompt)}
                className="px-2.5 py-1 rounded-full bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-amber-400/40 text-[11px] text-neutral-300 hover:text-amber-300 transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Chat */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-neutral-950 border-t border-neutral-800 flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Hỏi CineAI về phim, suất chiếu, IMAX, bắp nước..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 py-2.5 px-3.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs sm:text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400 transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-neutral-950 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-md"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
