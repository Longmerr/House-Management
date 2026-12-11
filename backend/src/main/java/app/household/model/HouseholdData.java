package app.household.model;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record HouseholdData(
        List<House> houses,
        List<Expense> expenses,
        List<Activity> activity
) {
    public record House(
            String id,
            String name,
            String address,
            BigDecimal rent,
            List<Resident> residents,
            String rentMethod,
            Map<String, BigDecimal> rentShares
    ) {}

    public record Resident(
            String id,
            String name,
            BigDecimal weight
    ) {}

    public record Expense(
            String id,
            String houseId,
            String name,
            String category,
            BigDecimal amount,
            String month,
            SplitMethod method,
            Map<String, BigDecimal> weights,
            Map<String, BigDecimal> custom,
            boolean paid
    ) {}

    public record Activity(
            String id,
            String houseId,
            String name,
            String detail,
            BigDecimal amount,
            String time
    ) {}

    public enum SplitMethod {
        EQUAL("equal"),
        WEIGHTED("weighted"),
        CUSTOM("custom");

        private final String value;

        SplitMethod(String value) {
            this.value = value;
        }

        @com.fasterxml.jackson.annotation.JsonValue
        public String value() {
            return value;
        }

        @com.fasterxml.jackson.annotation.JsonCreator
        public static SplitMethod fromValue(String value) {
            for (SplitMethod method : values()) {
                if (method.value.equalsIgnoreCase(value)) {
                    return method;
                }
            }
            throw new IllegalArgumentException("Unsupported expense split method.");
        }
    }
}
