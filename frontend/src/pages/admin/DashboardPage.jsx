import React, { useEffect, useState, useMemo } from 'react';
import { adminApi, movieApi, categoryApi } from '../../api';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { TicketPassModal } from '../../components/booking/TicketPassModal';
import { SeminarGraphQLStudio } from '../../components/admin/SeminarGraphQLStudio';
import {
  Film,
  Tag,
  Plus,
  Trash2,
  Edit2,
  Search,
  Filter,
  Calendar,
  Clock,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
  TrendingUp,
  Ticket,
  Video,
  Clapperboard,
  RefreshCw,
  Users,
  ShieldAlert,
  UserCheck,
  UserX,
  Shield,
  Eye,
  CreditCard,
  QrCode,
  Popcorn,
  CheckCircle2
} from 'lucide-react';
import { toast } from 'sonner';

const formatVND = (price) => {
  return new Intl.NumberFormat('vi-VN').format(price || 0) + ' ₫';
};

export const DashboardPage = () => {
  const [activeTab, setActiveTab] = useState('movies'); // 'movies' | 'bookings' | 'categories' | 'add-movie' | 'showtimes' | 'users'
  const [stats, setStats] = useState(null);
  const [movies, setMovies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [bookingStatusFilter, setBookingStatusFilter] = useState('ALL');
  const [bookingSearchQuery, setBookingSearchQuery] = useState('');
  const [selectedBookingModal, setSelectedBookingModal] = useState(null);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Bộ lọc Phim
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  // State cho Quản Lý Thể Loại
  const [newCategory, setNewCategory] = useState({ categoryName: '', description: '' });
  const [editingCategory, setEditingCategory] = useState(null);
  const [savingCategory, setSavingCategory] = useState(false);

  // Form Thêm / Sửa Phim
  const [movieForm, setMovieForm] = useState({
    movieName: '',
    duration: 120,
    director: '',
    actors: '',
    description: '',
    releaseDate: '2026-10-16',
    endDate: '2026-12-31',
    posterUrl: '',
    trailerUrl: '',
    status: 'NOW_SHOWING',
    categoryIds: [],
  });
  const [editingMovieId, setEditingMovieId] = useState(null);
  const [submittingMovie, setSubmittingMovie] = useState(false);

  // Form Xếp Lịch Chiếu
  const [newShowtime, setNewShowtime] = useState({
    movieId: '',
    roomId: 1,
    showDate: new Date().toISOString().split('T')[0],
    startTime: '19:00',
    price: 90000,
    format: '2D',
  });
  const [submittingShowtime, setSubmittingShowtime] = useState(false);
  const [showtimeMovieSearch, setShowtimeMovieSearch] = useState('');

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [statsData, moviesData, categoriesData, usersData, bookingsData] = await Promise.all([
        adminApi.getStats().catch(() => null),
        movieApi.getAll().catch(() => []),
        categoryApi.getAll().catch(() => []),
        adminApi.getUsers().catch(() => []),
        adminApi.getBookings().catch(() => []),
      ]);
      setStats(statsData);
      setMovies(moviesData || []);
      setCategories(categoriesData || []);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setBookings(Array.isArray(bookingsData) ? bookingsData : []);
      if (moviesData && moviesData.length > 0 && !newShowtime.movieId) {
        setNewShowtime((prev) => ({ ...prev, movieId: moviesData[0].movieId }));
      }
    } catch (err) {
      console.error(err);
      toast.error('Lỗi khi tải dữ liệu trang quản trị');
    } finally {
      setLoading(false);
    }
  };

  const loadBookings = async () => {
    try {
      setLoadingBookings(true);
      const [statsData, bookingsData] = await Promise.all([
        adminApi.getStats().catch(() => null),
        adminApi.getBookings().catch(() => []),
      ]);
      if (statsData) setStats(statsData);
      setBookings(Array.isArray(bookingsData) ? bookingsData : []);
    } catch (err) {
      toast.error('Không thể tải danh sách đơn đặt vé');
    } finally {
      setLoadingBookings(false);
    }
  };

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const matchStatus =
        bookingStatusFilter === 'ALL' ||
        (bookingStatusFilter === 'CANCELLED'
          ? b.status === 'CANCELLED' || b.status === 'EXPIRED'
          : b.status === bookingStatusFilter);
      const q = bookingSearchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        String(b.bookingId || '').includes(q) ||
        (b.bookingRef || '').toLowerCase().includes(q) ||
        (b.customerName || '').toLowerCase().includes(q) ||
        (b.customerEmail || '').toLowerCase().includes(q) ||
        (b.customerPhone || '').includes(q) ||
        (b.movieName || '').toLowerCase().includes(q) ||
        (b.transactionId || '').toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [bookings, bookingStatusFilter, bookingSearchQuery]);

  // --- LỌC PHIM THEO THỂ LOẠI & TÌM KIẾM ---
  const filteredMovies = useMemo(() => {
    return movies.filter((m) => {
      // 1. Lọc theo thể loại
      const matchesCategory =
        selectedCategory === 'ALL' ||
        (m.categories && m.categories.includes(selectedCategory));

      // 2. Lọc theo trạng thái
      const matchesStatus =
        statusFilter === 'ALL' || m.status === statusFilter;

      // 3. Lọc theo từ khóa tìm kiếm (tên phim, đạo diễn, diễn viên)
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        m.movieName.toLowerCase().includes(query) ||
        (m.director && m.director.toLowerCase().includes(query)) ||
        (m.actors && m.actors.toLowerCase().includes(query));

      return matchesCategory && matchesStatus && matchesSearch;
    });
  }, [movies, selectedCategory, statusFilter, searchQuery]);

  // Danh sách phim phục vụ tìm kiếm nhanh khi xếp lịch chiếu
  const filteredShowtimeMovies = useMemo(() => {
    const q = showtimeMovieSearch.trim().toLowerCase();
    if (!q) return movies;
    return movies.filter(
      (m) =>
        (m.movieName || '').toLowerCase().includes(q) ||
        String(m.movieId || '').includes(q) ||
        (Array.isArray(m.categories) && m.categories.some((c) => c.toLowerCase().includes(q))) ||
        (m.director || '').toLowerCase().includes(q)
    );
  }, [movies, showtimeMovieSearch]);

  const selectedShowtimeMovie = useMemo(() => {
    return movies.find((m) => String(m.movieId) === String(newShowtime.movieId)) || null;
  }, [movies, newShowtime.movieId]);

  // Phân trang
  const totalPages = Math.ceil(filteredMovies.length / itemsPerPage) || 1;
  const paginatedMovies = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredMovies.slice(start, start + itemsPerPage);
  }, [filteredMovies, currentPage]);

  // Đếm số phim theo từng thể loại
  const categoryCountMap = useMemo(() => {
    const map = {};
    movies.forEach((m) => {
      if (m.categories && Array.isArray(m.categories)) {
        m.categories.forEach((cat) => {
          map[cat] = (map[cat] || 0) + 1;
        });
      }
    });
    return map;
  }, [movies]);

  // --- THAO TÁC THỂ LOẠI (CATEGORY CRUD) ---
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.categoryName.trim()) {
      toast.error('Vui lòng nhập tên thể loại');
      return;
    }
    try {
      setSavingCategory(true);
      await categoryApi.create(newCategory);
      toast.success(`Đã thêm thể loại "${newCategory.categoryName}" thành công!`);
      setNewCategory({ categoryName: '', description: '' });
      const updatedCats = await categoryApi.getAll();
      setCategories(updatedCats || []);
    } catch (err) {
      toast.error(err.message || 'Lỗi thêm thể loại');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleUpdateCategory = async (e) => {
    e.preventDefault();
    if (!editingCategory || !editingCategory.categoryName.trim()) return;
    try {
      setSavingCategory(true);
      await categoryApi.update(editingCategory.categoryId, editingCategory);
      toast.success('Cập nhật thể loại thành công!');
      setEditingCategory(null);
      const [updatedCats, updatedMovies] = await Promise.all([
        categoryApi.getAll(),
        movieApi.getAll(),
      ]);
      setCategories(updatedCats || []);
      setMovies(updatedMovies || []);
    } catch (err) {
      toast.error(err.message || 'Lỗi cập nhật thể loại');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa thể loại "${cat.categoryName}"?`)) return;
    try {
      await categoryApi.delete(cat.categoryId);
      toast.success('Đã xóa thể loại thành công');
      const [updatedCats, updatedMovies] = await Promise.all([
        categoryApi.getAll(),
        movieApi.getAll(),
      ]);
      setCategories(updatedCats || []);
      setMovies(updatedMovies || []);
      if (selectedCategory === cat.categoryName) {
        setSelectedCategory('ALL');
      }
    } catch (err) {
      toast.error(err.message || 'Không thể xóa thể loại này');
    }
  };

  // --- THAO TÁC PHIM (MOVIE CRUD) ---
  const handleSaveMovie = async (e) => {
    e.preventDefault();
    try {
      setSubmittingMovie(true);
      const payload = {
        ...movieForm,
        duration: Number(movieForm.duration),
      };

      if (editingMovieId) {
        await adminApi.updateMovie(editingMovieId, payload);
        toast.success(`Đã cập nhật phim "${movieForm.movieName}" thành công!`);
      } else {
        await adminApi.createMovie(payload);
        toast.success(`Đã thêm phim mới "${movieForm.movieName}" thành công!`);
      }

      resetMovieForm();
      setActiveTab('movies');
      loadDashboard();
    } catch (err) {
      toast.error(err.message || 'Lỗi lưu thông tin phim');
    } finally {
      setSubmittingMovie(false);
    }
  };

  const handleStartEditMovie = (m) => {
    // Tìm các ID thể loại tương ứng
    const matchedCategoryIds = categories
      .filter((c) => m.categories && m.categories.includes(c.categoryName))
      .map((c) => c.categoryId);

    setMovieForm({
      movieName: m.movieName,
      duration: m.duration || 120,
      director: m.director || '',
      actors: m.actors || '',
      description: m.description || '',
      releaseDate: m.releaseDate || '2026-10-16',
      endDate: m.endDate || '2026-12-31',
      posterUrl: m.posterUrl || '',
      trailerUrl: m.trailerUrl || '',
      status: m.status || 'NOW_SHOWING',
      categoryIds: matchedCategoryIds,
    });
    setEditingMovieId(m.movieId);
    setActiveTab('add-movie');
    window.scrollTo({ top: 350, behavior: 'smooth' });
  };

  const resetMovieForm = () => {
    setMovieForm({
      movieName: '',
      duration: 120,
      director: '',
      actors: '',
      description: '',
      releaseDate: '2026-10-16',
      endDate: '2026-12-31',
      posterUrl: '',
      trailerUrl: '',
      status: 'NOW_SHOWING',
      categoryIds: [],
    });
    setEditingMovieId(null);
  };

  const handleDeleteMovie = async (id, title) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa bộ phim "${title}" (ID: #${id})?`)) return;
    try {
      await adminApi.deleteMovie(id);
      toast.success('Đã xóa phim thành công');
      loadDashboard();
    } catch (err) {
      toast.error(err.message || 'Lỗi xóa phim');
    }
  };

  const toggleCategorySelection = (catId) => {
    setMovieForm((prev) => {
      const exists = prev.categoryIds.includes(catId);
      const nextIds = exists
        ? prev.categoryIds.filter((id) => id !== catId)
        : [...prev.categoryIds, catId];
      return { ...prev, categoryIds: nextIds };
    });
  };

  // --- THAO TÁC QUẢN LÝ PHÂN QUYỀN NGƯỜI DÙNG (RBAC) ---
  const loadUsers = async () => {
    try {
      setLoadingUsers(true);
      const data = await adminApi.getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Lỗi khi tải danh sách người dùng:', err);
      toast.error('Không thể tải danh sách người dùng');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleUpdateUserRole = async (userId, newRole) => {
    try {
      setUpdatingUserId(userId);
      await adminApi.updateUserRole(userId, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.userId === userId ? { ...u, role: newRole } : u))
      );
      toast.success(`Đã phân quyền thành công tài khoản sang vai trò: ${newRole}!`);
    } catch (err) {
      toast.error(err.message || 'Lỗi khi cập nhật phân quyền');
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleToggleUserStatus = async (userId, currentStatus) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      setUpdatingUserId(userId);
      await adminApi.updateUserStatus(userId, nextStatus);
      setUsers((prev) =>
        prev.map((u) => (u.userId === userId ? { ...u, status: nextStatus } : u))
      );
      toast.success(`Đã chuyển trạng thái tài khoản thành: ${nextStatus}!`);
    } catch (err) {
      toast.error(err.message || 'Lỗi khi cập nhật trạng thái');
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleDeleteUser = async (userId, username) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản "${username}" không?`)) {
      return;
    }
    try {
      await adminApi.deleteUser(userId);
      setUsers((prev) => prev.filter((u) => u.userId !== userId));
      toast.success(`Đã xóa tài khoản "${username}" thành công!`);
    } catch (err) {
      toast.error(err.message || 'Không thể xóa tài khoản này');
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchRole = userRoleFilter === 'ALL' || u.role === userRoleFilter;
      const q = userSearchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        (u.fullName || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').includes(q);
      return matchRole && matchSearch;
    });
  }, [users, userRoleFilter, userSearchQuery]);

  // --- THAO TÁC XẾP LỊCH CHIẾU ---
  const handleAddShowtime = async (e) => {
    e.preventDefault();
    try {
      setSubmittingShowtime(true);
      const formattedStartTime = newShowtime.startTime
        ? (newShowtime.startTime.length === 5 ? `${newShowtime.startTime}:00` : newShowtime.startTime)
        : '19:00:00';

      await adminApi.createShowtime({
        movieId: Number(newShowtime.movieId),
        roomId: Number(newShowtime.roomId),
        showDate: newShowtime.showDate,
        startTime: formattedStartTime,
        price: Number(newShowtime.price),
        format: newShowtime.format,
      });
      toast.success(`Xếp lịch chiếu thành công cho ngày ${newShowtime.showDate}!`);
    } catch (err) {
      toast.error(err.message || 'Lỗi xếp lịch chiếu');
    } finally {
      setSubmittingShowtime(false);
    }
  };

  if (loading) return <LoadingSpinner message="Đang tải dữ liệu quản trị..." />;

  return (
    <div className="min-h-screen bg-[#0b0c10] text-neutral-100 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-neutral-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase bg-amber-400/20 text-amber-400 border border-amber-400/30 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                HỆ THỐNG QUẢN TRỊ CINEPRIME
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-display">
              Bảng Điều Khiển & Quản Lý Phim
            </h1>
            <p className="text-sm text-neutral-400 mt-1">
              Quản lý danh mục phim, phân loại theo thể loại, điều phối lịch chiếu và theo dõi doanh thu rạp.
            </p>
          </div>

          <button
            onClick={loadDashboard}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-300 hover:text-white hover:border-neutral-700 transition-colors text-sm font-medium self-start md:self-auto cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Làm mới dữ liệu
          </button>
        </div>

        {/* 4 CARDS THỐNG KÊ DOANH THU */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-[#0f1117]/80 backdrop-blur-md border border-neutral-800 rounded-2xl p-6 relative overflow-hidden group hover:border-amber-400/40 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-neutral-400 uppercase tracking-wider">DOANH THU ĐÃ THU</p>
                <h3 className="text-2xl font-extrabold text-amber-400 font-mono mt-1">
                  {stats?.totalRevenue ? stats.totalRevenue.toLocaleString() : 0} đ
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-[#0f1117]/80 backdrop-blur-md border border-neutral-800 rounded-2xl p-6 relative overflow-hidden group hover:border-emerald-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-neutral-400 uppercase tracking-wider">TỔNG VÉ ĐÃ BÁN</p>
                <h3 className="text-2xl font-extrabold text-emerald-400 font-mono mt-1">
                  {stats?.totalTicketsSold || 0} vé
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Ticket className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-[#0f1117]/80 backdrop-blur-md border border-neutral-800 rounded-2xl p-6 relative overflow-hidden group hover:border-blue-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-neutral-400 uppercase tracking-wider">TỔNG SỐ PHIM</p>
                <h3 className="text-2xl font-extrabold text-blue-400 font-mono mt-1">
                  {movies.length} phim
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                <Film className="w-6 h-6" />
              </div>
            </div>
          </div>

          <div className="bg-[#0f1117]/80 backdrop-blur-md border border-neutral-800 rounded-2xl p-6 relative overflow-hidden group hover:border-purple-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-neutral-400 uppercase tracking-wider">ĐƠN ĐÃ THANH TOÁN</p>
                <h3 className="text-2xl font-extrabold text-purple-400 font-mono mt-1">
                  {bookings.filter((b) => b.status === 'PAID').length} / {bookings.length} đơn
                </h3>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                <CreditCard className="w-6 h-6" />
              </div>
            </div>
          </div>
        </div>

        {/* BẢNG ĐƠN CHUYỂN KHOẢN MỚI NHẤT Ở ĐẦU TRANG ADMIN */}
        {activeTab !== 'bookings' && (
          <div className="bg-[#0f1117] border border-neutral-800 rounded-2xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Đơn Đặt Vé & Chuyển Khoản Mới Nhất</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      Real-time
                    </span>
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    Hiển thị 5 giao dịch đặt vé mới nhất của khách hàng trên hệ thống
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loadBookings}
                  disabled={loadingBookings}
                  className="px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-300 hover:text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingBookings ? 'animate-spin' : ''}`} />
                  <span>Làm mới</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('bookings')}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-xs font-bold cursor-pointer transition-colors"
                >
                  Xem tất cả ({bookings.length} đơn) →
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-950/70 text-neutral-400 font-mono uppercase text-[10px] border-b border-neutral-800">
                  <tr>
                    <th className="py-2.5 px-4">Mã Đơn</th>
                    <th className="py-2.5 px-4">Khách Hàng</th>
                    <th className="py-2.5 px-4">Phim & Ghế</th>
                    <th className="py-2.5 px-4">Bắp Nước</th>
                    <th className="py-2.5 px-4">Số Tiền & Kênh TT</th>
                    <th className="py-2.5 px-4 text-center">Trạng Thái</th>
                    <th className="py-2.5 px-4 text-right">Vé QR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/70 text-neutral-200">
                  {bookings.slice(0, 5).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-neutral-500 font-mono">
                        Chưa có đơn đặt vé nào phát sinh
                      </td>
                    </tr>
                  ) : (
                    bookings.slice(0, 5).map((b) => (
                      <tr key={b.bookingId} className="hover:bg-neutral-900/50 transition-colors">
                        <td className="py-2.5 px-4 font-mono font-bold text-amber-400">
                          #{b.bookingRef || `BK${String(b.bookingId).padStart(6, '0')}`}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-white">{b.customerName || 'Khách hàng'}</div>
                          <div className="text-[11px] text-neutral-400 font-mono">{b.customerEmail || ''}</div>
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-white line-clamp-1 max-w-[200px]">{b.movieName}</div>
                          <div className="text-[11px] text-rose-400 font-mono font-bold">
                            Ghế: {b.tickets?.map((t) => t.seatCode).join(', ') || 'N/A'}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-[11px] font-mono text-neutral-300">
                          {b.foods && b.foods.length > 0
                            ? b.foods.map((f) => `${f.quantity}x ${f.foodName}`).join(', ')
                            : '—'}
                        </td>
                        <td className="py-2.5 px-4 font-mono">
                          <div className="font-bold text-amber-400">{formatVND(b.totalAmount)}</div>
                          <div className="text-[10px] text-neutral-400">
                            {b.paymentMethod === 'BANKING' || b.paymentMethod === 'PAYOS'
                              ? 'VietQR (PayOS)'
                              : b.paymentMethod || 'Chưa chọn'}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          {b.status === 'PAID' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                              ✓ ĐÃ NHẬN TIỀN
                            </span>
                          ) : b.status === 'PENDING' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                              ⏱ CHỜ TT
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-neutral-800 text-neutral-400 border border-neutral-700">
                              {b.status}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedBookingModal(b)}
                            className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-amber-400 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Xem QR</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TABS ĐIỀU HƯỚNG */}
        <div className="flex flex-wrap items-center gap-2 border-b border-neutral-800 pb-2">
          <button
            onClick={() => setActiveTab('movies')}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
              activeTab === 'movies'
                ? 'bg-amber-400 text-neutral-950 shadow-lg shadow-amber-400/20'
                : 'bg-neutral-900/60 text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Clapperboard className="w-4 h-4" />
            <span>Quản Lý Phim Theo Thể Loại ({movies.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('bookings');
              loadBookings();
            }}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
              activeTab === 'bookings'
                ? 'bg-amber-400 text-neutral-950 shadow-lg shadow-amber-400/20'
                : 'bg-neutral-900/60 text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Ticket className="w-4 h-4" />
            <span>Quản Lý Đơn Hàng ({bookings.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
              activeTab === 'categories'
                ? 'bg-amber-400 text-neutral-950 shadow-lg shadow-amber-400/20'
                : 'bg-neutral-900/60 text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Quản Lý Thể Loại ({categories.length})</span>
          </button>

          <button
            onClick={() => {
              resetMovieForm();
              setActiveTab('add-movie');
            }}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
              activeTab === 'add-movie'
                ? 'bg-amber-400 text-neutral-950 shadow-lg shadow-amber-400/20'
                : 'bg-neutral-900/60 text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{editingMovieId ? 'Cập Nhật Phim' : 'Thêm Phim Mới'}</span>
          </button>

          <button
            onClick={() => setActiveTab('showtimes')}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
              activeTab === 'showtimes'
                ? 'bg-amber-400 text-neutral-950 shadow-lg shadow-amber-400/20'
                : 'bg-neutral-900/60 text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Xếp Lịch Chiếu</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('users');
              loadUsers();
            }}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
              activeTab === 'users'
                ? 'bg-amber-400 text-neutral-950 shadow-lg shadow-amber-400/20'
                : 'bg-neutral-900/60 text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Phân Quyền & Người Dùng ({users.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('graphql')}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
              activeTab === 'graphql'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30 ring-1 ring-purple-400'
                : 'bg-purple-950/30 text-purple-300 hover:text-white hover:bg-purple-900/40 border border-purple-500/20'
            }`}
          >
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>Seminar GraphQL Studio</span>
          </button>
        </div>

        {/* ======================================================== */}
        {/* TAB 1: QUẢN LÝ PHIM THEO THỂ LOẠI                        */}
        {/* ======================================================== */}
        {activeTab === 'movies' && (
          <div className="space-y-6 animate-fade-in">
            {/* THANH LỌC THỂ LOẠI (GENRE FILTER PILLS) */}
            <div className="bg-[#0f1117] border border-neutral-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-400">
                  <Filter className="w-4 h-4" />
                  <span>LỌC PHIM THEO THỂ LOẠI:</span>
                </div>
                <span className="text-xs text-neutral-500 font-mono">
                  Hiển thị {filteredMovies.length} / {movies.length} phim
                </span>
              </div>

              {/* Danh sách Pill thể loại */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    setSelectedCategory('ALL');
                    setCurrentPage(1);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedCategory === 'ALL'
                      ? 'bg-amber-400 text-neutral-950 shadow-md shadow-amber-400/20 scale-105'
                      : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800 border border-neutral-800'
                  }`}
                >
                  Tất Cả ({movies.length})
                </button>

                {categories.map((cat) => {
                  const count = categoryCountMap[cat.categoryName] || 0;
                  const isSelected = selectedCategory === cat.categoryName;
                  return (
                    <button
                      key={cat.categoryId}
                      onClick={() => {
                        setSelectedCategory(cat.categoryName);
                        setCurrentPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-amber-400 text-neutral-950 font-bold shadow-md shadow-amber-400/20 scale-105'
                          : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white border border-neutral-800'
                      }`}
                    >
                      <span>{cat.categoryName}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                          isSelected
                            ? 'bg-neutral-950/20 text-neutral-950 font-bold'
                            : 'bg-neutral-800 text-neutral-400'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* THANH TÌM KIẾM VÀ LỌC TRẠNG THÁI */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-neutral-800/80">
                <div className="relative md:col-span-2">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Tìm kiếm phim theo tên, đạo diễn hoặc diễn viên..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full pl-10 pr-4 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400 transition-colors"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-neutral-300 focus:outline-none focus:border-amber-400"
                  >
                    <option value="ALL">Tất cả trạng thái</option>
                    <option value="NOW_SHOWING">Đang chiếu (NOW_SHOWING)</option>
                    <option value="COMING_SOON">Sắp chiếu (COMING_SOON)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* DANH SÁCH BẢNG / CARDS PHIM */}
            {filteredMovies.length === 0 ? (
              <div className="bg-[#0f1117] border border-neutral-800 rounded-2xl p-12 text-center">
                <Film className="w-12 h-12 text-neutral-600 mx-auto mb-3" />
                <h4 className="text-base font-bold text-neutral-300">Không tìm thấy phim phù hợp</h4>
                <p className="text-xs text-neutral-500 mt-1">
                  Hãy thử chọn thể loại khác hoặc xóa từ khóa tìm kiếm.
                </p>
                <button
                  onClick={() => {
                    setSelectedCategory('ALL');
                    setSearchQuery('');
                    setStatusFilter('ALL');
                  }}
                  className="mt-4 px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-bold transition-all"
                >
                  Xóa bộ lọc
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginatedMovies.map((m) => (
                  <div
                    key={m.movieId}
                    className="bg-[#0f1117] border border-neutral-800/80 rounded-2xl p-4 flex gap-4 hover:border-neutral-700 transition-all group relative overflow-hidden"
                  >
                    {/* Poster */}
                    <img
                      src={m.posterUrl || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=300'}
                      alt={m.movieName}
                      className="w-20 h-28 object-cover rounded-xl shrink-0 bg-neutral-900 border border-neutral-800 shadow-md"
                    />

                    {/* Info */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase ${
                              m.status === 'NOW_SHOWING'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                                : 'bg-amber-400/10 text-amber-400 border border-amber-400/30'
                            }`}
                          >
                            {m.status === 'NOW_SHOWING' ? 'ĐANG CHIẾU' : 'SẮP CHIẾU'}
                          </span>
                          <span className="text-neutral-500 text-xs font-mono">#{m.movieId}</span>
                        </div>

                        <h4 className="text-sm font-bold text-white truncate font-display group-hover:text-amber-400 transition-colors">
                          {m.movieName}
                        </h4>

                        <p className="text-[11px] text-neutral-400 mt-0.5">
                          {m.duration} phút • {m.releaseDate || 'Chưa rõ'}
                        </p>

                        {/* Thể loại tags */}
                        <div className="flex flex-wrap gap-1 mt-2">
                          {m.categories && m.categories.length > 0 ? (
                            m.categories.map((cat, i) => (
                              <span
                                key={i}
                                className="px-1.5 py-0.5 rounded-md bg-neutral-900 border border-neutral-800 text-[10px] text-neutral-300 font-mono"
                              >
                                #{cat}
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] text-neutral-600 italic">Chưa gán thể loại</span>
                          )}
                        </div>
                      </div>

                      {/* Nút hành động */}
                      <div className="flex items-center gap-2 mt-3 pt-2 border-t border-neutral-800/60">
                        <button
                          onClick={() => handleStartEditMovie(m)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-amber-400 border border-neutral-800 text-xs font-medium transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Sửa</span>
                        </button>
                        <button
                          onClick={() => handleDeleteMovie(m.movieId, m.movieName)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/20 hover:bg-rose-950/50 text-rose-400 border border-rose-900/30 text-xs font-medium transition-colors cursor-pointer ml-auto"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* PHÂN TRANG */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-neutral-800">
                <span className="text-xs text-neutral-500 font-mono">
                  Trang {currentPage} / {totalPages} (Tổng số {filteredMovies.length} phim)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-2 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-bold font-mono px-3 py-1 bg-amber-400 text-neutral-950 rounded-lg">
                    {currentPage}
                  </span>
                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-2 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: QUẢN LÝ THỂ LOẠI (CATEGORY MANAGEMENT)            */}
        {/* ======================================================== */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
            {/* Cột 1: Form Thêm / Sửa Thể Loại */}
            <div className="bg-[#0f1117] border border-neutral-800 rounded-2xl p-6 h-fit">
              <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
                <Tag className="w-5 h-5 text-amber-400" />
                <span>{editingCategory ? 'Chỉnh Sửa Thể Loại' : 'Thêm Thể Loại Mới'}</span>
              </h3>

              <form onSubmit={editingCategory ? handleUpdateCategory : handleCreateCategory} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                    Tên thể loại *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Viễn tưởng, Kinh dị, Anime..."
                    value={editingCategory ? editingCategory.categoryName : newCategory.categoryName}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (editingCategory) {
                        setEditingCategory({ ...editingCategory, categoryName: val });
                      } else {
                        setNewCategory({ ...newCategory, categoryName: val });
                      }
                    }}
                    className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                    Mô tả thể loại
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Mô tả ngắn gọn về đặc trưng của thể loại phim..."
                    value={editingCategory ? editingCategory.description : newCategory.description}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (editingCategory) {
                        setEditingCategory({ ...editingCategory, description: val });
                      } else {
                        setNewCategory({ ...newCategory, description: val });
                      }
                    }}
                    className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={savingCategory}
                    className="flex-1 py-3 px-4 bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold text-sm rounded-xl transition-all cursor-pointer shadow-lg shadow-amber-400/20 disabled:opacity-50"
                  >
                    {savingCategory
                      ? 'Đang xử lý...'
                      : editingCategory
                      ? 'Cập Nhật Thể Loại'
                      : 'Thêm Thể Loại'}
                  </button>

                  {editingCategory && (
                    <button
                      type="button"
                      onClick={() => setEditingCategory(null)}
                      className="px-4 py-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-sm font-bold rounded-xl transition-all cursor-pointer"
                    >
                      Hủy
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Cột 2 & 3: Bảng Danh Sách Thể Loại */}
            <div className="lg:col-span-2 bg-[#0f1117] border border-neutral-800 rounded-2xl p-6">
              <div className="flex items-center justify-between pb-4 border-b border-neutral-800 mb-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-amber-400" />
                  <span>Danh Sách Thể Loại Hiện Có ({categories.length})</span>
                </h3>
                <span className="text-xs text-neutral-400 font-mono">Bảng categories CSDL</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-800 text-neutral-500 text-xs font-mono uppercase">
                      <th className="py-3 px-3">ID</th>
                      <th className="py-3 px-3">Tên Thể Loại</th>
                      <th className="py-3 px-3">Mô Tả</th>
                      <th className="py-3 px-3 text-center">Số Phim</th>
                      <th className="py-3 px-3 text-right">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/60">
                    {categories.map((cat) => {
                      const count = categoryCountMap[cat.categoryName] || 0;
                      return (
                        <tr key={cat.categoryId} className="hover:bg-neutral-900/40 transition-colors">
                          <td className="py-3.5 px-3 font-mono text-neutral-500 text-xs">
                            #{cat.categoryId}
                          </td>
                          <td className="py-3.5 px-3 font-bold text-white">
                            <span className="inline-flex items-center gap-1.5">
                              <Tag className="w-3.5 h-3.5 text-amber-400" />
                              {cat.categoryName}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-neutral-400 text-xs max-w-xs truncate">
                            {cat.description || '—'}
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <span className="px-2.5 py-1 rounded-full bg-neutral-900 border border-neutral-700 text-amber-400 text-xs font-mono font-bold">
                              {count} phim
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => setEditingCategory(cat)}
                                className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-amber-400 border border-neutral-800 transition-colors cursor-pointer"
                                title="Chỉnh sửa thể loại"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteCategory(cat)}
                                className="p-1.5 rounded-lg bg-rose-950/20 hover:bg-rose-950/50 text-rose-400 border border-rose-900/30 transition-colors cursor-pointer"
                                title="Xóa thể loại"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: THÊM / CẬP NHẬT PHIM VỚI CHỌN NHIỀU THỂ LOẠI     */}
        {/* ======================================================== */}
        {activeTab === 'add-movie' && (
          <div className="bg-[#0f1117] border border-neutral-800 rounded-2xl p-6 sm:p-8 animate-fade-in max-w-4xl mx-auto">
            <div className="flex items-center justify-between pb-6 border-b border-neutral-800 mb-6">
              <div>
                <h3 className="text-xl font-extrabold text-white font-display">
                  {editingMovieId ? `Cập Nhật Phim: #${editingMovieId}` : 'Thêm Phim Mới Vào Rạp'}
                </h3>
                <p className="text-xs text-neutral-400 mt-1">
                  Nhập thông tin phim, chọn các thể loại phim liên kết và thiết lập trạng thái phát hành.
                </p>
              </div>

              {editingMovieId && (
                <button
                  type="button"
                  onClick={resetMovieForm}
                  className="px-3.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-xl text-xs font-bold transition-all"
                >
                  Tạo phim mới thay vì sửa
                </button>
              )}
            </div>

            <form onSubmit={handleSaveMovie} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="sm:col-span-2 space-y-4">
                  <div>
                    <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                      Tên phim *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="VD: Avatar 3: Lửa & Tro Tàn..."
                      value={movieForm.movieName}
                      onChange={(e) => setMovieForm({ ...movieForm, movieName: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                        Thời lượng (phút) *
                      </label>
                      <input
                        type="number"
                        required
                        value={movieForm.duration}
                        onChange={(e) => setMovieForm({ ...movieForm, duration: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                        Trạng thái *
                      </label>
                      <select
                        value={movieForm.status}
                        onChange={(e) => setMovieForm({ ...movieForm, status: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-400"
                      >
                        <option value="NOW_SHOWING">ĐANG CHIẾU (NOW_SHOWING)</option>
                        <option value="COMING_SOON">SẮP CHIẾU (COMING_SOON)</option>
                        <option value="ENDED">ĐÃ NGỪNG CHIẾU (ENDED)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                        Đạo diễn
                      </label>
                      <input
                        type="text"
                        placeholder="VD: Christopher Nolan..."
                        value={movieForm.director}
                        onChange={(e) => setMovieForm({ ...movieForm, director: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                        Diễn viên
                      </label>
                      <input
                        type="text"
                        placeholder="VD: Cillian Murphy, Tom Hardy..."
                        value={movieForm.actors}
                        onChange={(e) => setMovieForm({ ...movieForm, actors: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Poster Preview */}
                <div className="flex flex-col items-center justify-center p-4 bg-neutral-900/50 border border-neutral-800 rounded-2xl">
                  <span className="text-xs font-mono text-neutral-400 mb-2 uppercase">Poster Preview</span>
                  {movieForm.posterUrl ? (
                    <img
                      src={movieForm.posterUrl}
                      alt="Poster Preview"
                      className="w-28 h-40 object-cover rounded-xl border border-neutral-700 shadow-md mb-2"
                      onError={(e) => (e.target.src = 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=300')}
                    />
                  ) : (
                    <div className="w-28 h-40 rounded-xl border border-dashed border-neutral-700 flex items-center justify-center text-neutral-600 mb-2">
                      <Film className="w-8 h-8" />
                    </div>
                  )}
                  <input
                    type="url"
                    placeholder="URL ảnh poster..."
                    value={movieForm.posterUrl}
                    onChange={(e) => setMovieForm({ ...movieForm, posterUrl: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-neutral-900 border border-neutral-800 rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* CHỌN NHIỀU THỂ LOẠI (MULTI-CATEGORY SELECTION) */}
              <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-xs font-bold text-amber-400 font-mono uppercase flex items-center gap-1.5">
                    <Tag className="w-4 h-4" />
                    <span>CHỌN THỂ LOẠI CHO PHIM (CHỌN NHIỀU):</span>
                  </label>
                  <span className="text-xs text-neutral-400">
                    Đã chọn {movieForm.categoryIds.length} thể loại
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const isChecked = movieForm.categoryIds.includes(cat.categoryId);
                    return (
                      <button
                        type="button"
                        key={cat.categoryId}
                        onClick={() => toggleCategorySelection(cat.categoryId)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                          isChecked
                            ? 'bg-amber-400 text-neutral-950 font-bold shadow-md shadow-amber-400/20'
                            : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800 border border-neutral-700'
                        }`}
                      >
                        {isChecked ? <Check className="w-3.5 h-3.5" /> : null}
                        <span>{cat.categoryName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                    Ngày khởi chiếu
                  </label>
                  <input
                    type="date"
                    value={movieForm.releaseDate}
                    onChange={(e) => setMovieForm({ ...movieForm, releaseDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                    Trailer URL (YouTube)
                  </label>
                  <input
                    type="url"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={movieForm.trailerUrl}
                    onChange={(e) => setMovieForm({ ...movieForm, trailerUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                  Tóm tắt nội dung phim
                </label>
                <textarea
                  rows={4}
                  placeholder="Cốt truyện, bối cảnh điện ảnh và thông điệp của bộ phim..."
                  value={movieForm.description}
                  onChange={(e) => setMovieForm({ ...movieForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex gap-4 pt-4 border-t border-neutral-800">
                <button
                  type="submit"
                  disabled={submittingMovie}
                  className="flex-1 py-3.5 px-6 rounded-xl font-bold text-sm text-neutral-950 bg-amber-400 hover:bg-amber-300 transition-all shadow-xl shadow-amber-400/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {submittingMovie
                      ? 'Đang lưu phim...'
                      : editingMovieId
                      ? 'Cập Nhật Phim'
                      : 'Hoàn Tất Thêm Phim'}
                  </span>
                </button>

                {editingMovieId && (
                  <button
                    type="button"
                    onClick={() => {
                      resetMovieForm();
                      setActiveTab('movies');
                    }}
                    className="px-6 py-3.5 rounded-xl font-bold text-sm bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-all cursor-pointer"
                  >
                    Hủy Bỏ
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: XẾP LỊCH CHIẾU                                    */}
        {/* ======================================================== */}
        {activeTab === 'showtimes' && (
          <div className="bg-[#0f1117] border border-neutral-800 rounded-2xl p-6 sm:p-8 animate-fade-in max-w-2xl mx-auto">
            <div className="flex items-center gap-3 pb-6 border-b border-neutral-800 mb-6">
              <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-white font-display">Xếp Lịch Suất Chiếu Mới</h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Tạo suất chiếu cho bộ phim tại các phòng chiếu rạp (2D, IMAX Laser, Dolby Atmos).
                </p>
              </div>
            </div>

            <form onSubmit={handleAddShowtime} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-mono text-neutral-400 uppercase">
                    Chọn phim chiếu *
                  </label>
                  <span className="text-[11px] font-mono text-neutral-500">
                    {filteredShowtimeMovies.length}/{movies.length} phim
                  </span>
                </div>

                {/* Ô tìm kiếm phim theo tên để xếp lịch nhanh */}
                <div className="relative mb-2">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Gõ tên phim để lọc nhanh... (ví dụ: Mai, Conan, Dune...)"
                    value={showtimeMovieSearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setShowtimeMovieSearch(val);
                      const q = val.trim().toLowerCase();
                      if (q) {
                        const matched = movies.filter(
                          (m) =>
                            (m.movieName || '').toLowerCase().includes(q) ||
                            String(m.movieId || '').includes(q) ||
                            (Array.isArray(m.categories) && m.categories.some((c) => c.toLowerCase().includes(q)))
                        );
                        if (matched.length > 0 && !matched.some((m) => String(m.movieId) === String(newShowtime.movieId))) {
                          setNewShowtime((prev) => ({ ...prev, movieId: matched[0].movieId }));
                        }
                      }
                    }}
                    className="w-full pl-9 pr-8 py-2 bg-neutral-900 border border-neutral-700/80 focus:border-amber-400 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none transition-colors shadow-inner"
                  />
                  {showtimeMovieSearch && (
                    <button
                      type="button"
                      onClick={() => setShowtimeMovieSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
                      title="Xóa tìm kiếm"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Dropdown danh sách phim đã được lọc */}
                <select
                  value={newShowtime.movieId}
                  onChange={(e) => setNewShowtime({ ...newShowtime, movieId: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {filteredShowtimeMovies.length === 0 ? (
                    <option value="" disabled>
                      Không tìm thấy phim nào khớp với "{showtimeMovieSearch}"
                    </option>
                  ) : (
                    filteredShowtimeMovies.map((m) => (
                      <option key={m.movieId} value={m.movieId}>
                        #{m.movieId} - {m.movieName} ({m.duration}p) {m.status === 'NOW_SHOWING' ? '🟢 Đang chiếu' : '🟡 Sắp chiếu'}
                      </option>
                    ))
                  )}
                </select>

                {/* Thẻ xem trước thông tin phim đã chọn */}
                {selectedShowtimeMovie && (
                  <div className="mt-2.5 p-3 rounded-xl bg-neutral-900/70 border border-neutral-800/80 flex items-center gap-3">
                    <img
                      src={selectedShowtimeMovie.posterUrl || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=300'}
                      alt={selectedShowtimeMovie.movieName}
                      className="w-11 h-16 rounded-lg object-cover border border-neutral-700/50 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-amber-400">
                          ID: #{selectedShowtimeMovie.movieId}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold border ${
                            selectedShowtimeMovie.status === 'NOW_SHOWING'
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          }`}
                        >
                          {selectedShowtimeMovie.status === 'NOW_SHOWING' ? 'Đang Chiếu' : 'Sắp Chiếu'}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-white truncate mt-0.5">
                        {selectedShowtimeMovie.movieName}
                      </h4>
                      <p className="text-[11px] text-neutral-400 font-mono">
                        Thời lượng: <span className="text-neutral-200">{selectedShowtimeMovie.duration} phút</span>
                        {selectedShowtimeMovie.categories && selectedShowtimeMovie.categories.length > 0 && (
                          <span> · {selectedShowtimeMovie.categories.slice(0, 2).join(', ')}</span>
                        )}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                    Phòng chiếu *
                  </label>
                  <select
                    value={newShowtime.roomId}
                    onChange={(e) => setNewShowtime({ ...newShowtime, roomId: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value={1}>Phòng 01 - VIP Digital (Landmark Q1)</option>
                    <option value={2}>Phòng 02 - IMAX Laser (Landmark Q1)</option>
                    <option value={3}>Phòng 03 - Dolby Atmos (Mega Mall)</option>
                    <option value={4}>Phòng 04 - Standard 2D (Mega Mall)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                    Định dạng chiếu *
                  </label>
                  <select
                    value={newShowtime.format}
                    onChange={(e) => setNewShowtime({ ...newShowtime, format: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="2D">Chuẩn 2D Digital</option>
                    <option value="3D">Chuẩn 3D Digital</option>
                    <option value="IMAX 2D">IMAX Laser 2D</option>
                    <option value="Dolby Atmos">Dolby Atmos Surround</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                    Ngày chiếu *
                  </label>
                  <input
                    type="date"
                    required
                    style={{ colorScheme: 'dark' }}
                    value={newShowtime.showDate}
                    onChange={(e) => setNewShowtime({ ...newShowtime, showDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-400 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                    Giờ chiếu bắt đầu *
                  </label>
                  <input
                    type="time"
                    required
                    style={{ colorScheme: 'dark' }}
                    value={newShowtime.startTime}
                    onChange={(e) => setNewShowtime({ ...newShowtime, startTime: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-400 font-mono text-center tracking-wider text-base font-bold"
                  />
                  {/* Các mốc giờ chiếu phổ biến tại rạp */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <span className="text-[10px] text-neutral-500 font-mono">Gợi ý nhanh:</span>
                    {['09:30', '13:00', '15:30', '18:00', '19:30', '21:00', '22:30'].map((timeSlot) => (
                      <button
                        key={timeSlot}
                        type="button"
                        onClick={() => setNewShowtime({ ...newShowtime, startTime: timeSlot })}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer border ${
                          newShowtime.startTime?.substring(0, 5) === timeSlot
                            ? 'bg-amber-400 text-neutral-950 font-bold border-amber-400'
                            : 'bg-neutral-800 text-neutral-300 hover:text-white border-neutral-700 hover:border-neutral-600'
                        }`}
                      >
                        {timeSlot}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-neutral-400 mb-1.5 uppercase">
                  Giá vé cơ bản (VNĐ) *
                </label>
                <input
                  type="number"
                  step="5000"
                  required
                  value={newShowtime.price}
                  onChange={(e) => setNewShowtime({ ...newShowtime, price: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-400 font-mono"
                />
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={submittingShowtime}
                  className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-neutral-950 bg-amber-400 hover:bg-amber-300 transition-all shadow-xl shadow-amber-400/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Clock className="w-4 h-4" />
                  <span>{submittingShowtime ? 'Đang xếp lịch...' : 'Tạo Suất Chiếu Này'}</span>
                </button>
              </div>
            </form>
          </div>
        )}
        {/* ======================================================== */}
        {/* TAB 5: PHÂN QUYỀN & QUẢN LÝ NGƯỜI DÙNG (RBAC)            */}
        {/* ======================================================== */}
        {activeTab === 'users' && (
          <div className="space-y-6 animate-fade-in">
            {/* 3 Summary Cards for RBAC Roles */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Card 1: ADMIN */}
              <div className="p-5 bg-gradient-to-br from-red-950/40 via-neutral-900/80 to-neutral-950 border border-red-500/30 rounded-2xl shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-red-500/20 text-red-400 border border-red-500/30">
                    Cấp cao nhất
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-2xl font-extrabold text-white">
                    {users.filter((u) => u.role === 'ADMIN').length}
                  </div>
                  <div className="text-xs font-bold text-red-300 mt-1 uppercase tracking-wide">
                    Quản Trị Viên (ADMIN)
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">
                    Toàn quyền quản trị hệ thống, quản lý doanh thu, phim, suất chiếu và phân quyền nhân sự.
                  </p>
                </div>
              </div>

              {/* Card 2: STAFF */}
              <div className="p-5 bg-gradient-to-br from-blue-950/40 via-neutral-900/80 to-neutral-950 border border-blue-500/30 rounded-2xl shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    Vận hành rạp
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-2xl font-extrabold text-white">
                    {users.filter((u) => u.role === 'STAFF').length}
                  </div>
                  <div className="text-xs font-bold text-blue-300 mt-1 uppercase tracking-wide">
                    Nhân Viên Rạp (STAFF)
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">
                    Truy cập cổng soát vé (/staff/scanner), quét mã QR vé, kiểm tra trạng thái vé vào rạp.
                  </p>
                </div>
              </div>

              {/* Card 3: CUSTOMER */}
              <div className="p-5 bg-gradient-to-br from-emerald-950/40 via-neutral-900/80 to-neutral-950 border border-emerald-500/30 rounded-2xl shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                    <Users className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Người xem phim
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-2xl font-extrabold text-white">
                    {users.filter((u) => u.role === 'CUSTOMER').length}
                  </div>
                  <div className="text-xs font-bold text-emerald-300 mt-1 uppercase tracking-wide">
                    Khách Hàng (CUSTOMER)
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">
                    Xem phim, chọn ghế rạp trực tuyến, mua combo bắp nước, thanh toán VNPAY và xem vé QR.
                  </p>
                </div>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="p-4 bg-[#0f1117] border border-neutral-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                {['ALL', 'ADMIN', 'STAFF', 'CUSTOMER'].map((roleKey) => (
                  <button
                    key={roleKey}
                    onClick={() => setUserRoleFilter(roleKey)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      userRoleFilter === roleKey
                        ? 'bg-amber-400 text-neutral-950 shadow-md'
                        : 'bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {roleKey === 'ALL' ? 'Tất Cả Vai Trò' : roleKey}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Tìm theo tên, username, email..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {/* User List Table */}
            <div className="bg-[#0f1117] border border-neutral-800 rounded-2xl shadow-xl overflow-hidden">
              <div className="p-4 border-b border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-amber-400" />
                  <span className="text-sm font-bold text-white">Danh Sách Tài Khoản & Phân Quyền Trực Tiếp</span>
                </div>
                <button
                  onClick={loadUsers}
                  disabled={loadingUsers}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                  title="Tải lại danh sách"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingUsers ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-950/80 text-neutral-400 font-mono uppercase text-[11px] border-b border-neutral-800">
                    <tr>
                      <th className="py-3.5 px-4">Người Dùng</th>
                      <th className="py-3.5 px-4">Email & Số Điện Thoại</th>
                      <th className="py-3.5 px-4 text-center">Vai Trò Hiện Tại</th>
                      <th className="py-3.5 px-4 text-center">Thay Đổi Phân Quyền (RBAC)</th>
                      <th className="py-3.5 px-4 text-center">Trạng Thái</th>
                      <th className="py-3.5 px-4 text-right">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/80 text-neutral-200">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-neutral-500 font-mono">
                          Không tìm thấy tài khoản nào phù hợp
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => {
                        const isSelfAdmin = u.username === 'admin';
                        const isUpdating = updatingUserId === u.userId;
                        return (
                          <tr key={u.userId} className="hover:bg-neutral-900/50 transition-colors">
                            {/* User details */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center font-bold text-amber-400 shrink-0">
                                  {(u.fullName || u.username || 'U')[0].toUpperCase()}
                                </div>
                                <div>
                                  <div className="font-bold text-white text-sm">{u.fullName || u.username}</div>
                                  <div className="font-mono text-[11px] text-neutral-400">@{u.username} (ID: #{u.userId})</div>
                                </div>
                              </div>
                            </td>

                            {/* Email & Phone */}
                            <td className="py-3.5 px-4">
                              <div className="font-mono text-neutral-300">{u.email}</div>
                              <div className="font-mono text-[11px] text-neutral-500">{u.phone || 'Chưa cập nhật'}</div>
                            </td>

                            {/* Current Role Badge */}
                            <td className="py-3.5 px-4 text-center">
                              {u.role === 'ADMIN' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-500/20 text-red-400 border border-red-500/30">
                                  <ShieldAlert className="w-3 h-3" />
                                  <span>ADMIN</span>
                                </span>
                              )}
                              {u.role === 'STAFF' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                                  <UserCheck className="w-3 h-3" />
                                  <span>STAFF</span>
                                </span>
                              )}
                              {u.role === 'CUSTOMER' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                  <Users className="w-3 h-3" />
                                  <span>CUSTOMER</span>
                                </span>
                              )}
                            </td>

                            {/* Role Switcher */}
                            <td className="py-3.5 px-4 text-center">
                              <select
                                value={u.role}
                                disabled={isSelfAdmin || isUpdating}
                                onChange={(e) => handleUpdateUserRole(u.userId, e.target.value)}
                                className="px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-amber-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <option value="CUSTOMER">👤 Khách Hàng (CUSTOMER)</option>
                                <option value="STAFF">🎟️ Nhân Viên Soát Vé (STAFF)</option>
                                <option value="ADMIN">👑 Quản Trị Viên (ADMIN)</option>
                              </select>
                            </td>

                            {/* Status toggle */}
                            <td className="py-3.5 px-4 text-center">
                              <button
                                type="button"
                                disabled={isSelfAdmin || isUpdating}
                                onClick={() => handleToggleUserStatus(u.userId, u.status)}
                                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                  u.status === 'ACTIVE'
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30'
                                    : 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30'
                                }`}
                              >
                                {u.status === 'ACTIVE' ? '✓ Đang Hoạt Động' : '✕ Đã Khóa'}
                              </button>
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                disabled={isSelfAdmin}
                                onClick={() => handleDeleteUser(u.userId, u.username)}
                                className="p-2 text-neutral-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                title={isSelfAdmin ? 'Không thể xóa tài khoản Admin đang đăng nhập' : 'Xóa tài khoản này'}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 6: QUẢN LÝ ĐƠN HÀNG & GIAO DỊCH CHUYỂN KHOẢN PAYOS     */}
        {/* ======================================================== */}
        {activeTab === 'bookings' && (
          <div className="space-y-6 animate-fade-in">
            {/* 3 Cards Thống kê trạng thái đơn */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 bg-gradient-to-br from-emerald-950/40 via-neutral-900/80 to-neutral-950 border border-emerald-500/30 rounded-2xl shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Đã nhận tiền
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-2xl font-extrabold text-white font-mono">
                    {bookings.filter((b) => b.status === 'PAID').length} đơn
                  </div>
                  <div className="text-xs font-bold text-emerald-300 mt-1 uppercase tracking-wide">
                    Thanh Toán Thành Công (PAID)
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1">
                    Đã xác nhận tiền vào qua VietQR PayOS / VNPAY / Quầy và đã gửi vé QR qua Email.
                  </p>
                </div>
              </div>

              <div className="p-5 bg-gradient-to-br from-amber-950/40 via-neutral-900/80 to-neutral-950 border border-amber-500/30 rounded-2xl shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                    <Clock className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    Đang giữ ghế
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-2xl font-extrabold text-white font-mono">
                    {bookings.filter((b) => b.status === 'PENDING').length} đơn
                  </div>
                  <div className="text-xs font-bold text-amber-300 mt-1 uppercase tracking-wide">
                    Đang Chờ Chuyển Khoản (PENDING)
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1">
                    Khách đang mở mã QR PayOS 5 phút để thực hiện chuyển khoản.
                  </p>
                </div>
              </div>

              <div className="p-5 bg-gradient-to-br from-neutral-900 via-neutral-900/80 to-neutral-950 border border-neutral-800 rounded-2xl shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-neutral-800 border border-neutral-700 flex items-center justify-center text-neutral-400">
                    <X className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-neutral-800 text-neutral-400 border border-neutral-700">
                    Đã hoàn ghế
                  </span>
                </div>
                <div className="mt-4">
                  <div className="text-2xl font-extrabold text-white font-mono">
                    {bookings.filter((b) => b.status === 'CANCELLED' || b.status === 'EXPIRED').length} đơn
                  </div>
                  <div className="text-xs font-bold text-neutral-300 mt-1 uppercase tracking-wide">
                    Đã Hủy / Hết Hạn (CANCELLED)
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1">
                    Đơn quá thời gian thanh toán hoặc khách chủ động hủy, ghế đã mở lại.
                  </p>
                </div>
              </div>
            </div>

            {/* Thanh lọc & tìm kiếm đơn hàng */}
            <div className="p-4 bg-[#0f1117] border border-neutral-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                {[
                  { key: 'ALL', label: `Tất Cả (${bookings.length})` },
                  { key: 'PAID', label: `Đã Nhận Tiền (${bookings.filter((b) => b.status === 'PAID').length})` },
                  { key: 'PENDING', label: `Chờ Thanh Toán (${bookings.filter((b) => b.status === 'PENDING').length})` },
                  { key: 'CANCELLED', label: 'Đã Hủy / Hết Hạn' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setBookingStatusFilter(tab.key)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      bookingStatusFilter === tab.key
                        ? 'bg-amber-400 text-neutral-950 shadow-md'
                        : 'bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 w-full sm:w-80">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-2.5" />
                  <input
                    type="text"
                    placeholder="Tìm mã đơn, tên khách, email, phim, mã GD..."
                    value={bookingSearchQuery}
                    onChange={(e) => setBookingSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={loadBookings}
                  disabled={loadingBookings}
                  className="p-2 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-300 hover:text-white cursor-pointer"
                  title="Tải lại danh sách đơn"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingBookings ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Bảng chi tiết toàn bộ đơn hàng */}
            <div className="bg-[#0f1117] border border-neutral-800 rounded-2xl shadow-xl overflow-hidden">
              <div className="p-4 border-b border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-amber-400" />
                  <span className="text-sm font-bold text-white">
                    Danh Sách Đơn Đặt Vé & Giao Dịch Ngân Hàng ({filteredBookings.length} đơn)
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-950/80 text-neutral-400 font-mono uppercase text-[11px] border-b border-neutral-800">
                    <tr>
                      <th className="py-3.5 px-4">Mã Đơn / Ngày Đặt</th>
                      <th className="py-3.5 px-4">Khách Hàng</th>
                      <th className="py-3.5 px-4">Phim & Suất Chiếu</th>
                      <th className="py-3.5 px-4">Ghế & Bắp Nước</th>
                      <th className="py-3.5 px-4">Tổng Tiền & Giao Dịch</th>
                      <th className="py-3.5 px-4 text-center">Trạng Thái</th>
                      <th className="py-3.5 px-4 text-right">Vé Điện Tử</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/80 text-neutral-200">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-neutral-500 font-mono">
                          Không tìm thấy đơn đặt vé nào phù hợp
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => (
                        <tr key={b.bookingId} className="hover:bg-neutral-900/50 transition-colors">
                          {/* Mã đơn */}
                          <td className="py-3.5 px-4 font-mono">
                            <div className="font-bold text-amber-400 text-sm">
                              #{b.bookingRef || `BK${String(b.bookingId).padStart(6, '0')}`}
                            </div>
                            <div className="text-[11px] text-neutral-500">
                              {b.bookingDate ? String(b.bookingDate).replace('T', ' ').substring(0, 16) : ''}
                            </div>
                          </td>

                          {/* Khách hàng */}
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-white">{b.customerName || 'Khách hàng'}</div>
                            <div className="font-mono text-[11px] text-neutral-400">{b.customerEmail || '—'}</div>
                            {b.customerPhone && (
                              <div className="font-mono text-[10px] text-neutral-500">{b.customerPhone}</div>
                            )}
                          </td>

                          {/* Phim & Suất chiếu */}
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-white max-w-[220px] line-clamp-1">
                              {b.movieName || 'Vé Xem Phim'}
                            </div>
                            <div className="text-[11px] text-neutral-400 font-mono">
                              {b.cinemaName} · <span className="text-sky-400">{b.roomName}</span>
                            </div>
                            <div className="text-[11px] text-amber-400 font-mono">
                              {b.startTime?.substring(0, 5) || b.startTime} - {b.showDate}
                            </div>
                          </td>

                          {/* Ghế & Bắp nước */}
                          <td className="py-3.5 px-4 font-mono">
                            <div className="text-rose-400 font-bold">
                              Ghế ({b.tickets?.length || 0}): {b.tickets?.map((t) => t.seatCode).join(', ') || 'N/A'}
                            </div>
                            {b.foods && b.foods.length > 0 ? (
                              <div className="text-[11px] text-amber-300 mt-0.5">
                                🍿 {b.foods.map((f) => `${f.quantity}x ${f.foodName}`).join(', ')}
                              </div>
                            ) : (
                              <div className="text-[11px] text-neutral-500">Không kèm bắp nước</div>
                            )}
                          </td>

                          {/* Tổng tiền & Kênh TT */}
                          <td className="py-3.5 px-4 font-mono">
                            <div className="text-sm font-extrabold text-amber-400">
                              {formatVND(b.totalAmount)}
                            </div>
                            <div className="text-[11px] text-emerald-400 font-semibold">
                              {b.paymentMethod === 'BANKING' || b.paymentMethod === 'PAYOS'
                                ? 'VietQR (PayOS)'
                                : b.paymentMethod || 'Chưa thanh toán'}
                            </div>
                            {b.transactionId && (
                              <div className="text-[10px] text-neutral-400">Mã GD: #{b.transactionId}</div>
                            )}
                          </td>

                          {/* Trạng thái */}
                          <td className="py-3.5 px-4 text-center">
                            {b.status === 'PAID' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                ✓ ĐÃ NHẬN TIỀN
                              </span>
                            ) : b.status === 'PENDING' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                ⏱ CHỜ CHUYỂN KHOẢN
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-neutral-800 text-neutral-400 border border-neutral-700">
                                {b.status}
                              </span>
                            )}
                          </td>

                          {/* Thao tác */}
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedBookingModal(b)}
                              className="px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Xem Vé & QR</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 7: SEMINAR GRAPHQL STUDIO (J2EE DEMO)                */}
        {/* ======================================================== */}
        {activeTab === 'graphql' && <SeminarGraphQLStudio />}

      </div>

      {/* Modal Xem Vé Điện Tử & Mã QR Check-in của Khách Hàng */}
      {selectedBookingModal && (
        <TicketPassModal
          booking={selectedBookingModal}
          onClose={() => setSelectedBookingModal(null)}
        />
      )}
    </div>
  );
};
