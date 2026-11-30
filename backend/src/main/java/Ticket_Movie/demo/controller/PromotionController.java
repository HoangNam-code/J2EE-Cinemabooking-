package Ticket_Movie.demo.controller;

import Ticket_Movie.demo.dto.response.ApiResponse;
import Ticket_Movie.demo.entity.Promotion;
import Ticket_Movie.demo.repository.PromotionRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/promotions")
@RequiredArgsConstructor
@Tag(name = "Promotions", description = "API tra cứu mã giảm giá & voucher đang hiệu lực")
public class PromotionController {

    private final PromotionRepository promotionRepository;

    @GetMapping
    @Operation(summary = "Lấy danh sách các mã giảm giá đang hoạt động và còn hạn sử dụng")
    public ResponseEntity<ApiResponse<List<Promotion>>> getActivePromotions() {
        LocalDate today = LocalDate.now();
        List<Promotion> active = promotionRepository.findByStatus(Promotion.Status.ACTIVE)
                .stream()
                .filter(p -> (p.getStartDate() == null || !today.isBefore(p.getStartDate()))
                        && (p.getEndDate() == null || !today.isAfter(p.getEndDate())))
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success(active));
    }
}
