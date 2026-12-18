import i18next from "i18next";
import {SITE_TITLE_SHORT} from "./siteConstants";

// Builders for the tutor and teacher account request emails, which are sent through the contact form. Used by the
// account request pages and by the registration flow.

export const TUTOR_ACCOUNT_REQUEST_SUBJECT = "Tutor Account Request";
export const TEACHER_ACCOUNT_REQUEST_SUBJECT = i18next.t("common:label.teacherAccountRequestSubject");

interface TutorAccountRequestDetails {
    firstName: string;
    lastName: string;
    subjects?: string[];
    reason?: string;
}

export const tutorAccountRequestMessage = ({firstName, lastName, subjects = [], reason}: TutorAccountRequestDetails) =>
    "Hello,\n\n" +
    `Please could you convert my ${SITE_TITLE_SHORT} account into a tutor account.` + "\n\n" +
    (subjects.length > 0 ? ("I would like to teach subjects: " + subjects.join(", ") + "\n\n") : "") +
    (reason ? "I would like to upgrade because: " + reason + "\n\n" : "") +
    "Thanks, \n\n" + firstName + " " + lastName;

interface TeacherAccountRequestDetails {
    firstName: string;
    lastName: string;
    school?: string;
    verificationDetails?: string;
    otherInformation?: string;
}

export const teacherAccountRequestMessage = ({firstName, lastName, school, verificationDetails, otherInformation = ""}: TeacherAccountRequestDetails) =>
    i18next.t("sci:auth.teacherRequest.emailBody", {
        requestLine: `Please could you convert my ${SITE_TITLE_SHORT} account into a teacher account.`,
        school,
        verificationMessage: verificationDetails ? i18next.t("sci:auth.teacherRequest.emailVerificationLine", {verificationDetails}) : "",
        otherInformation,
        firstName,
        lastName,
    });
