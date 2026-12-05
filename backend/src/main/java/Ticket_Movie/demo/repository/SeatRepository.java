package Ticket_Movie.demo.repository;

import Ticket_Movie.demo.entity.Seat;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface SeatRepository extends JpaRepository<Seat, Integer> {
    List<Seat> findByRoomRoomIdOrderByRowNameAscSeatNumberAsc(Integer roomId);
    List<Seat> findBySeatIdIn(List<Integer> seatIds);

    /**
     * Khóa bi quan (PESSIMISTIC_WRITE - SELECT ... FOR UPDATE) theo thứ tự seatId tăng dần
     * để chống trùng ghế (Double Booking) mà không cần dùng Isolation.SERIALIZABLE và tránh deadlock AB-BA.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Seat s WHERE s.seatId IN :seatIds ORDER BY s.seatId ASC")
    List<Seat> findBySeatIdInWithLock(@Param("seatIds") Collection<Integer> seatIds);
}
