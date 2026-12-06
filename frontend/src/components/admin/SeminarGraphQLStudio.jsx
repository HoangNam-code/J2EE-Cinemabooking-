import React, { useState } from 'react';
import { graphqlApi } from '../../api';
import { 
  Sparkles, 
  Play, 
  Clock, 
  ExternalLink, 
  CheckCircle2, 
  AlertTriangle, 
  Copy, 
  Database, 
  Layers, 
  Cpu, 
  ArrowRight,
  RefreshCw,
  Table2,
  Braces
} from 'lucide-react';
import { toast } from 'sonner';

const PRESET_QUERIES = [
  {
    id: 'batch-mapping',
    title: '1. @BatchMapping (Chống N+1 Query Problem)',
    desc: 'Lấy toàn bộ phim kèm danh sách suất chiếu của từng phim. Spring for GraphQL gom N phim để chạy 1 SQL IN (...) duy nhất.',
    query: `query GetAllMoviesWithShowtimes {
  movies {
    movieId
    movieName
    duration
    status
    showtimes {
      showtimeId
      showDate
      startTime
      format
      price
      roomName
      cinemaName
    }
  }
}`,
    variables: '{}',
  },
  {
    id: 'seat-map',
    title: '2. Truy vấn Sơ Đồ Ghế (SeatMap)',
    desc: 'Lấy thông tin phòng chiếu, rạp và toàn bộ ma trận ghế kèm giá tiền theo thời gian thực.',
    query: `query GetSeatMap {
  seatMap(showtimeId: 1) {
    roomId
    roomName
    roomType
    cinemaName
    basePrice
    seats {
      seatId
      seatCode
      rowName
      seatNumber
      seatType
      price
      status
    }
  }
}`,
    variables: '{}',
  },
  {
    id: 'foods',
    title: '3. Truy vấn Menu Bắp Nước & Combo',
    desc: 'Lấy menu F&B đang hoạt động trên hệ thống cho khách hàng chọn tại quầy hoặc đặt online.',
    query: `query GetFoodMenu {
  foods {
    foodId
    foodName
    price
    description
    status
  }
}`,
    variables: '{}',
  },
  {
    id: 'exception-handling',
    title: '4. Kiểm thử GlobalGraphQlExceptionHandler (Error 404)',
    desc: 'Thử truy vấn phim với ID không tồn tại (id: 999999). Minh họa GlobalGraphQlExceptionHandler trả về mã NOT_FOUND chuẩn spec.',
    query: `query TestNotFoundException {
  movieById(id: 999999) {
    movieId
    movieName
    director
  }
}`,
    variables: '{}',
  },
];

