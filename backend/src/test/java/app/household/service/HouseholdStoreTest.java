package app.household.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import app.household.model.HouseholdData;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class HouseholdStoreTest {
    @Test
    void startsEmptyAndReloadsHouseholdData() throws Exception {
        var directory = Files.createTempDirectory("household-store-test");
        var path = directory.resolve("household.json");
        var store = new HouseholdStore(JsonMapper.builder().build(), path.toString());

        HouseholdData firstRead = store.load();
        var home = new HouseholdData.House("home", "My Home", "", BigDecimal.ZERO, List.of(), "equal", null);
        store.save(new HouseholdData(List.of(home), List.of(), List.of()));
        HouseholdData secondRead = store.load();

        assertEquals(0, firstRead.houses().size());
        assertEquals(0, firstRead.expenses().size());
        assertEquals(1, secondRead.houses().size());
        assertEquals("My Home", secondRead.houses().get(0).name());
        Files.deleteIfExists(path);
        Files.deleteIfExists(directory);
    }

    @Test
    void persistsCustomRentSharesAcrossReloads() throws Exception {
        var directory = Files.createTempDirectory("household-store-rent-test");
        var path = directory.resolve("household.json");
        var store = new HouseholdStore(JsonMapper.builder().build(), path.toString());
        var residents = List.of(
                new HouseholdData.Resident("long", "Long", BigDecimal.ONE),
                new HouseholdData.Resident("cuong", "Cuong", BigDecimal.ONE));
        var home = new HouseholdData.House(
                "home", "My Home", "", new BigDecimal("1000"), residents, "custom",
                java.util.Map.of("long", new BigDecimal("650"), "cuong", new BigDecimal("350")));

        store.save(new HouseholdData(List.of(home), List.of(), List.of()));
        var reloaded = store.load().houses().get(0);

        assertEquals("custom", reloaded.rentMethod());
        assertEquals(new BigDecimal("650"), reloaded.rentShares().get("long"));
        assertEquals(new BigDecimal("350"), reloaded.rentShares().get("cuong"));
        Files.deleteIfExists(path);
        Files.deleteIfExists(directory);
    }

    @Test
    void loadsHouseholdsWithoutRentSplitSettingsAsLegacyData() throws Exception {
        var directory = Files.createTempDirectory("household-store-legacy-rent-test");
        var path = directory.resolve("household.json");
        Files.writeString(path, """
                {"houses":[{"id":"home","name":"My Home","address":"","rent":1000,"residents":[]}],
                 "expenses":[],"activity":[]}
                """);
        var store = new HouseholdStore(JsonMapper.builder().build(), path.toString());

        var legacyHouse = store.load().houses().get(0);

        assertNull(legacyHouse.rentMethod());
        assertNull(legacyHouse.rentShares());
        Files.deleteIfExists(path);
        Files.deleteIfExists(directory);
    }

    @Test
    void rejectsCustomSplitsThatDoNotMatchTheBillTotal() throws Exception {
        var directory = Files.createTempDirectory("household-store-invalid-test");
        var store = new HouseholdStore(JsonMapper.builder().build(), directory.resolve("household.json").toString());
        HouseholdData initial = store.load();
        var home = new HouseholdData.House("home", "My Home", "", BigDecimal.ZERO,
                List.of(new HouseholdData.Resident("resident", "Resident", BigDecimal.ONE)), "equal", null);
        var invalidExpense = new HouseholdData.Expense(
                "custom-invalid", "home", "Service", "Service Fee",
                new BigDecimal("10"), java.time.YearMonth.now().toString(),
                HouseholdData.SplitMethod.CUSTOM, null,
                java.util.Map.of("resident", new BigDecimal("9")), false);
        var invalidData = new HouseholdData(List.of(home), List.of(invalidExpense), initial.activity());

        assertThrows(IllegalArgumentException.class, () -> store.save(invalidData));
        Files.deleteIfExists(directory.resolve("household.json"));
        Files.deleteIfExists(directory);
    }
}
