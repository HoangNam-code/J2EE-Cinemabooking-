# 🎬 CINEPRIME — Hệ Thống Đặt Vé Xem Phim Trực Tuyến

<div align="center">

![Java](https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3.4-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![Spring GraphQL](https://img.shields.io/badge/Spring%20for%20GraphQL-1.3-E10098?style=for-the-badge&logo=graphql&logoColor=white)
![React](https://img.shields.io/badge/React-18.2-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5.1-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)

**Đồ Án Môn Học: Phát Triển Ứng Dụng Web J2EE / Java Doanh Nghiệp**  
*Kiến trúc Client–Server hiện đại kết hợp song song **RESTful API** và **Spring for GraphQL (`@BatchMapping`)**, tích hợp thanh toán trực tuyến **VNPay & VietQR PayOS**, xác thực **OTP Email & Google/Facebook OAuth**, vé điện tử **QR Code** và phân quyền **RBAC 3 cấp độ**.*

[Hướng Dẫn Vận Hành](#-hướng-dẫn-vận-hành-đồ-án) • [Công Nghệ Sử Dụng](#-công-nghệ-sử-dụng) • [Cấu Trúc Thư Mục](#-cấu-trúc-thư-mục) • [Tài Khoản Demo](#-tài-khoản-demo) • [Kiểm Thử GraphQL](#-kiểm-thử-spring-for-graphql)

</div>

---

## 📋 Tổng Quan Hệ Thống

**CinePrime** được xây dựng theo chuẩn ứng dụng web doanh nghiệp với 3 phân hệ người dùng độc lập (`ADMIN`, `STAFF`, `CUSTOMER`):

| Phân hệ / Tính năng | Mô tả giải pháp |
| :--- | :--- |
| **Xác thực & Bảo mật** | Đăng nhập JWT Bearer Stateless, Google Sign-In (`google-api-client`), Facebook OAuth, đăng ký tài khoản với mã xác thực **OTP 6 chữ số** qua **Spring Mail** (Gmail SMTP). |
| **Phân quyền RBAC 3 cấp** | `ADMIN` (Quản trị toàn hệ thống), `STAFF` (Soát vé QR, kho bắp nước, bảo trì ghế), `CUSTOMER` (Đặt vé, chọn ghế thời gian thực, ví vé QR). |
| **Đặt vé & Giữ ghế** | Giao dịch mức cô lập `SERIALIZABLE` chống trùng ghế (Double Booking), Cron Job tự động giải phóng ghế hết hạn giữ chỗ. |
| **Thanh toán trực tuyến** | Tích hợp **VNPay Sandbox** (chữ ký số HMAC-SHA512) và **VietQR PayOS** (tạo mã QR chuyển khoản tự động kèm Webhook IPN). |
| **Vé điện tử QR Code** | Tự động sinh mã QR bằng thư viện **ZXing**, đính kèm ảnh QR trực tiếp vào email xác nhận đặt vé. |
| **Seminar Spring for GraphQL** | Tích hợp hoàn chỉnh `/graphql` và `/graphiql`, áp dụng `@BatchMapping` giải quyết triệt để bài toán **N+1 Query** và `GlobalGraphQlExceptionHandler` chuẩn đặc tả. |
| **Trợ lý ảo CineAI** | Tích hợp Google Gemini tư vấn phim, gợi ý suất chiếu thông minh ngay trên giao diện khách hàng. |

---

## 🛠 Công Nghệ Sử Dụng

### 1. Backend (`/backend`)
- **Nền tảng lõi:** Java 17, Spring Boot `3.3.4` (`spring-boot-starter-web`, `spring-boot-starter-validation`).
- **Bảo mật & Xác thực:** Spring Security 6, JJWT (`0.11.5`), BCrypt Password Encoder, Google API Client (`2.7.0`).
- **Truy vấn dữ liệu & ORM:** Spring Data JPA, Hibernate ORM `6.5`, MySQL Connector/J (`8.x`), HikariCP.
- **Seminar GraphQL:** `spring-boot-starter-graphql` (`@QueryMapping`, `@MutationMapping`, `@BatchMapping`, `@GraphQlExceptionHandler`).
- **Email & QR Code:** `spring-boot-starter-mail` (JavaMailSender Async), Google ZXing (`3.5.2`).
- **Tài liệu API & Tiện ích:** Springdoc OpenAPI / Swagger UI (`2.5.0`), Lombok (`1.18.34`).

### 2. Frontend (`/frontend`)
- **Thư viện lõi:** React `18.2.0`, Vite `5.1.6`, React Router DOM `6.22.3`.
- **Giao diện & Hiệu ứng:** Tailwind CSS `3.4.19`, Framer Motion `14.1.0`, Lucide React `0.344.0`, font `Plus Jakarta Sans` & `JetBrains Mono`.
- **Tiện ích người dùng:** `qrcode.react` (`4.2.0`), Sonner Toast (`2.0.8`), Fetch API.

### 3. Cơ Sở Dữ Liệu & Hạ Tầng
- **CSDL:** MySQL `8.0` (`utf8mb4_unicode_ci`).
- **Triển khai:** Docker & Docker Compose, Nginx (phục vụ Frontend SPA).

---

## 📂 Cấu Trúc Thư Mục

```text
CinemaBooking_Project/
├── backend/                                      # Dự án Backend (Spring Boot 3.3.4 - Maven)
│   ├── src/main/java/Ticket_Movie/demo/
│   │   ├── config/                               # SecurityConfig, CorsConfig, SwaggerConfig, VnpayConfig
│   │   ├── controller/                           # REST Controllers (Auth, Movie, Booking, Payment, Staff, AI)
│   │   │   ├── admin/                            # Controllers quản trị viên
│   │   │   └── graphql/                          # CinemaGraphQLController (Query, Mutation, @BatchMapping)
│   │   ├── dto/                                  # Request & Response DTOs
│   │   ├── entity/                               # 13 JPA Entities (User, Movie, Room, Seat, Showtime, Booking...)
│   │   ├── exception/                            # GlobalExceptionHandler (REST) & GlobalGraphQlExceptionHandler
│   │   ├── repository/                           # 12 Spring Data JPA Repositories
│   │   ├── schedule/                             # Scheduled Tasks (Nhả ghế quá hạn, đồng bộ PayOS)
│   │   ├── security/                             # JwtTokenProvider, JwtAuthFilter, CustomUserDetailsService
│   │   └── service/ & service/impl/              # Tầng nghiệp vụ & xử lý giao dịch @Transactional
│   ├── src/main/resources/
│   │   ├── application.properties                # Cấu hình MySQL, JWT, SMTP, VNPay, PayOS, GraphQL
│   │   ├── graphql/schema.graphqls               # Schema GraphQL (Query, Mutation, Input, Types)
│   │   └── graphiql/index.html                   # Giao diện GraphiQL IDE ổn định (jsDelivr CDN)
│   ├── Dockerfile
│   └── pom.xml
│
├── frontend/                                     # Dự án Frontend (React 18 + Vite)
│   ├── src/
│   │   ├── api/                                  # axiosClient.js & index.js (REST + graphqlApi)
│   │   ├── components/
│   │   │   ├── admin/                            # SeminarGraphQLStudio.jsx (Console kiểm thử GraphQL)
│   │   │   ├── booking/                          # TicketPassModal.jsx (Vé điện tử & QR)
│   │   │   ├── common/                           # Navbar, Footer, LoadingSpinner, MovieImage
│   │   │   └── home/                             # ComingSoonSlider, FormatsShowcase
│   │   ├── pages/
│   │   │   ├── admin/DashboardPage.jsx           # Quản trị Phim, Thể loại, Lịch chiếu, Đơn hàng, User, GraphQL
│   │   │   ├── HomePage.jsx                      # Trang chủ, tìm kiếm & lọc phim thông minh
│   │   │   ├── MovieDetailPage.jsx               # Chi tiết phim (nạp Movie + Showtimes qua GraphQL)
│   │   │   ├── BookingSeatPage.jsx               # Sơ đồ chọn ghế thời gian thực
│   │   │   ├── BookingComboPage.jsx              # Chọn combo bắp nước
│   │   │   ├── PaymentPage.jsx                   # Thanh toán VNPay / VietQR PayOS
│   │   │   ├── MyTicketsPage.jsx                 # Ví vé điện tử cá nhân
│   │   │   └── StaffTicketScannerPage.jsx        # Bàn làm việc nhân viên soát vé QR
│   │   ├── router/                               # ProtectedRoute, AdminRoute, StaffRoute
│   │   └── store/                                # AuthContext
│   ├── Dockerfile
│   └── package.json
│
├── database/                                     # Tập lệnh SQL khởi tạo & dữ liệu mẫu
│   ├── cinemabooking_schema.sql                  # Tạo bảng & ràng buộc khóa ngoại
│   ├── cinemabooking_sample_data.sql             # Tài khoản demo, rạp, phòng, combo bắp nước
│   ├── update_seats_84.sql                       # Ma trận ghế phòng chiếu chuẩn
│   └── import_cellphones_movies.sql              # Bộ dữ liệu 85+ phim chiếu rạp
│
├── docs/                                         # Tài liệu báo cáo, sơ đồ kiến trúc, Postman Collection
├── docker-compose.yml                            # Khởi chạy toàn hệ thống bằng Docker
└── README.md                                     # Tài liệu hướng dẫn dự án
```

---

## 👥 Tài Khoản Demo

Hệ thống được nạp sẵn 3 nhóm tài khoản phục vụ kiểm thử và báo cáo:

| Vai trò | Tên đăng nhập | Mật khẩu | Đường dẫn truy cập & Chức năng chính |
| :--- | :---: | :---: | :--- |
| **Quản trị viên (`ADMIN`)** | `admin` | `123456` | `/admin` — Quản lý phim, thể loại, xếp lịch chiếu, quản lý đơn vé, phân quyền người dùng, **Seminar GraphQL Studio**. |
| **Nhân viên rạp (`STAFF`)** | `staff01` | `123456` | `/staff/scanner` — Quét mã QR check-in vé, cập nhật trạng thái bắp nước, khóa/mở bảo trì ghế phòng chiếu. |
| **Khách hàng (`CUSTOMER`)** | `customer01` | `123456` | `/` & `/my-tickets` — Tìm kiếm phim, xem lịch chiếu, đặt ghế, chọn combo, thanh toán online, xem vé QR. |

> **Lưu ý:** Khách hàng cũng có thể đăng ký tài khoản mới trực tiếp tại `/register` (nhận mã OTP qua Email) hoặc đăng nhập nhanh bằng **Google / Facebook**.

---

## 🚀 Hướng Dẫn Vận Hành Đồ Án

### Yêu cầu môi trường
- **Java JDK 17+** (đã cấu hình biến môi trường `JAVA_HOME`)
- **Node.js 18+** & `npm`
- **MySQL 8.0+** (đang chạy tại cổng `3306`)

### Bước 1: Khởi tạo Cơ sở dữ liệu MySQL
Mở MySQL Workbench / phpMyAdmin / DBeaver, tạo database và chạy lần lượt **4 file SQL** theo đúng thứ tự:

```sql
CREATE DATABASE cinemabooking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cinemabooking;
```

1. `database/cinemabooking_schema.sql` — Tạo cấu trúc bảng.
2. `database/cinemabooking_sample_data.sql` — Nạp tài khoản demo (`admin`, `staff01`, `customer01`), rạp, phòng chiếu, suất chiếu, bắp nước.
3. `database/update_seats_84.sql` — Nạp danh sách ghế chuẩn cho các phòng chiếu.
4. `database/import_cellphones_movies.sql` — Nạp hơn 85+ phim mẫu.

*(Kiểm tra lại `spring.datasource.username` và `spring.datasource.password` trong [application.properties](file:///e:/Project/CinemaBooking_Project/backend/src/main/resources/application.properties) cho khớp với MySQL trên máy của bạn).*

### Bước 2: Khởi chạy Backend (Spring Boot)
Mở Terminal tại thư mục gốc dự án:

```powershell
# Trên Windows (PowerShell)
cd backend
.\mvnw.cmd spring-boot:run
```
```bash
# Trên macOS / Linux
cd backend
./mvnw spring-boot:run
```

### Bước 3: Khởi chạy Frontend (React + Vite)
Mở một cửa sổ Terminal thứ hai:

```bash
cd frontend
npm install
npm run dev
```

### Bước 4: Khởi chạy 1-Click với Docker (Tuỳ chọn)
Nếu máy đã cài đặt **Docker Desktop**:
```bash
docker-compose up --build -d
```

### Địa chỉ truy cập các dịch vụ
| Dịch vụ | Đường dẫn (URL) |
| :--- | :--- |
| **Website Người dùng (Frontend)** | `http://localhost:5173` |
| **Trang Quản trị & GraphQL Studio** | `http://localhost:5173/admin` |
| **RESTful API Base URL** | `http://localhost:8088/api/v1` |
| **GraphiQL IDE (Kiểm thử GraphQL)** | `http://localhost:8088/graphiql` |
| **Swagger OpenAPI Documentation** | `http://localhost:8088/swagger-ui.html` |

---

## ⚡ Kiểm Thử Spring for GraphQL

Bạn có thể kiểm thử toàn bộ câu truy vấn dưới đây trực tiếp tại **`http://localhost:8088/graphiql`** hoặc trong giao diện quản trị **`Admin → Seminar GraphQL Studio`**.

### 1. Tìm kiếm & Truy vấn lồng nhau (`@BatchMapping` chống N+1 Query)

#### a) Lấy danh sách phim kèm toàn bộ suất chiếu (1 SQL Batch duy nhất)
```graphql
query GetMoviesWithShowtimes {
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
}
```

#### b) Tìm kiếm phim theo từ khóa
```graphql
query SearchMoviesByKeyword {
  searchMovies(query: "Orion") {
    movieId
    movieName
    director
    duration
    status
    categories
  }
}
```

#### c) Truy vấn chi tiết phim theo ID & Sơ đồ ghế
```graphql
query GetMovieAndSeatMap {
  movieById(id: 1) {
    movieId
    movieName
    director
    releaseDate
    showtimes {
      showtimeId
      showDate
      startTime
      price
    }
  }
  seatMap(showtimeId: 1) {
    roomName
    cinemaName
    basePrice
    seats {
      seatCode
      seatType
      price
      status
    }
  }
}
```

---

### 2. Thêm mới dữ liệu (`Mutation` — `createMovie`)

```graphql
mutation CreateNewMovie {
  createMovie(input: {
    movieName: "Avatar: Dòng Chảy Của Nước (GraphQL Test)"
    duration: 192
    director: "James Cameron"
    actors: "Sam Worthington, Zoe Saldana"
    description: "Bộ phim sử thi khoa học viễn tưởng được thêm qua GraphQL Mutation."
    releaseDate: "2026-12-15"
    endDate: "2027-02-15"
    posterUrl: "https://image.tmdb.org/t/p/w500/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg"
    status: "NOW_SHOWING"
    categoryIds: [1, 2]
  }) {
    movieId
    movieName
    duration
    status
    categories
  }
}
```

---

### 3. Cập nhật / Sửa dữ liệu (`Mutation` — `updateMovie`)
*(Thay `id` bằng `movieId` vừa được tạo ở bước trên hoặc một ID phim có sẵn)*

```graphql
mutation UpdateExistingMovie {
  updateMovie(
    id: 1,
    input: {
      movieName: "Biên Niên Sử Orion: Tiếng Vọng Vĩnh Hằng (Bản IMAX)"
      duration: 168
      director: "Christopher Nolan"
      actors: "Cillian Murphy, Emily Blunt"
      description: "Đã cập nhật thông tin phim thông qua Spring for GraphQL Mutation."
      releaseDate: "2026-10-16"
      endDate: "2026-12-31"
      status: "NOW_SHOWING"
      categoryIds: [1]
    }
  ) {
    movieId
    movieName
    duration
    director
    status
  }
}
```

---

### 4. Xoá & Huỷ dữ liệu (`Mutation` — `deleteMovie` & `cancelBooking`)

#### a) Xoá phim theo ID
```graphql
mutation DeleteMovieById {
  deleteMovie(id: 99)
}
```

#### b) Huỷ đơn đặt vé theo ID
```graphql
mutation CancelBookingById {
  cancelBooking(bookingId: 1)
}
```

---

### 5. Kiểm thử Xử lý Ngoại lệ chuẩn GraphQL (`GlobalGraphQlExceptionHandler`)

```graphql
query TestNotFoundException {
  movieById(id: 999999) {
    movieId
    movieName
  }
}
```
> **Kết quả kỳ vọng:** Hệ thống trả về cấu trúc `errors` chuẩn GraphQL Specification với `extensions.errorCode = "RESOURCE_NOT_FOUND"` và `extensions.status = 404`.

---

## 👨‍💻 Tác Giả & Bản Quyền

- **Đề tài:** Hệ Thống Đặt Vé Xem Phim Trực Tuyến CinePrime — Đồ Án Môn Học J2EE / Java Doanh Nghiệp
- **Tác giả:** Đặng Hoàng Nam ([@HoangNam-code](https://github.com/HoangNam-code))
- **Repository:** [https://github.com/HoangNam-code/J2EE-Cinemabooking-](https://github.com/HoangNam-code/J2EE-Cinemabooking-)
- **Bản quyền:** © 2026 **CinePrime Project**. Mã nguồn được phát triển phục vụ mục đích học tập, nghiên cứu chuyên đề **Spring for GraphQL** và báo cáo đồ án môn học. Mọi quyền được bảo lưu.
