package app.household.web;

import app.household.model.HouseholdData;
import app.household.service.HouseholdStore;
import java.io.IOException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class HouseholdController {
    private final HouseholdStore store;

    public HouseholdController(HouseholdStore store) {
        this.store = store;
    }

    @GetMapping("/health")
    public HealthResponse health() {
        return new HealthResponse("ok");
    }

    @GetMapping("/household")
    public ResponseEntity<HouseholdData> getHousehold() throws IOException {
        boolean initialized = store.hasPersistedData();
        return ResponseEntity.ok()
                .header("X-Household-Initialized", Boolean.toString(initialized))
                .body(store.load());
    }

    @PutMapping("/household")
    public HouseholdData saveHousehold(@RequestBody HouseholdData data) throws IOException {
        return store.save(data);
    }

    public record HealthResponse(String status) {}
}
