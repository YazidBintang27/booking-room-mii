package com.metrodata.bookingroom.entity.enums;

import lombok.Getter;

@Getter
public enum Floor {
    FLOOR_18(18, "Lantai 18", "LT18"),
    FLOOR_37(37, "Lantai 37", "LT37");

    private final int number;
    private final String label;
    private final String codePrefix;

    Floor(int number, String label, String codePrefix) {
        this.number = number;
        this.label = label;
        this.codePrefix = codePrefix;
    }
}

