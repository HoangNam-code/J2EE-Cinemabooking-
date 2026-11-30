package Ticket_Movie.demo.controller;

import Ticket_Movie.demo.dto.response.ApiResponse;
import Ticket_Movie.demo.dto.response.MovieDetailResponse;
import Ticket_Movie.demo.entity.Cinema;
import Ticket_Movie.demo.entity.Food;
import Ticket_Movie.demo.entity.Promotion;
import Ticket_Movie.demo.entity.Showtime;
import Ticket_Movie.demo.repository.CinemaRepository;
import Ticket_Movie.demo.repository.FoodRepository;
import Ticket_Movie.demo.repository.PromotionRepository;
import Ticket_Movie.demo.repository.ShowtimeRepository;
import Ticket_Movie.demo.service.MovieService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Controller phục vụ Trợ lý AI CineAI (Nâng cấp v2.0)
 * Kết nối dữ liệu thời gian thực từ DB (Phim, Suất chiếu, Rạp, Combo Bắp Nước)
 * để tư vấn thông minh, gắn trực tiếp các suất chiếu khả dụng và gợi ý ngữ cảnh.
 */
@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
@Tag(name = "CineAI Assistant", description = "Các API trợ lý ảo trí tuệ nhân tạo gợi ý phim, suất chiếu và bắp nước")
public class AiController {

    private final MovieService movieService;
    private final ShowtimeRepository showtimeRepository;
    private final FoodRepository foodRepository;
    private final CinemaRepository cinemaRepository;
    private final PromotionRepository promotionRepository;

    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM");

