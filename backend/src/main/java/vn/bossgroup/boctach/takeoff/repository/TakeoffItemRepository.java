package vn.bossgroup.boctach.takeoff.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.bossgroup.boctach.takeoff.domain.TakeoffItem;

import java.util.List;
import java.util.UUID;

public interface TakeoffItemRepository extends JpaRepository<TakeoffItem, UUID> {

    List<TakeoffItem> findByTakeoffIdOrderByLineNoAsc(UUID takeoffId);
}
