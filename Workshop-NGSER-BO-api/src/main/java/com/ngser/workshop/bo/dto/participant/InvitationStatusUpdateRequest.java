package com.ngser.workshop.bo.dto.participant;

import com.ngser.workshop.bo.domain.enums.InvitationStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class InvitationStatusUpdateRequest {
    @NotNull
    private InvitationStatus invitationStatus;
}
