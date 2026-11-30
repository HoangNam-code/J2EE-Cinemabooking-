import client, { request, SERVER_URL } from './axiosClient';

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

export const bookingApi = {
  createHold: (payload) => client.post('/bookings/hold', payload),
  getSummary: (bookingId) => client.get(`/bookings/${bookingId}`),
  getMyBookings: () => client.get('/bookings/my-bookings'),
  cancel: (bookingId) => client.post(`/bookings/${bookingId}/cancel`, {}),
};

export const paymentApi = {
  createPayment: (bookingId, method = 'VNPAY') =>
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

const queryGraphQL = async (query, variables = {}) => {
  const response = await request(
    '/graphql',
    { method: 'POST', body: JSON.stringify({ query, variables }) },
    { unwrap: false, baseUrl: SERVER_URL }
  );
  if (response.errors?.length) {
    throw new Error(response.errors.map((error) => error.message).join('; '));
  }
  if (!response.data) {
    throw new Error('Phản hồi GraphQL không có dữ liệu.');
  }
  return response.data;
};

export const graphqlApi = {
  query: queryGraphQL,
  async movies() {
    const data = await queryGraphQL(`
      query Movies {
        movies {
          movieId movieName duration releaseDate endDate posterUrl trailerUrl
          director actors description status categories
        }
      }
    `);
    return data.movies;
  },
  async movieById(id) {
    const data = await queryGraphQL(`
      query MovieById($id: ID!) {
        movieById(id: $id) {
          movieId movieName duration releaseDate endDate posterUrl trailerUrl
          director actors description status categories
        }
      }
    `, { id });
    return data.movieById;
  },
  async showtimesByMovie(movieId, date) {
    const data = await queryGraphQL(`
      query ShowtimesByMovie($movieId: ID!, $date: String) {
        showtimesByMovie(movieId: $movieId, date: $date) {
          showtimeId movieId movieName posterUrl roomId roomName roomType
          cinemaId cinemaName cinemaAddress showDate startTime endTime format price status
        }
      }
    `, { movieId, date: date || null });
    return data.showtimesByMovie;
  },
  async seatMap(showtimeId) {
    const data = await queryGraphQL(`
      query SeatMap($showtimeId: ID!) {
        seatMap(showtimeId: $showtimeId) {
          roomId roomName roomType cinemaId cinemaName showtimeId basePrice
          seats { seatId seatCode rowName seatNumber seatType price status }
        }
      }
    `, { showtimeId });
    return data.seatMap;
  },
  async foods() {
    const data = await queryGraphQL(`
      query Foods {
        foods { foodId foodName description price imageUrl status }
      }
    `);
    return data.foods;
  },
};

export const adminApi = {
  getStats: () => client.get('/admin/stats'),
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
