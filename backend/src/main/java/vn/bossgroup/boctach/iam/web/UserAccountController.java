package vn.bossgroup.boctach.iam.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.bossgroup.boctach.iam.service.UserAccountService;

import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/v1/users")
@PreAuthorize("hasAuthority('admin.user')")
public class UserAccountController {

    private final UserAccountService userAccountService;

    public UserAccountController(UserAccountService userAccountService) {
        this.userAccountService = userAccountService;
    }

    public record CreateAccountRequest(
            @NotBlank @Size(max = 100) String username,
            @NotBlank @Size(max = 200) String displayName,
            @Email @Size(max = 200) String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @NotEmpty Set<@NotBlank String> roleCodes
    ) {
    }

    @GetMapping
    public List<UserAccountService.AccountView> list() {
        return userAccountService.list();
    }

    @GetMapping("/roles")
    public List<UserAccountService.RoleView> roles() {
        return userAccountService.staffRoles();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserAccountService.AccountView create(@Valid @RequestBody CreateAccountRequest request) {
        return userAccountService.create(new UserAccountService.CreateAccountRequest(
                request.username(), request.displayName(), request.email(), request.password(), request.roleCodes()));
    }
}
