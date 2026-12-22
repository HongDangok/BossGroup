package vn.bossgroup.boctach.iam.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import vn.bossgroup.boctach.common.domain.TenantEntity;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "users")
@Getter
@Setter
public class UserAccount extends TenantEntity {

    @Column(nullable = false, unique = true, length = 100)
    private String username;

    @Column(length = 200)
    private String email;

    @Column(nullable = false, length = 255)
    private String passwordHash;

    @Column(length = 200)
    private String displayName;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false)
    private boolean pendingApproval = false;

    @Column(nullable = false)
    private int loginCount = 0;

    @Column
    private Instant lastLoginAt;

    @Column(nullable = false)
    private boolean mustChangePassword = false;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(name = "user_roles",
            joinColumns = @JoinColumn(name = "user_id"),
            inverseJoinColumns = @JoinColumn(name = "role_id"))
    private Set<Role> roles = new HashSet<>();
}
