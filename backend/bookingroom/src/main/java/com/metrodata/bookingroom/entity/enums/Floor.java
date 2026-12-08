package com.metrodata.bookingroom.entity.enums;

import lombok.Getter;

@Getter
public enum Floor {
    FLOOR_18(18, "Lantai 18"),
    FLOOR_37(37, "Lantai 37");

    private final int number;
    private final String label;

    Floor(int number, String label) {
        this.number = number;
        this.label = label;
    }
}