    @PostMapping("/chat")
    @Operation(summary = "Trò chuyện với trợ lý CineAI v2.0 và nhận gợi ý phim, suất chiếu, combo theo thời gian thực")
    public ResponseEntity<ApiResponse<AiChatResponse>> chatWithAi(@RequestBody AiChatRequest request) {
        String userMessage = request.getMessage() != null ? request.getMessage().trim() : "";
        String lower = userMessage.toLowerCase(Locale.ROOT);

        List<MovieDetailResponse> nowShowing = movieService.getNowShowing();
        List<MovieDetailResponse> comingSoon = movieService.getComingSoon();

        List<MovieDetailResponse> pickedMovies = new ArrayList<>();
        List<FoodSuggestion> suggestedFoods = new ArrayList<>();
        List<String> followUpPrompts = new ArrayList<>();
        StringBuilder reply = new StringBuilder();

        // 1. Chào hỏi
        if (lower.isEmpty() || matchesAny(lower, "xin chào", "chào", "hello", "hi ", "hey")) {
            reply.append("Xin chào! Tôi là **CineAI Assistant** của cụm rạp **CinePrime**.\n")
                 .append("Tôi có thể tra cứu **suất chiếu trực tiếp**, gợi ý phim theo tâm trạng, báo **menu bắp nước** và **ưu đãi giá vé** ngay cho bạn!");
            pickedMovies = nowShowing.stream().limit(3).collect(Collectors.toList());
            followUpPrompts = List.of("📅 Lịch chiếu hôm nay", "🍿 Menu bắp nước & Combo", "🎬 Phim sắp chiếu", "🎟️ Giá vé & Ưu đãi");
        }
        // 2. Bắp nước & Combo F&B
        else if (matchesAny(lower, "bắp", "nước", "combo", "đồ ăn", "ăn vặt", "popcorn", "uống", "căng tin")) {
            List<Food> activeFoods = foodRepository.findByStatus(Food.Status.ACTIVE);
            suggestedFoods = activeFoods.stream()
                    .limit(4)
                    .map(f -> FoodSuggestion.builder()
                            .foodId(f.getFoodId())
                            .foodName(f.getFoodName())
                            .description(f.getDescription())
                            .price(f.getPrice())
                            .imageUrl(f.getImageUrl())
                            .build())
                    .collect(Collectors.toList());

            if (suggestedFoods.isEmpty()) {
                reply.append("Quầy bắp nước CinePrime đang phục vụ các loại bắp rang bơ Caramel, Phô mai và nước ngọt tươi mát tại sảnh rạp.");
            } else {
                reply.append("Menu **Bắp Nước & Combo** đang bán chạy nhất tại quầy CinePrime hôm nay (có thể đặt kèm ngay khi chọn ghế):");
            }
            followUpPrompts = List.of("📅 Lịch chiếu hôm nay", "🎟️ Giá vé & Ưu đãi", "💥 Phim hành động hay");
        }
        // 3. Lịch chiếu hôm nay / Suất chiếu / Định dạng IMAX / Dolby
        else if (matchesAny(lower, "hôm nay", "lịch chiếu", "suất chiếu", "chiếu lúc", "mấy giờ", "imax", "dolby", "2d")) {
            LocalDate today = LocalDate.now();
            List<Showtime> todayShowtimes = showtimeRepository.findByShowDateAndStatus(today, Showtime.Status.ACTIVE);

            // Lọc theo định dạng nếu người dùng nhắc đến IMAX / Dolby
            if (lower.contains("imax")) {
                todayShowtimes = todayShowtimes.stream()
                        .filter(s -> s.getFormat() != null && s.getFormat().toUpperCase(Locale.ROOT).contains("IMAX"))
                        .collect(Collectors.toList());
            } else if (lower.contains("dolby")) {
                todayShowtimes = todayShowtimes.stream()
                        .filter(s -> s.getFormat() != null && s.getFormat().toUpperCase(Locale.ROOT).contains("DOLBY"))
                        .collect(Collectors.toList());
            }

            if (!todayShowtimes.isEmpty()) {
                Set<Integer> movieIdsWithShowtimes = todayShowtimes.stream()
                        .map(s -> s.getMovie().getMovieId())
                        .collect(Collectors.toCollection(LinkedHashSet::new));

                pickedMovies = nowShowing.stream()
                        .filter(m -> movieIdsWithShowtimes.contains(m.getMovieId()))
                        .limit(3)
                        .collect(Collectors.toList());

                reply.append("Đây là các bộ phim đang có **suất chiếu mở bán** gần nhất")
                     .append(lower.contains("imax") ? " chuẩn **IMAX Laser**" : lower.contains("dolby") ? " chuẩn **Dolby Atmos**" : "")
                     .append(". Bạn có thể bấm thẳng vào **khung giờ bên dưới** để chọn ghế ngay:");
            } else {
                pickedMovies = nowShowing.stream().limit(3).collect(Collectors.toList());
                reply.append("Hiện tại chưa có suất chiếu nào khớp bộ lọc trong ngày hôm nay, nhưng đây là các phim **Đang Chiếu** nổi bật để bạn xem lịch các ngày tiếp theo:");
            }
            followUpPrompts = List.of("🍿 Menu bắp nước & Combo", "🎟️ Giá vé & Ưu đãi", "🎬 Phim sắp chiếu");
        }
        // 4. Rạp chiếu & Địa điểm
        else if (matchesAny(lower, "rạp", "địa chỉ", "ở đâu", "chi nhánh", "phòng chiếu")) {
            List<Cinema> cinemas = cinemaRepository.findAll();
            if (!cinemas.isEmpty()) {
                String cinemaList = cinemas.stream()
                        .limit(4)
                        .map(c -> "• **" + c.getCinemaName() + "** — " + (c.getAddress() != null ? c.getAddress() : "Trung tâm TP"))
                        .collect(Collectors.joining("\n"));
                reply.append("Hệ thống rạp **CinePrime** hiện đang hoạt động tại các cụm rạp cao cấp:\n")
                     .append(cinemaList)
                     .append("\n\nTất cả đều trang bị phòng chiếu **2D Digital**, **IMAX Laser** và **Dolby Atmos**.");
            } else {
                reply.append("Cụm rạp CinePrime tọa lạc tại các vị trí trung tâm với hệ thống phòng chiếu chuẩn IMAX Laser và Dolby Atmos.");
            }
            pickedMovies = nowShowing.stream().limit(2).collect(Collectors.toList());
            followUpPrompts = List.of("📅 Lịch chiếu hôm nay", "🎟️ Giá vé & Ưu đãi", "🍿 Menu bắp nước & Combo");
        }
        // 5. Giá vé, Ưu đãi & Mã giảm giá (Đọc động từ DB)
        else if (matchesAny(lower, "giá vé", "bao nhiêu", "tiền", "ưu đãi", "giảm giá", "voucher", "khuyến mãi", "mã")) {
            List<Promotion> activePromos = promotionRepository.findByStatus(Promotion.Status.ACTIVE);
            reply.append("**Bảng giá vé tại CinePrime:**\n")
                 .append("• **Ghế Thường (2D):** 50.000đ – 95.000đ\n")
                 .append("• **Ghế VIP:** Phụ thu +15.000đ | **Ghế Đôi Couple:** Từ 100.000đ/cặp\n")
                 .append("• **Phòng IMAX / Dolby Atmos:** Từ 140.000đ – 185.000đ\n\n");

            if (!activePromos.isEmpty()) {
                reply.append("🎁 **Các mã Voucher đang mở áp dụng ngay tại bước chọn Combo:**\n");
                for (Promotion p : activePromos) {
                    String discountStr = p.getDiscountType() == Promotion.DiscountType.PERCENT
                            ? p.getDiscountValue().intValue() + "%"
                            : String.format("%,.0fđ", p.getDiscountValue());
                    String minStr = String.format("%,.0fđ", p.getMinAmount());
                    reply.append("• `").append(p.getPromotionCode()).append("` — Giảm **").append(discountStr)
                         .append("** (đơn từ ").append(minStr).append(")\n");
                }
            }
            followUpPrompts = List.of("📅 Lịch chiếu hôm nay", "🍿 Menu bắp nước & Combo", "💳 Hướng dẫn thanh toán");
        }
        // 6. Hướng dẫn đặt vé, thanh toán & vé QR
        else if (matchesAny(lower, "đặt vé", "thanh toán", "vnpay", "payos", "vietqr", "mã qr", "hủy vé", "hoàn vé")) {
            reply.append("**Quy trình đặt vé siêu tốc tại CinePrime (4 bước):**\n")
                 .append("1. Chọn phim & khung giờ chiếu mong muốn.\n")
                 .append("2. Chọn ghế trên sơ đồ trực quan (ghế được giữ an toàn trong **10 phút**).\n")
                 .append("3. Chọn thêm **Combo Bắp Nước** và nhập mã giảm giá.\n")
                 .append("4. Thanh toán qua **VietQR PayOS** hoặc **VNPay** — Hệ thống tự động gửi **Vé điện tử kèm mã QR** qua Email và lưu tại mục *Vé của tôi*!");
            followUpPrompts = List.of("📅 Lịch chiếu hôm nay", "🎟️ Giá vé & Ưu đãi", "📍 Địa chỉ cụm rạp");
        }
        // 7. Thể loại: Hành động
        else if (matchesAny(lower, "hành động", "action", "chiến đấu", "bắn súng", "võ thuật", "siêu anh hùng")) {
            pickedMovies = findMoviesByKeyword(nowShowing, "hành động", "action", "phiêu lưu");
            reply.append("Nếu bạn đam mê những pha hành động mãn nhãn và kỹ xảo bùng nổ, đây là các siêu phẩm **Hành Động** đang chiếu hot nhất:");
            followUpPrompts = List.of("📅 Lịch chiếu IMAX", "🍿 Menu bắp nước & Combo", "👻 Phim kinh dị giật gân");
        }
        // 8. Thể loại: Hoạt hình / Gia đình / Anime
        else if (matchesAny(lower, "hoạt hình", "trẻ em", "gia đình", "anime", "animation", "thiếu nhi")) {
            pickedMovies = findMoviesByKeyword(nowShowing, "hoạt hình", "gia đình", "anime");
            reply.append("Dành cho gia đình và các bạn nhỏ, đây là những bộ phim **Hoạt Hình & Anime** đáng yêu và giàu ý nghĩa nhất tuần này:");
            followUpPrompts = List.of("🍿 Menu bắp nước & Combo", "🎟️ Giá vé & Ưu đãi", "🎬 Phim sắp chiếu");
        }
        // 9. Thể loại: Kinh dị / Giật gân
        else if (matchesAny(lower, "kinh dị", "ma ", "rùng rợn", "horror", "giật gân", "tâm linh")) {
            pickedMovies = findMoviesByKeyword(nowShowing, "kinh dị", "horror", "giật gân", "bí ẩn");
            reply.append("Chuẩn bị tinh thần cho những phút giây thót tim với âm thanh **Dolby Atmos** sống động qua các tựa phim **Kinh Dị** sau:");
            followUpPrompts = List.of("📅 Lịch chiếu Dolby", "💕 Phim tình cảm hẹn hò", "🍿 Menu bắp nước & Combo");
        }
        // 10. Thể loại: Tình cảm / Hẹn hò / Hài
        else if (matchesAny(lower, "tình cảm", "lãng mạn", "hẹn hò", "couple", "ghế đôi", "hài")) {
            pickedMovies = findMoviesByKeyword(nowShowing, "tình cảm", "lãng mạn", "tâm lý", "hài");
            reply.append("Một buổi hẹn hò hoàn hảo tại **Ghế Đôi Couple** của CinePrime! Dưới đây là những bộ phim **Tình Cảm & Hài Hước** ngọt ngào dành cho bạn:");
            followUpPrompts = List.of("🎟️ Giá vé & Ưu đãi", "🍿 Menu bắp nước & Combo", "📅 Lịch chiếu hôm nay");
        }
        // 11. Phim sắp chiếu
        else if (matchesAny(lower, "sắp chiếu", "bom tấn", "tháng tới", "tuần sau", "sắp ra")) {
            pickedMovies = comingSoon.stream().limit(3).collect(Collectors.toList());
            reply.append("Danh sách các bom tấn **Sắp Chiếu** chuẩn bị đổ bộ cụm rạp CinePrime trong thời gian tới:");
            followUpPrompts = List.of("📅 Lịch chiếu hôm nay", "💥 Phim hành động hay", "🎟️ Giá vé & Ưu đãi");
        }
        // 12. Tìm kiếm tự do theo tên phim / đạo diễn / diễn viên
        else {
            List<MovieDetailResponse> searched = movieService.searchMovies(userMessage);
            if (!searched.isEmpty()) {
                pickedMovies = searched.stream().limit(3).collect(Collectors.toList());
                reply.append("Dựa trên từ khóa **\"").append(userMessage).append("\"**, CineAI tìm thấy các bộ phim phù hợp nhất cho bạn:");
            } else {
                pickedMovies = nowShowing.stream().limit(3).collect(Collectors.toList());
                reply.append("CineAI chưa tìm thấy tựa phim khớp với **\"").append(userMessage)
                     .append("\"**, nhưng rạp đang chiếu những siêu phẩm cực hot sau đây — mời bạn tham khảo nhé:");
            }
            followUpPrompts = List.of("📅 Lịch chiếu hôm nay", "🍿 Menu bắp nước & Combo", "🎟️ Giá vé & Ưu đãi");
        }

        // Gắn kèm suất chiếu thực tế từ DB cho từng phim được gợi ý
        List<MovieSuggestion> enrichedMovies = enrichMoviesWithShowtimes(pickedMovies);

        AiChatResponse response = AiChatResponse.builder()
                .message(reply.toString())
                .suggestedMovies(enrichedMovies)
                .suggestedFoods(suggestedFoods)
                .followUpPrompts(followUpPrompts)
                .build();

        return ResponseEntity.ok(ApiResponse.success(response));
    }

