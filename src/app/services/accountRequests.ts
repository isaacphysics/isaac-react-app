import {SITE_TITLE_SHORT, siteSpecific} from "./siteConstants";

// Builders for the tutor and teacher account request emails, which are sent through the contact form. Used by the
// account request pages and by the registration flow.

export const TUTOR_ACCOUNT_REQUEST_SUBJECT = "Tutor Account Request";
export const TEACHER_ACCOUNT_REQUEST_SUBJECT = "Teacher Account Request";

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

export const teacherAccountRequestMessage = ({firstName, lastName, school, verificationDetails, otherInformation = ""}: TeacherAccountRequestDetails) => {
    const teacherVerificationMethodMessage = siteSpecific(
        verificationDetails ? "A link to my school website with a staff list showing my name and email (or a phone number to contact the school) is: " + verificationDetails : "",
        ""
    );
    return "Hello,\n\n" +
        `Please could you convert my ${SITE_TITLE_SHORT} account into a teacher account.` + "\n\n" +
        "My school is: " + school + "\n" +
        teacherVerificationMethodMessage + "\n\n\n" +
        "Any other information: " + otherInformation + "\n\n" +
        "Thanks, \n\n" + firstName + " " + lastName;
};
