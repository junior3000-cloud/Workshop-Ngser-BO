package com.ngser.workshop.bo.dto.participant;

import com.ngser.workshop.bo.domain.enums.InvitationStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ParticipantRequest {
    @NotBlank
    private String firstname;
    @NotBlank
    private String lastname;
    private String company;
    private String position;
    @NotBlank @Email
    private String email;
    private String phone;
    private InvitationStatus invitationStatus;
}
