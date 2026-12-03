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
  RefreshCw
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

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const ResultTable = ({ rows }) => {
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row || {})))];

  if (rows.length === 0) {
    return <p className="px-4 py-3 text-sm text-neutral-500">Không có dữ liệu.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max border-collapse text-left text-xs">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column}
                className="border-b border-neutral-700 bg-neutral-900 px-3 py-2 font-semibold text-purple-300"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={row?.id || row?.movieId || row?.showtimeId || rowIndex} className="even:bg-neutral-900/50">
              {columns.map((column) => (
                <td key={column} className="max-w-[360px] border-b border-neutral-800 px-3 py-2 align-top text-neutral-200">
                  <ResultValue value={row?.[column]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const KeyValueTable = ({ value }) => (
  <div className="overflow-x-auto">
    <table className="w-full border-collapse text-left text-xs">
      <tbody>
        {Object.entries(value).map(([key, fieldValue]) => (
          <tr key={key} className="border-b border-neutral-800 last:border-0">
            <th className="w-1/3 px-3 py-2 align-top font-semibold text-purple-300">{key}</th>
            <td className="px-3 py-2 align-top text-neutral-200">
              <ResultValue value={fieldValue} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const ResultValue = ({ value }) => {
  if (value === null || value === undefined) {
    return <span className="text-neutral-500">—</span>;
  }

  if (Array.isArray(value)) {
    if (value.length > 0 && value.every(isRecord)) {
      return (
        <details className="min-w-[180px]">
          <summary className="cursor-pointer select-none text-purple-300 hover:text-purple-200">
            Xem {value.length} mục
          </summary>
          <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-neutral-800">
            <ResultTable rows={value} />
          </div>
        </details>
      );
    }

    return value.length ? value.join(', ') : <span className="text-neutral-500">—</span>;
  }

  if (isRecord(value)) {
    return (
      <details className="min-w-[180px]">
        <summary className="cursor-pointer select-none text-purple-300 hover:text-purple-200">Xem chi tiết</summary>
        <div className="mt-2 rounded-lg border border-neutral-800">
          <KeyValueTable value={value} />
        </div>
      </details>
    );
  }

  if (typeof value === 'boolean') {
    return value ? 'Có' : 'Không';
  }

  return String(value);
};

const GraphQLResults = ({ response }) => {
  const data = response?.data;
  const errors = response?.errors || [];

  return (
    <div className="space-y-4">
      {errors.length > 0 && (
        <div className="space-y-2 rounded-xl border border-red-500/30 bg-red-950/20 p-4">
          <h4 className="flex items-center gap-2 text-sm font-bold text-red-300">
            <AlertTriangle className="h-4 w-4" />
            GraphQL trả về {errors.length} lỗi
          </h4>
          {errors.map((error, index) => (
            <div key={`${error.message}-${index}`} className="text-xs text-red-200">
              <p>{error.message}</p>
              {error.extensions?.errorCode && (
                <p className="mt-1 text-red-300/80">
                  Mã lỗi: {error.extensions.errorCode}
                  {error.extensions.status ? ` · HTTP ${error.extensions.status}` : ''}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {isRecord(data) && Object.entries(data).map(([field, value]) => (
        <section key={field} className="overflow-hidden rounded-xl border border-neutral-800">
          <h4 className="border-b border-neutral-800 bg-neutral-900 px-4 py-2 text-xs font-bold uppercase tracking-wide text-neutral-300">
            {field}
            {Array.isArray(value) && <span className="ml-2 text-neutral-500">({value.length} dòng)</span>}
          </h4>
          {Array.isArray(value) ? (
            value.length > 0 && value.every(isRecord) ? (
              <ResultTable rows={value} />
            ) : (
              <KeyValueTable value={{ kết_quả: value }} />
            )
          ) : isRecord(value) ? (
            <KeyValueTable value={value} />
          ) : (
            <div className="px-4 py-3 text-sm text-neutral-200">{String(value ?? '—')}</div>
          )}
        </section>
      ))}

      {!data && errors.length === 0 && (
        <p className="text-sm text-neutral-500">Truy vấn không trả về dữ liệu.</p>
      )}
    </div>
  );
};

export const SeminarGraphQLStudio = () => {
  const [selectedPreset, setSelectedPreset] = useState(PRESET_QUERIES[0].id);
  const [queryText, setQueryText] = useState(PRESET_QUERIES[0].query);
  const [variablesText, setVariablesText] = useState(PRESET_QUERIES[0].variables);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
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
              href="http://localhost:8088/graphiql"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition-all cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              Mở GraphiQL IDE Độc Lập (/graphiql)
            </a>
            <span className="text-xs text-neutral-400">
              Endpoint: <code className="text-purple-300">http://localhost:8088/graphql</code>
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
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-300">
                Bảng Kết Quả
              </span>
              {latency !== null && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[11px] font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {latency} ms
                </span>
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
              <GraphQLResults response={response} />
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
