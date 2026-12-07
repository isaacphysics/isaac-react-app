import React, {useState} from "react";
import {Button, Form, FormFeedback, FormGroup, Input, Label} from "reactstrap";
import {useNavigate} from "react-router";
import {Link} from "react-router-dom";
import {
    KEY,
    persistence,
    schoolNameWithTownAndPostcode,
    TEACHER_ACCOUNT_REQUEST_SUBJECT,
    teacherAccountRequestMessage
} from "../../../services";
import {
    continueToAfterAuthPath,
    mutationSucceeded,
    selectors,
    useAppSelector,
    useLazyGetSchoolByIdQuery,
    useSubmitContactFormMutation
} from "../../../state";
import {LoginFlowLayout} from "./LoginFlowLayout";

// Isaac registration pages for people who chose "Parent or tutor" or "Teacher". Their accounts are created as student
// accounts; tutor and teacher accounts are requested through the contact form and approved manually.

const useFinishRegistration = () => {
    const user = useAppSelector(selectors.user.orNull);
    return () => {
        persistence.session.remove(KEY.FIRST_LOGIN);
        continueToAfterAuthPath(user);
    };
};

/** Parents and tutors land here; their tutor account request was sent when the account was created. */
export const RegistrationTutorInfo = () => {
    const finish = useFinishRegistration();

    return <LoginFlowLayout
        heading="Parent / tutor info"
        hideHelpLink
        actions={<Button color="solid" block onClick={finish}>Go home</Button>}
    >
        <p>You&apos;ve successfully created an account, and we&apos;ve received your request for a <strong>parent / tutor</strong> account.</p>
        <p>
            Once your request is approved, you&apos;ll have access to managing groups, setting assignments, and viewing the
            progress of any learners in those groups. You should hear back from us via email within a working week.
        </p>
        <p>
            If you are a teacher at a school, you can access additional features
            by <Link to="/register/teacher/verify">requesting a teacher account</Link> instead.
        </p>
    </LoginFlowLayout>;
};

export const RegistrationTeacherInfo = () => {
    const navigate = useNavigate();
    const finish = useFinishRegistration();

    return <LoginFlowLayout
        heading="Teacher info"
        hideHelpLink
        actions={<>
            <Button color="solid" block onClick={() => navigate("/register/teacher/verify")}>Request a teacher account</Button>
            <Button color="keyline" block onClick={finish}>Skip for now</Button>
        </>}
    >
        <p>You&apos;ve successfully created an account.</p>
        <p>
            In order to use a fully-featured <strong>teacher</strong> account, we require you to undergo a manual
            verification process where we can verify your teacher status. This is mainly for safeguarding purposes.
        </p>
        <p>You can skip this step for now, and submit a request for a teacher account at any time.</p>
        <p>
            You can find more information about what we request and
            why <a href="/support/teacher/general" target="_blank" rel="noopener noreferrer">here (opens in new tab)</a>.
        </p>
    </LoginFlowLayout>;
};

export const RegistrationTeacherVerify = () => {
    const navigate = useNavigate();
    const user = useAppSelector(selectors.user.orNull);
    const [submitContactForm, {isLoading}] = useSubmitContactFormMutation();
    const [getSchoolById] = useLazyGetSchoolByIdQuery();

    const [schoolUrl, setSchoolUrl] = useState("");
    const [schoolPhone, setSchoolPhone] = useState("");
    const [submissionAttempted, setSubmissionAttempted] = useState(false);

    const verificationDetails = schoolUrl.trim() || schoolPhone.trim();

    const submit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmissionAttempted(true);
        if (!verificationDetails || !user?.loggedIn) return;

        let school = user.schoolOther;
        if (user.schoolId) {
            const {data} = await getSchoolById(user.schoolId);
            if (data && data.length > 0) school = schoolNameWithTownAndPostcode(data[0]);
        }

        const firstName = user.givenName ?? "";
        const lastName = user.familyName ?? "";
        const response = await submitContactForm({
            firstName, lastName,
            emailAddress: user.email ?? "",
            subject: TEACHER_ACCOUNT_REQUEST_SUBJECT,
            message: teacherAccountRequestMessage({firstName, lastName, school, verificationDetails, otherInformation: "Requested during registration."}),
        });
        if (mutationSucceeded(response)) {
            void navigate("/register/teacher/submitted");
        }
    };

    const showError = submissionAttempted && !verificationDetails;

    return <LoginFlowLayout heading="Teacher info" hideHelpLink>
        <Form onSubmit={submit} noValidate>
            <p>Please provide <strong>either</strong> of the following:</p>
            <FormGroup className="form-group">
                <Label htmlFor="teacher-verify-url">URL of school website, showing your name <strong>and</strong> email</Label>
                <Input
                    id="teacher-verify-url" type="url" placeholder="isaacscience.org/about"
                    value={schoolUrl} onChange={e => setSchoolUrl(e.target.value)}
                    invalid={showError}
                />
            </FormGroup>
            <p className="my-2">— or —</p>
            <FormGroup className="form-group">
                <Label htmlFor="teacher-verify-phone">School phone number, if the above cannot be provided</Label>
                <Input
                    id="teacher-verify-phone" type="tel" placeholder="+44 XXXX XXXXXX"
                    value={schoolPhone} onChange={e => setSchoolPhone(e.target.value)}
                    invalid={showError} aria-describedby="teacher-verify-feedback"
                />
                <FormFeedback id="teacher-verify-feedback">Please provide a school website URL or phone number.</FormFeedback>
            </FormGroup>
            <div className="login-flow-actions">
                <Button type="submit" color="solid" block disabled={isLoading}>Submit</Button>
                <Button color="keyline" block onClick={() => navigate("/register/teacher/info")}>Go back</Button>
            </div>
        </Form>
    </LoginFlowLayout>;
};

export const RegistrationTeacherSubmitted = () => {
    const finish = useFinishRegistration();

    return <LoginFlowLayout
        heading="Teacher request submitted!"
        illustration="success"
        hideHelpLink
        actions={<Button color="solid" block onClick={finish}>Go home</Button>}
    >
        <p>
            You should hear back from us via email within a working week. In the meantime, you can use the site with
            your account as normal.
        </p>
    </LoginFlowLayout>;
};
