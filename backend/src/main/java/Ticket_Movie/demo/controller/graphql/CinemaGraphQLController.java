package Ticket_Movie.demo.controller.graphql;

import Ticket_Movie.demo.dto.request.MovieCreateRequest;
import Ticket_Movie.demo.dto.response.BookingSummaryResponse;
import Ticket_Movie.demo.dto.response.MovieDetailResponse;
import Ticket_Movie.demo.dto.response.SeatMapResponse;
import Ticket_Movie.demo.dto.response.ShowtimeResponse;
import Ticket_Movie.demo.entity.Cinema;
import Ticket_Movie.demo.entity.Food;
import Ticket_Movie.demo.entity.Movie;
import Ticket_Movie.demo.entity.Room;
import Ticket_Movie.demo.entity.Showtime;
import Ticket_Movie.demo.repository.FoodRepository;
import Ticket_Movie.demo.repository.ShowtimeRepository;
import Ticket_Movie.demo.service.BookingService;
import Ticket_Movie.demo.service.MovieService;
import Ticket_Movie.demo.service.SeatService;
import Ticket_Movie.demo.service.ShowtimeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.BatchMapping;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Controller;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * GraphQL Controller phục vụ đề tài Seminar: Spring for GraphQL
 * Cung cấp khả năng truy vấn linh hoạt (Flexible Querying), giải quyết triệt để
 * vấn đề Over-fetching và Under-fetching so với RESTful API truyền thống.
 * 
 * ĐẶC BIỆT: Áp dụng @BatchMapping để loại bỏ hoàn toàn lỗi N+1 Query Problem
 * khi phân giải các trường quan hệ lồng nhau (Nested Queries: Movie -> Showtimes, Showtime -> Movie).
 */
@Controller
@RequiredArgsConstructor
@Slf4j
public class CinemaGraphQLController {

    private final MovieService movieService;
    private final ShowtimeService showtimeService;
    private final ShowtimeRepository showtimeRepository;
    private final SeatService seatService;
    private final BookingService bookingService;
    private final FoodRepository foodRepository;

    // ==========================================
    // 1. Phim (Movies Queries)
    // ==========================================

    @QueryMapping
    public List<MovieDetailResponse> movies() {
        return movieService.getAllMovies();
    }

    @QueryMapping
    public List<MovieDetailResponse> nowShowingMovies() {
        return movieService.getNowShowing();
    }

    @QueryMapping
    public List<MovieDetailResponse> comingSoonMovies() {
        return movieService.getComingSoon();
    }

    @QueryMapping
    public MovieDetailResponse movieById(@Argument Integer id) {
        return movieService.getMovieById(id);
    }

    @QueryMapping
    public List<MovieDetailResponse> searchMovies(@Argument String query) {
        return movieService.searchMovies(query);
    }

    // ==========================================
    // 2. Suất Chiếu & Sơ Đồ Ghế (Showtimes & Seats)
    // ==========================================

    @QueryMapping
    public List<ShowtimeResponse> showtimesByMovie(@Argument Integer movieId, @Argument String date) {
        if (date != null && !date.trim().isEmpty()) {
            try {
                LocalDate localDate = LocalDate.parse(date.trim());
                return showtimeService.getShowtimesByMovieAndDate(movieId, localDate);
            } catch (Exception e) {
                log.warn("Invalid date format in GraphQL query: {}", date);
            }
        }
        return showtimeService.getShowtimesByMovie(movieId);
    }

    @QueryMapping
    public List<ShowtimeResponse> showtimesByDate(@Argument String date) {
        if (date != null && !date.trim().isEmpty()) {
            try {
                LocalDate localDate = LocalDate.parse(date.trim());
                return showtimeService.getShowtimesByDate(localDate);
            } catch (Exception e) {
                log.warn("Invalid date format in GraphQL query: {}", date);
            }
        }
        return Collections.emptyList();
    }

    @QueryMapping
    public ShowtimeResponse showtimeById(@Argument Integer id) {
        return showtimeService.getShowtimeResponseById(id);
    }

    @QueryMapping
    public SeatMapResponse seatMap(@Argument Integer showtimeId) {
        return seatService.getSeatMapForShowtime(showtimeId);
    }

    // ==========================================
    // 3. Phân Giải Quan Hệ Lồng Nhau & Chống N+1 (@BatchMapping)
    // ==========================================

    /**
     * Giải quyết triệt để lỗi N+1 Query Problem từ Seminar J2EE:
     * Khi client truy vấn { movies { movieId movieName showtimes { ... } } },
     * thay vì gọi N câu SQL truy vấn showtimes cho từng phim, Spring for GraphQL
     * gom tất cả movies thành 1 danh sách và gọi phương thức @BatchMapping này.
     * Tại đây, hệ thống chỉ chạy 1 câu SQL duy nhất:
     * SELECT s FROM Showtime s JOIN FETCH s.room r JOIN FETCH r.cinema c WHERE s.movie.movieId IN (:movieIds)
     */
    @BatchMapping(typeName = "Movie", field = "showtimes")
    public Map<MovieDetailResponse, List<ShowtimeResponse>> showtimes(List<MovieDetailResponse> movies) {
        log.info("[GraphQL Seminar] Phân giải @BatchMapping 'showtimes' cho {} bộ phim đồng thời để chống N+1 Query", movies.size());
        if (movies == null || movies.isEmpty()) {
            return Collections.emptyMap();
        }

        List<Integer> movieIds = movies.stream()
                .map(MovieDetailResponse::getMovieId)
                .filter(Objects::nonNull)
                .collect(Collectors.toList());

        List<Showtime> showtimes = showtimeRepository.findByMovieMovieIdInAndStatusWithDetails(movieIds, Showtime.Status.ACTIVE);

        Map<Integer, List<ShowtimeResponse>> showtimesByMovieId = showtimes.stream()
                .map(this::mapShowtimeToResponse)
                .collect(Collectors.groupingBy(ShowtimeResponse::getMovieId));

        Map<MovieDetailResponse, List<ShowtimeResponse>> result = new LinkedHashMap<>();
        for (MovieDetailResponse movie : movies) {
            result.put(movie, showtimesByMovieId.getOrDefault(movie.getMovieId(), Collections.emptyList()));
        }
        return result;
    }

