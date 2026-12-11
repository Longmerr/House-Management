package app.household.service;

import app.household.model.HouseholdData;
import app.household.model.HouseholdData.Expense;
import app.household.model.HouseholdData.House;
import app.household.model.HouseholdData.Resident;
import app.household.model.HouseholdData.SplitMethod;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.YearMonth;
import java.util.List;
import java.util.Set;
import tools.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class HouseholdStore {
    private static final Set<String> CATEGORIES =
            Set.of("Rent", "Electricity", "Water", "Wi-Fi", "Service Fee", "Other");

    private final ObjectMapper objectMapper;
    private final Path dataFile;

    public HouseholdStore(
            ObjectMapper objectMapper,
            @Value("${household.data-file:${user.home}/.household-manager/household-data.json}") String dataFile
    ) {
        this.objectMapper = objectMapper;
        this.dataFile = Path.of(dataFile).toAbsolutePath().normalize();
    }

    public synchronized HouseholdData load() throws IOException {
        if (Files.exists(dataFile)) {
            return validate(objectMapper.readValue(dataFile.toFile(), HouseholdData.class));
        }
        return save(emptyData());
    }

    public boolean hasPersistedData() {
        return Files.exists(dataFile);
    }

    public synchronized HouseholdData save(HouseholdData data) throws IOException {
        HouseholdData validated = validate(data);
        Path parent = dataFile.getParent();
        if (parent != null) {
            Files.createDirectories(parent);
        }
        Path temporary = dataFile.resolveSibling(dataFile.getFileName() + ".tmp");
        objectMapper.writerWithDefaultPrettyPrinter().writeValue(temporary.toFile(), validated);
        try {
            Files.move(temporary, dataFile, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } catch (AtomicMoveNotSupportedException exception) {
            Files.move(temporary, dataFile, StandardCopyOption.REPLACE_EXISTING);
        }
        return validated;
    }

    private HouseholdData validate(HouseholdData data) {
        if (data == null || data.houses() == null || data.expenses() == null || data.activity() == null) {
            throw new IllegalArgumentException("Households, expenses, and activity are required.");
        }
        Set<String> houseIds = data.houses().stream().map(House::id).collect(java.util.stream.Collectors.toSet());
        for (House house : data.houses()) {
            if (blank(house.id()) || blank(house.name()) || house.residents() == null) {
                throw new IllegalArgumentException("Each house needs an ID, a name, and a resident list.");
            }
            if (house.rentMethod() != null
                    && !Set.of("equal", "custom").contains(house.rentMethod())) {
                throw new IllegalArgumentException("Rent split method must be equal or custom.");
            }
            if ("custom".equals(house.rentMethod())) {
                if (house.rent() == null || house.rentShares() == null
                        || house.rentShares().values().stream().anyMatch(java.util.Objects::isNull)) {
                    throw new IllegalArgumentException("Custom rent shares and a rent amount are required.");
                }
                BigDecimal splitTotal = house.rentShares().values().stream()
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
                if (splitTotal.compareTo(house.rent()) != 0) {
                    throw new IllegalArgumentException("Custom resident rent shares must add up to the monthly rent.");
                }
            }
            for (Resident resident : house.residents()) {
                if (blank(resident.id()) || blank(resident.name()) || resident.weight() == null || resident.weight().signum() <= 0) {
                    throw new IllegalArgumentException("Each resident needs an ID, a name, and a positive weight.");
                }
            }
        }
        for (Expense expense : data.expenses()) {
            if (blank(expense.id()) || blank(expense.name()) || !CATEGORIES.contains(expense.category())
                    || expense.amount() == null || expense.amount().signum() <= 0
                    || !houseIds.contains(expense.houseId()) || expense.method() == null) {
                throw new IllegalArgumentException("Each bill needs a valid house, category, name, amount, and split method.");
            }
            try {
                YearMonth.parse(expense.month());
            } catch (RuntimeException exception) {
                throw new IllegalArgumentException("Each bill needs a valid billing month in YYYY-MM format.");
            }
            if (expense.method() == SplitMethod.CUSTOM) {
                BigDecimal splitTotal = expense.custom() == null
                        ? BigDecimal.ZERO
                        : expense.custom().values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
                if (splitTotal.compareTo(expense.amount()) != 0) {
                    throw new IllegalArgumentException("Custom resident amounts must add up to the bill total.");
                }
            }
            if (expense.method() == SplitMethod.WEIGHTED && expense.weights() != null
                    && expense.weights().values().stream().anyMatch(weight -> weight == null || weight.signum() <= 0)) {
                throw new IllegalArgumentException("Weighted split values must be greater than zero.");
            }
        }
        return data;
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }

    private static HouseholdData emptyData() {
        return new HouseholdData(List.of(), List.of(), List.of());
    }
}
