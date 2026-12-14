package com.smartseat.route;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface RouteRepository extends JpaRepository<Route, Long> {

    boolean existsByNameIgnoreCase(String name);

    java.util.Optional<Route> findByNameIgnoreCase(String name);

    List<Route> findAllByOrderByNameAsc();

    /** Routes on which `from` comes before `to`. */
    @Query("""
            select distinct r from Route r
              join r.stops a
              join r.stops b
            where r.active = true
              and a.stop.id = :fromId and b.stop.id = :toId
              and a.sequence < b.sequence
            """)
    List<Route> findServing(@Param("fromId") Long fromId, @Param("toId") Long toId);
}