export const SeminarGraphQLStudio = () => {
  const [selectedPreset, setSelectedPreset] = useState(PRESET_QUERIES[0].id);
  const [queryText, setQueryText] = useState(PRESET_QUERIES[0].query);
  const [variablesText, setVariablesText] = useState(PRESET_QUERIES[0].variables);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'json'
  const apiOrigin = (import.meta.env.VITE_API_ORIGIN || 'http://localhost:8088').replace(/\/+$/, '');
  const [latency, setLatency] = useState(null);

  const handleSelectPreset = (preset) => {
    setSelectedPreset(preset.id);
    setQueryText(preset.query);
    setVariablesText(preset.variables);
    setResponse(null);
    setLatency(null);
  };

  const handleExecute = async () => {
    try {
      setLoading(true);
      let parsedVariables = {};
      if (variablesText.trim()) {
        try {
          parsedVariables = JSON.parse(variablesText);
        } catch (e) {
          toast.error('JSON Variables không hợp lệ');
          setLoading(false);
          return;
        }
      }

      const startTime = performance.now();
      const res = await graphqlApi.query(queryText, parsedVariables);
      const endTime = performance.now();

      setLatency(Math.round(endTime - startTime));
      setResponse(res);

      if (res.errors && res.errors.length > 0) {
        toast.info('Truy vấn hoàn tất (có trả về GraphQL Error theo kịch bản)');
      } else {
        toast.success(`Truy vấn thành công (${Math.round(endTime - startTime)}ms)`);
      }
    } catch (err) {
      console.error('Lỗi thực thi GraphQL:', err);
      toast.error('Lỗi kết nối tới máy chủ GraphQL');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Đã sao chép vào clipboard');
  };

  const formatCellValue = (val) => {
    if (val === null || val === undefined) return <span className="text-neutral-600 italic">null</span>;
    if (typeof val === 'boolean') {
      return (
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${val ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'}`}>
          {String(val)}
        </span>
      );
    }
    if (Array.isArray(val)) {
      if (val.length === 0) return <span className="text-neutral-500">0 mục</span>;
      if (typeof val[0] === 'object' && val[0] !== null) {
        return (
          <div className="space-y-1 max-w-[280px]">
            <span className="inline-block px-2 py-0.5 rounded bg-purple-500/20 border border-purple-500/30 text-purple-300 text-[10px] font-bold">
              {val.length} mục
            </span>
            <div className="flex flex-wrap gap-1">
              {val.slice(0, 3).map((item, i) => {
                const label = item.startTime
                  ? `${item.startTime} (${item.format || ''})`
                  : item.seatCode || item.movieName || item.name || `#${i + 1}`;
                return (
                  <span key={i} className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 text-[10px] truncate max-w-[130px]">
                    {label}
                  </span>
                );
              })}
              {val.length > 3 && (
                <span className="text-[10px] text-neutral-500">+{val.length - 3}</span>
              )}
            </div>
          </div>
        );
      }
      return val.join(', ');
    }
    if (typeof val === 'object') {
      const summary = Object.entries(val)
        .filter(([, v]) => v !== null && typeof v !== 'object')
        .slice(0, 3)
        .map(([k, v]) => `${k}: ${v}`)
        .join(' | ');
      return <span className="text-neutral-300">{summary || JSON.stringify(val)}</span>;
    }
    if (typeof val === 'number') {
      return <span className="text-amber-300 font-semibold">{val.toLocaleString('vi-VN')}</span>;
    }
    return String(val);
  };

  const renderObjectArrayTable = (rows, title) => {
    if (!rows || rows.length === 0) {
      return (
        <div className="p-4 rounded-xl border border-neutral-800 bg-neutral-900/40 text-neutral-500 text-center">
          {title}: Không có dữ liệu (0 bản ghi)
        </div>
      );
    }
    const columns = Array.from(
      rows.reduce((set, row) => {
        if (row && typeof row === 'object') Object.keys(row).forEach((k) => set.add(k));
        return set;
      }, new Set())
    );
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-purple-300">{title}</span>
          <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[10px]">
            {rows.length} bản ghi
          </span>
        </div>
        <div className="overflow-auto max-h-[340px] rounded-xl border border-neutral-800">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead className="bg-neutral-900 sticky top-0 z-10">
              <tr>
                <th className="px-3 py-2 text-neutral-400 font-bold border-b border-neutral-800">#</th>
                {columns.map((col) => (
                  <th key={col} className="px-3 py-2 text-neutral-300 font-bold border-b border-neutral-800 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800/70">
              {rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-neutral-900/60 transition-colors">
                  <td className="px-3 py-2 text-neutral-500">{idx + 1}</td>
                  {columns.map((col) => (
                    <td key={col} className="px-3 py-2 text-neutral-200 align-top">
                      {formatCellValue(row?.[col])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderTableResponse = (res) => {
    if (!res) return null;
    if (res.errors && res.errors.length > 0) {
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-red-400 font-bold text-xs">
            <AlertTriangle className="w-4 h-4" /> GraphQL Errors ({res.errors.length})
          </div>
          <div className="overflow-auto rounded-xl border border-red-500/30">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead className="bg-red-950/50">
                <tr>
                  <th className="px-3 py-2 text-red-300 border-b border-red-500/30">Message</th>
                  <th className="px-3 py-2 text-red-300 border-b border-red-500/30">ErrorCode</th>
                  <th className="px-3 py-2 text-red-300 border-b border-red-500/30">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-red-500/20">
                {res.errors.map((err, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 text-red-200">{err.message}</td>
                    <td className="px-3 py-2 text-amber-300">{err.extensions?.errorCode || err.extensions?.classification || 'ERROR'}</td>
                    <td className="px-3 py-2 text-neutral-300">{err.extensions?.status || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    const dataObj = res.data || {};
    const entries = Object.entries(dataObj);
    if (entries.length === 0) {
      return <div className="text-neutral-500 text-center py-8">Không có dữ liệu trả về.</div>;
    }

    return (
      <div className="space-y-5">
        {entries.map(([key, value]) => {
          if (Array.isArray(value)) {
            return <div key={key}>{renderObjectArrayTable(value, key)}</div>;
          }
          if (value && typeof value === 'object') {
            const scalarEntries = Object.entries(value).filter(([, v]) => !Array.isArray(v));
            const arrayEntries = Object.entries(value).filter(([, v]) => Array.isArray(v));
            return (
              <div key={key} className="space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-purple-300">{key}</div>
                <div className="overflow-auto rounded-xl border border-neutral-800">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <tbody className="divide-y divide-neutral-800/70">
                      {scalarEntries.map(([k, v]) => (
                        <tr key={k} className="hover:bg-neutral-900/60">
                          <th className="px-3 py-2 text-neutral-400 font-semibold w-1/3 bg-neutral-900/40">{k}</th>
                          <td className="px-3 py-2 text-neutral-200">{formatCellValue(v)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {arrayEntries.map(([subKey, subArr]) => (
                  <div key={subKey}>{renderObjectArrayTable(subArr, `${key}.${subKey}`)}</div>
                ))}
              </div>
            );
          }
          return (
            <div key={key} className="overflow-auto rounded-xl border border-neutral-800">
              <table className="w-full text-left border-collapse text-[11px]">
                <tbody>
                  <tr>
                    <th className="px-3 py-2 text-neutral-400 font-semibold w-1/3 bg-neutral-900/40">{key}</th>
                    <td className="px-3 py-2 text-neutral-200">{formatCellValue(value)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Banner Giới thiệu Đề tài Seminar */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-950/80 via-neutral-900 to-amber-950/40 border border-purple-500/30 p-6 md:p-8">
        <div className="relative z-10 max-w-4xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Seminar J2EE
            </span>
            <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold">
              Spring for GraphQL
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold">
              @BatchMapping N+1 Solution
            </span>
          </div>

          <h2 className="text-2xl md:text-3xl font-extrabold text-white font-display">
            Seminar GraphQL Studio: Tích Hợp Đồ Án CinemaBooking
          </h2>
          <p className="text-sm text-neutral-300 leading-relaxed">
            Hệ thống quản lý rạp chiếu phim tích hợp kiến trúc <strong className="text-white">Spring for GraphQL</strong> để giải quyết triệt để 
            vấn đề <span className="text-amber-400 font-semibold">Over-fetching</span>, <span className="text-amber-400 font-semibold">Under-fetching</span> và 
            lỗi <span className="text-purple-400 font-semibold">N+1 Query Problem</span> thông qua kỹ thuật gom batch <code className="bg-neutral-800 px-1.5 py-0.5 rounded text-purple-300">@BatchMapping</code>.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href={`${apiOrigin}/graphiql`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition-all cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              Mở GraphiQL IDE Độc Lập (/graphiql)
            </a>
            <span className="text-xs text-neutral-400">
              Endpoint: <code className="text-purple-300">{`${apiOrigin}/graphql`}</code>
            </span>
          </div>
        </div>
      </div>

      {/* Kiến trúc & So sánh cốt lõi */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-5 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Cpu className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base">Chống N+1 Query bằng @BatchMapping</h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Khi truy vấn danh sách Phim kèm Suất Chiếu, thay vì chạy 1 câu lấy danh sách phim rồi N câu truy vấn suất chiếu từng phim, Spring for GraphQL gom N phim lại và thực thi đúng <strong>1 câu SQL Batch duy nhất</strong> (<code className="text-purple-300">WHERE movieId IN (...)</code>).
          </p>
        </div>

        <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-5 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Layers className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base">Giải quyết Under-fetching</h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Thay vì màn hình chi tiết phim phải gọi 2 endpoints REST riêng biệt (<code className="text-neutral-300">GET /movies/1</code> và <code className="text-neutral-300">GET /showtimes/movie/1</code>), GraphQL gom toàn bộ vào <strong>1 HTTP Request duy nhất</strong>.
          </p>
        </div>

        <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-5 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base">Global Exception Handler Chuẩn Spec</h3>
          <p className="text-xs text-neutral-400 leading-relaxed">
            Lớp <code className="text-emerald-300">GlobalGraphQlExceptionHandler</code> tự động bắt các lỗi nghiệp vụ (<code className="text-neutral-300">ResourceNotFoundException</code>, <code className="text-neutral-300">AppException</code>) và chuyển đổi thành cấu trúc <code className="text-emerald-300">GraphQLError</code> chuẩn mực.
          </p>
        </div>
      </div>

      {/* Preset Queries Selector */}
      <div className="space-y-3">
        <label className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-400">
          Chọn Kịch Bản Demo Seminar (Preset Queries)
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PRESET_QUERIES.map((preset) => {
            const isSelected = selectedPreset === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => handleSelectPreset(preset)}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-2 ${
                  isSelected
                    ? 'bg-purple-950/40 border-purple-500 text-white shadow-lg shadow-purple-500/10 ring-1 ring-purple-500/50'
                    : 'bg-neutral-900/60 border-neutral-800 text-neutral-400 hover:border-neutral-700 hover:text-white'
                }`}
              >
                <div>
                  <div className={`font-bold text-sm ${isSelected ? 'text-purple-300' : 'text-neutral-200'}`}>
                    {preset.title}
                  </div>
                  <div className="text-xs text-neutral-400 mt-1 line-clamp-2">
                    {preset.desc}
                  </div>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-mono text-purple-400 font-semibold pt-1">
                  <span>Xem query</span> <ArrowRight className="w-3 h-3" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Query Runner */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Query Editor */}
        <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-5 flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-pulse"></span>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-300">
                GraphQL Query Editor
              </span>
            </div>
            <button
              onClick={() => copyToClipboard(queryText)}
              className="text-xs text-neutral-400 hover:text-white flex items-center gap-1 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" /> Sao chép
            </button>
          </div>

          <textarea
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            rows={14}
            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl p-4 font-mono text-xs text-purple-200 focus:outline-none focus:border-purple-500 leading-relaxed resize-none"
            spellCheck="false"
          />

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-neutral-400 font-mono">
              Phương thức: <strong className="text-white">POST /graphql</strong>
            </span>
            <button
              onClick={handleExecute}
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-purple-600/30 transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Đang thực thi...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  <span>Thực Thi Truy Vấn (Run Query)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Response Viewer */}
        <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-5 flex flex-col space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-300">
                Kết Quả Phản Hồi
              </span>
              {latency !== null && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[11px] font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {latency} ms
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg bg-neutral-950 border border-neutral-800 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                    viewMode === 'table' ? 'bg-purple-600 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <Table2 className="w-3 h-3" /> Dạng Bảng
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('json')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                    viewMode === 'json' ? 'bg-purple-600 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <Braces className="w-3 h-3" /> JSON
                </button>
              </div>
              {response && (
                <button
                  onClick={() => copyToClipboard(JSON.stringify(response, null, 2))}
                  className="text-xs text-neutral-400 hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Sao chép
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-[350px] bg-neutral-950 border border-neutral-800 rounded-xl p-4 overflow-auto font-mono text-xs text-neutral-300 leading-relaxed">
            {loading ? (
              <div className="h-full flex flex-col items-center justify-center text-neutral-500 space-y-2 py-16">
                <RefreshCw className="w-6 h-6 animate-spin text-purple-400" />
                <span>Đang gửi truy vấn tới Spring for GraphQL...</span>
              </div>
            ) : response ? (
              viewMode === 'table' ? (
                renderTableResponse(response)
              ) : (
                <pre className="whitespace-pre-wrap">{JSON.stringify(response, null, 2)}</pre>
              )
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-neutral-500 space-y-2 py-16 text-center">
                <Database className="w-8 h-8 text-neutral-600" />
                <p>Bấm nút <strong>"Thực Thi Truy Vấn"</strong> để kiểm tra dữ liệu trả về từ máy chủ GraphQL.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
