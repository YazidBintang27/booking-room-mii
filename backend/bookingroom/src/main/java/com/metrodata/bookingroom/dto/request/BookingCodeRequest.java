package com.metrodata.bookingroom.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookingCodeRequest {
    @NotBlank(message = "Kode booking wajib diisi")
    @Size(max = 20, message = "Kode booking maksimal 20 karakter")
    private String bookingCode;
}