    /**
     * Phân giải ngược chiều Showtime -> Movie bằng @BatchMapping để chống N+1 query.
     */
    @BatchMapping(typeName = "Showtime", field = "movie")
    public Map<ShowtimeResponse, MovieDetailResponse> movie(List<ShowtimeResponse> showtimes) {
        log.info("[GraphQL Seminar] Phân giải @BatchMapping 'movie' cho {} suất chiếu đồng thời", showtimes.size());
        if (showtimes == null || showtimes.isEmpty()) {
            return Collections.emptyMap();
        }

        List<Integer> movieIds = showtimes.stream()
                .map(ShowtimeResponse::getMovieId)
                .filter(Objects::nonNull)
                .distinct()
                .collect(Collectors.toList());

        Map<Integer, MovieDetailResponse> movieMap = movieService.getAllMovies().stream()
                .filter(m -> movieIds.contains(m.getMovieId()))
                .collect(Collectors.toMap(MovieDetailResponse::getMovieId, m -> m, (m1, m2) -> m1));

        Map<ShowtimeResponse, MovieDetailResponse> result = new LinkedHashMap<>();
        for (ShowtimeResponse st : showtimes) {
            result.put(st, movieMap.get(st.getMovieId()));
        }
        return result;
    }

    // ==========================================
    // 4. Menu Bắp Nước (Foods)
    // ==========================================

    @QueryMapping
    public List<Food> foods() {
        return foodRepository.findByStatus(Food.Status.ACTIVE);
    }

    // ==========================================
    // 5. Đơn Đặt Vé & CRUD Phim (Mutations)
    // ==========================================

    @MutationMapping
    @PreAuthorize("hasRole('ADMIN')")
    public MovieDetailResponse createMovie(@Argument MovieCreateRequest input) {
        log.info("[GraphQL Mutation] Tạo phim mới: {}", input.getMovieName());
        return movieService.createMovie(input);
    }

    @MutationMapping
    @PreAuthorize("hasRole('ADMIN')")
    public MovieDetailResponse updateMovie(@Argument Integer id, @Argument MovieCreateRequest input) {
        log.info("[GraphQL Mutation] Cập nhật phim ID: {}", id);
        return movieService.updateMovie(id, input);
    }

    @MutationMapping
    @PreAuthorize("hasRole('ADMIN')")
    public Boolean deleteMovie(@Argument Integer id) {
        log.info("[GraphQL Mutation] Xóa phim ID: {}", id);
        movieService.deleteMovie(id);
        return true;
    }

    @QueryMapping
    @PreAuthorize("isAuthenticated()")
    public BookingSummaryResponse bookingSummary(@Argument Integer bookingId) {
        return bookingService.getBookingSummary(bookingId);
    }

    @MutationMapping
    @PreAuthorize("isAuthenticated()")
    public Boolean cancelBooking(@Argument Integer bookingId) {
        try {
            bookingService.cancelBooking(bookingId, null);
            return true;
        } catch (Exception e) {
            log.error("Lỗi hủy đơn vé qua GraphQL mutation: {}", e.getMessage());
            return false;
        }
    }

    // Helper map Showtime -> ShowtimeResponse
    private ShowtimeResponse mapShowtimeToResponse(Showtime st) {
        Room r = st.getRoom();
        Cinema c = r != null ? r.getCinema() : null;
        Movie m = st.getMovie();

        ShowtimeResponse.CinemaInfo cinemaInfo = null;
        if (c != null) {
            cinemaInfo = ShowtimeResponse.CinemaInfo.builder()
                    .cinemaId(c.getCinemaId())
                    .cinemaName(c.getCinemaName())
                    .address(c.getAddress())
                    .build();
        }

        ShowtimeResponse.RoomInfo roomInfo = null;
        if (r != null) {
            roomInfo = ShowtimeResponse.RoomInfo.builder()
                    .roomId(r.getRoomId())
                    .roomName(r.getRoomName())
                    .roomType(r.getRoomType())
                    .cinema(cinemaInfo)
                    .build();
        }

        return ShowtimeResponse.builder()
                .showtimeId(st.getShowtimeId())
                .movieId(m != null ? m.getMovieId() : null)
                .movieName(m != null ? m.getMovieName() : null)
                .posterUrl(m != null ? m.getPosterUrl() : null)
                .roomId(r != null ? r.getRoomId() : null)
                .roomName(r != null ? r.getRoomName() : null)
                .roomType(r != null ? r.getRoomType() : null)
                .cinemaId(c != null ? c.getCinemaId() : null)
                .cinemaName(c != null ? c.getCinemaName() : null)
                .cinemaAddress(c != null ? c.getAddress() : null)
                .showDate(st.getShowDate())
                .startTime(st.getStartTime())
                .endTime(st.getEndTime())
                .format(st.getFormat())
                .price(st.getPrice())
                .status(st.getStatus() != null ? st.getStatus().name() : null)
                .room(roomInfo)
                .build();
    }
}
