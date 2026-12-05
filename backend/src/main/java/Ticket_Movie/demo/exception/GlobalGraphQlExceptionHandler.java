package Ticket_Movie.demo.exception;

import graphql.GraphQLError;
import graphql.schema.DataFetchingEnvironment;
import lombok.extern.slf4j.Slf4j;
import org.springframework.graphql.data.method.annotation.GraphQlExceptionHandler;
import org.springframework.graphql.execution.ErrorType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.ControllerAdvice;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Bộ xử lý ngoại lệ tập trung cho Spring for GraphQL trong hệ thống CinemaBooking.
 * Kế thừa kiến trúc từ đề tài Seminar J2EE (Spring for GraphQL).
 * Chuyển đổi các ngoại lệ nghiệp vụ (ResourceNotFoundException, AppException,...)
 * sang cấu trúc chuẩn GraphQLError theo đặc tả GraphQL Specification.
 */
@ControllerAdvice
@Slf4j
public class GlobalGraphQlExceptionHandler {

    @GraphQlExceptionHandler(ResourceNotFoundException.class)
    public GraphQLError handleResourceNotFoundException(
            ResourceNotFoundException ex,
            DataFetchingEnvironment env
    ) {
        log.warn("GraphQL ResourceNotFound: {}", ex.getMessage());
        Map<String, Object> extensions = new LinkedHashMap<>();
        extensions.put("errorCode", "RESOURCE_NOT_FOUND");
        extensions.put("status", 404);
        extensions.put("timestamp", Instant.now().toString());

        return GraphQLError.newError()
                .errorType(ErrorType.NOT_FOUND)
                .message(ex.getMessage())
                .path(env.getExecutionStepInfo().getPath())
                .location(env.getField().getSourceLocation())
                .extensions(extensions)
                .build();
    }

    @GraphQlExceptionHandler(SeatAlreadyBookedException.class)
    public GraphQLError handleSeatAlreadyBookedException(
            SeatAlreadyBookedException ex,
            DataFetchingEnvironment env
    ) {
        log.warn("GraphQL SeatAlreadyBooked: {}", ex.getMessage());
        Map<String, Object> extensions = new LinkedHashMap<>();
        extensions.put("errorCode", "SEAT_ALREADY_BOOKED");
        extensions.put("status", 409);
        extensions.put("timestamp", Instant.now().toString());

        return GraphQLError.newError()
                .errorType(ErrorType.BAD_REQUEST)
                .message(ex.getMessage())
                .path(env.getExecutionStepInfo().getPath())
                .location(env.getField().getSourceLocation())
                .extensions(extensions)
                .build();
    }

    @GraphQlExceptionHandler(AppException.class)
    public GraphQLError handleAppException(
            AppException ex,
            DataFetchingEnvironment env
    ) {
        log.warn("GraphQL AppException: {}", ex.getMessage());
        Map<String, Object> extensions = new LinkedHashMap<>();
        extensions.put("errorCode", "APP_EXCEPTION");
        extensions.put("status", ex.getStatus());
        extensions.put("timestamp", Instant.now().toString());

        ErrorType errorType = (ex.getStatus() == 404) ? ErrorType.NOT_FOUND :
                             (ex.getStatus() == 401) ? ErrorType.UNAUTHORIZED :
                             (ex.getStatus() == 403) ? ErrorType.FORBIDDEN : ErrorType.BAD_REQUEST;

        return GraphQLError.newError()
                .errorType(errorType)
                .message(ex.getMessage())
                .path(env.getExecutionStepInfo().getPath())
                .location(env.getField().getSourceLocation())
                .extensions(extensions)
                .build();
    }

    @GraphQlExceptionHandler(IllegalArgumentException.class)
    public GraphQLError handleIllegalArgumentException(
            IllegalArgumentException ex,
            DataFetchingEnvironment env
    ) {
        log.warn("GraphQL IllegalArgument: {}", ex.getMessage());
        Map<String, Object> extensions = new LinkedHashMap<>();
        extensions.put("errorCode", "INVALID_ARGUMENT");
        extensions.put("status", 400);
        extensions.put("timestamp", Instant.now().toString());

        return GraphQLError.newError()
                .errorType(ErrorType.BAD_REQUEST)
                .message(ex.getMessage())
                .path(env.getExecutionStepInfo().getPath())
                .location(env.getField().getSourceLocation())
                .extensions(extensions)
                .build();
    }

    @GraphQlExceptionHandler(AccessDeniedException.class)
    public GraphQLError handleAccessDeniedException(
            AccessDeniedException ex,
            DataFetchingEnvironment env
    ) {
        log.warn("GraphQL AccessDenied: {}", ex.getMessage());
        Map<String, Object> extensions = new LinkedHashMap<>();
        extensions.put("errorCode", "ACCESS_DENIED");
        extensions.put("status", 403);
        extensions.put("timestamp", Instant.now().toString());

        return GraphQLError.newError()
                .errorType(ErrorType.FORBIDDEN)
                .message("Bạn không có quyền thực hiện thao tác này (yêu cầu đăng nhập hoặc quyền ADMIN).")
                .path(env.getExecutionStepInfo().getPath())
                .location(env.getField().getSourceLocation())
                .extensions(extensions)
                .build();
    }

    @GraphQlExceptionHandler(AuthenticationException.class)
    public GraphQLError handleAuthenticationException(
            AuthenticationException ex,
            DataFetchingEnvironment env
    ) {
        log.warn("GraphQL Unauthorized: {}", ex.getMessage());
        Map<String, Object> extensions = new LinkedHashMap<>();
        extensions.put("errorCode", "UNAUTHORIZED");
        extensions.put("status", 401);
        extensions.put("timestamp", Instant.now().toString());

        return GraphQLError.newError()
                .errorType(ErrorType.UNAUTHORIZED)
                .message("Vui lòng đăng nhập để thực hiện thao tác này.")
                .path(env.getExecutionStepInfo().getPath())
                .location(env.getField().getSourceLocation())
                .extensions(extensions)
                .build();
    }

    @GraphQlExceptionHandler(Exception.class)
    public GraphQLError handleGenericException(
            Exception ex,
            DataFetchingEnvironment env
    ) {
        log.error("GraphQL Internal Error: ", ex);
        Map<String, Object> extensions = new LinkedHashMap<>();
        extensions.put("errorCode", "INTERNAL_SERVER_ERROR");
        extensions.put("status", 500);
        extensions.put("timestamp", Instant.now().toString());

        return GraphQLError.newError()
                .errorType(ErrorType.INTERNAL_ERROR)
                .message("Đã xảy ra lỗi máy chủ nội bộ: " + ex.getMessage())
                .path(env.getExecutionStepInfo().getPath())
                .location(env.getField().getSourceLocation())
                .extensions(extensions)
                .build();
    }
}