    private List<MovieSuggestion> enrichMoviesWithShowtimes(List<MovieDetailResponse> movies) {
        if (movies == null || movies.isEmpty()) {
            return Collections.emptyList();
        }
        List<Integer> movieIds = movies.stream()
                .map(MovieDetailResponse::getMovieId)
                .filter(Objects::nonNull)
                .collect(Collectors.toList());

        List<Showtime> allShowtimes = showtimeRepository.findByMovieMovieIdInAndStatusWithDetails(movieIds, Showtime.Status.ACTIVE);
        LocalDate today = LocalDate.now();

        Map<Integer, List<Showtime>> groupedByMovie = allShowtimes.stream()
                .filter(s -> s.getShowDate() == null || !s.getShowDate().isBefore(today))
                .collect(Collectors.groupingBy(s -> s.getMovie().getMovieId()));

        List<MovieSuggestion> result = new ArrayList<>();
        for (MovieDetailResponse m : movies) {
            List<ShowtimeChip> chips = groupedByMovie.getOrDefault(m.getMovieId(), Collections.emptyList())
                    .stream()
                    .limit(3)
                    .map(s -> ShowtimeChip.builder()
                            .showtimeId(s.getShowtimeId())
                            .showDate(s.getShowDate() != null ? s.getShowDate().format(DATE_FMT) : "")
                            .startTime(s.getStartTime() != null ? s.getStartTime().format(TIME_FMT) : "")
                            .format(s.getFormat())
                            .price(s.getPrice())
                            .cinemaName(s.getRoom() != null && s.getRoom().getCinema() != null
                                    ? s.getRoom().getCinema().getCinemaName() : "CinePrime")
                            .build())
                    .collect(Collectors.toList());

            result.add(MovieSuggestion.builder()
                    .movieId(m.getMovieId())
                    .movieName(m.getMovieName())
                    .duration(m.getDuration())
                    .posterUrl(m.getPosterUrl())
                    .status(m.getStatus())
                    .categories(m.getCategories())
                    .showtimes(chips)
                    .build());
        }
        return result;
    }

