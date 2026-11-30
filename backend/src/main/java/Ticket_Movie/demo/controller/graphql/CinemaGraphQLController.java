package Ticket_Movie.demo.controller.graphql;

import Ticket_Movie.demo.dto.response.MovieDetailResponse;
import Ticket_Movie.demo.dto.response.SeatMapResponse;
import Ticket_Movie.demo.dto.response.ShowtimeResponse;
import Ticket_Movie.demo.entity.Food;
import Ticket_Movie.demo.repository.FoodRepository;
import Ticket_Movie.demo.service.MovieService;
import Ticket_Movie.demo.service.SeatService;
import Ticket_Movie.demo.service.ShowtimeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.SchemaMapping;
import org.springframework.stereotype.Controller;

import java.time.LocalDate;
import java.util.List;

/**
 * GraphQL Controller phục vụ đề tài Seminar: Spring for GraphQL
 * Cung cấp khả năng truy vấn linh hoạt (Flexible Querying), giải quyết triệt để
 * vấn đề Over-fetching và Under-fetching so với RESTful API truyền thống.
 */
@Controller
@RequiredArgsConstructor
@Slf4j
public class CinemaGraphQLController {

    private final MovieService movieService;
    private final ShowtimeService showtimeService;
    private final SeatService seatService;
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

    @SchemaMapping(typeName = "Movie", field = "releaseDate")
    public String movieReleaseDate(MovieDetailResponse movie) {
        return movie.getReleaseDate() == null ? null : movie.getReleaseDate().toString();
    }

    @SchemaMapping(typeName = "Movie", field = "endDate")
    public String movieEndDate(MovieDetailResponse movie) {
        return movie.getEndDate() == null ? null : movie.getEndDate().toString();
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
    public ShowtimeResponse showtimeById(@Argument Integer id) {
        return showtimeService.getShowtimeResponseById(id);
    }

    @SchemaMapping(typeName = "Showtime", field = "showDate")
    public String showtimeDate(ShowtimeResponse showtime) {
        return showtime.getShowDate() == null ? null : showtime.getShowDate().toString();
    }

    @SchemaMapping(typeName = "Showtime", field = "startTime")
    public String showtimeStartTime(ShowtimeResponse showtime) {
        return showtime.getStartTime() == null ? null : showtime.getStartTime().toString();
    }

    @SchemaMapping(typeName = "Showtime", field = "endTime")
    public String showtimeEndTime(ShowtimeResponse showtime) {
        return showtime.getEndTime() == null ? null : showtime.getEndTime().toString();
    }

    @QueryMapping
    public SeatMapResponse seatMap(@Argument Integer showtimeId) {
        return seatService.getSeatMapForShowtime(showtimeId);
    }

    // ==========================================
    // 3. Menu Bắp Nước (Foods)
    // ==========================================

    @QueryMapping
    public List<Food> foods() {
        return foodRepository.findByStatus(Food.Status.ACTIVE);
    }

}
