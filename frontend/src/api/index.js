import client from './axiosClient';

export const authApi = {
  login: (data) => client.post('/auth/login', data),
  sendRegisterOtp: (data) => client.post('/auth/send-register-otp', data),
  register: (data) => client.post('/auth/register', data),
  getGoogleConfig: () => client.get('/auth/google/config'),
  googleLogin: (credential) => client.post('/auth/google', { credential }),
};

export const movieApi = {
  getAll: () => client.get('/movies'),
  getNowShowing: () => client.get('/movies/now-showing'),
  getComingSoon: () => client.get('/movies/coming-soon'),
  getById: (id) => client.get(`/movies/${id}`),
  search: (query) => client.get(`/movies/search?q=${encodeURIComponent(query)}`),
};

export const showtimeApi = {
  getByMovie: (movieId, date) => client.get(`/showtimes/movie/${movieId}${date ? `?date=${date}` : ''}`),
  getSeatMap: (showtimeId) => client.get(`/showtimes/${showtimeId}/seats`),
};

export const categoryApi = {
  getAll: () => client.get('/categories'),
  getById: (id) => client.get(`/categories/${id}`),
  create: (data) => client.post('/admin/categories', data),
  update: (id, data) => client.put(`/admin/categories/${id}`, data),
  delete: (id) => client.delete(`/admin/categories/${id}`),
};

export const foodApi = {
  getAll: () => client.get('/foods'),
};

export const promotionApi = {
  getAll: () => client.get('/promotions'),
};

export const bookingApi = {
  createHold: (payload) => client.post('/bookings/hold', payload),
  getSummary: (bookingId) => client.get(`/bookings/${bookingId}`),
  getMyBookings: () => client.get('/bookings/my-bookings'),
  cancel: (bookingId) => client.post(`/bookings/${bookingId}/cancel`, {}),
  sendTicketEmail: (bookingId) => client.post(`/bookings/${bookingId}/send-email`, {}),
};

export const paymentApi = {
  createPayment: (bookingId, method = 'PAYOS') =>
    client.post(`/payments/create?bookingId=${bookingId}&method=${method}`, {}),
  checkPayOSStatus: (bookingId) =>
    client.get(`/payments/payos/status/${bookingId}`),
};

export const staffApi = {
  checkTicket: (code) => client.get(`/staff/check-ticket?code=${encodeURIComponent(code)}`),
  checkIn: (code) => client.post(`/staff/check-in?code=${encodeURIComponent(code)}`, {}),
  getFoods: () => client.get('/staff/foods'),
  toggleFoodStatus: (foodId) => client.put(`/staff/foods/${foodId}/toggle`),
  updateFoodStatus: (foodId, status) => client.put(`/staff/foods/${foodId}/status?status=${status}`),
  getRooms: () => client.get('/staff/rooms'),
  getRoomSeats: (roomId) => client.get(`/staff/rooms/${roomId}/seats`),
  toggleSeatMaintenance: (seatId) => client.put(`/staff/seats/${seatId}/toggle-maintenance`),
  updateSeatStatus: (seatId, status) => client.put(`/staff/seats/${seatId}/status?status=${status}`),
};

export const aiApi = {
  chat: (message) => client.post('/ai/chat', { message }),
};

export const graphqlApi = {
  query: async (query, variables = {}) => {
    const token = localStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
    const apiOrigin = (import.meta.env.VITE_API_ORIGIN || 'http://localhost:8088').replace(/\/+$/, '');
    const response = await fetch(`${apiOrigin}/graphql`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, variables }),
    });
    return response.json();
  },
  getMovieWithShowtimes: async (movieId) => {
    const query = `
      query GetMovieWithShowtimes($id: ID!) {
        movieById(id: $id) {
          movieId
          movieName
          duration
          director
          actors
          description
          releaseDate
          endDate
          posterUrl
          trailerUrl
          status
          categories
          showtimes {
            showtimeId
            movieId
            movieName
            roomId
            roomName
            roomType
            cinemaId
            cinemaName
            cinemaAddress
            showDate
            startTime
            endTime
            format
            price
            status
          }
        }
      }
    `;
    const res = await graphqlApi.query(query, { id: movieId });
    return res.data?.movieById;
  },
};

export const adminApi = {
  getStats: () => client.get('/admin/stats'),
  getBookings: () => client.get('/admin/stats/bookings'),
  createMovie: (data) => client.post('/admin/movies', data),
  updateMovie: (id, data) => client.put(`/admin/movies/${id}`, data),
  deleteMovie: (id) => client.delete(`/admin/movies/${id}`),
  createShowtime: (data) => client.post('/admin/showtimes', data),
  deleteShowtime: (id) => client.delete(`/admin/showtimes/${id}`),
  // RBAC & User Management
  getUsers: () => client.get('/admin/users'),
  updateUserRole: (userId, role) => client.put(`/admin/users/${userId}/role?role=${encodeURIComponent(role)}`, {}),
  updateUserStatus: (userId, status) => client.put(`/admin/users/${userId}/status?status=${encodeURIComponent(status)}`, {}),
  deleteUser: (userId) => client.delete(`/admin/users/${userId}`),
};