    private boolean matchesAny(String text, String... keywords) {
        for (String kw : keywords) {
            if (text.contains(kw)) {
                return true;
            }
        }
        return false;
    }

    private List<MovieDetailResponse> findMoviesByKeyword(List<MovieDetailResponse> list, String... keywords) {
        List<MovieDetailResponse> result = new ArrayList<>();
        for (MovieDetailResponse m : list) {
            String cats = m.getCategories() != null ? String.join(" ", m.getCategories()) : "";
            String combined = (m.getMovieName() + " " + m.getDescription() + " " + cats).toLowerCase(Locale.ROOT);
            for (String kw : keywords) {
                if (combined.contains(kw.toLowerCase(Locale.ROOT))) {
                    result.add(m);
                    break;
                }
            }
        }
        if (result.isEmpty() && !list.isEmpty()) {
            return list.stream().limit(2).collect(Collectors.toList());
        }
        return result.stream().limit(3).collect(Collectors.toList());
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AiChatRequest {
        private String message;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AiChatResponse {
        private String message;
        private List<MovieSuggestion> suggestedMovies;
        private List<FoodSuggestion> suggestedFoods;
        private List<String> followUpPrompts;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MovieSuggestion {
        private Integer movieId;
        private String movieName;
        private Integer duration;
        private String posterUrl;
        private String status;
        private List<String> categories;
        private List<ShowtimeChip> showtimes;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ShowtimeChip {
        private Integer showtimeId;
        private String showDate;
        private String startTime;
        private String format;
        private BigDecimal price;
        private String cinemaName;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FoodSuggestion {
        private Integer foodId;
        private String foodName;
        private String description;
        private BigDecimal price;
        private String imageUrl;
    }
}
